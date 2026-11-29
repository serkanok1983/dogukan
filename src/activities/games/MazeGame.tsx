"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { useGameBoot } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { playActionCue } from "./actionAudio";
import {
  FLOORS,
  WHEELS,
  nearAction,
  nextMark,
  routeTo,
  startFloor,
  stepWalk,
  interactWithFixture,
  type Cistern,
} from "./maze/cistern";
import { FloorMap } from "./maze/FloorMap";
import { cisternRenderer } from "./maze/scenery";
import "./maze/cistern.css";

const driveKeys = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
]);
const clamp = (number: number, lo = -1, hi = 1) =>
  Math.max(lo, Math.min(hi, number));
function dashboard(w: Cistern) {
  const open = w.opened.filter(Boolean).length;
  return {
    level: w.level,
    open,
    total: w.opened.length,
    action: nearAction(w),
    done: w.done,
  };
}
type Pad = "move" | "look";
export function MazeGame() {
  const running = useGameRunning(),
    canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof cisternRenderer>>(null);
  const world = useRef<Cistern>(startFloor());
  const [hud, setHud] = useState(() => dashboard(startFloor()));
  const [map, setMap] = useState<Cistern | null>(null);
  const pressed = useRef(new Set<string>()),
    touch = useRef({ forward: 0, side: 0, turn: 0 });
  const ids = useRef({ move: -1, look: -1 }),
    swipe = useRef<{ id: number; x: number; y: number; moved: number } | null>(null);
  const movePad = useRef<HTMLButtonElement>(null),
    lookPad = useRef<HTMLButtonElement>(null),
    compass = useRef<HTMLElement>(null);
  const nextPaint = useRef(0),
    quiet = useRef(false);
  const { reportLevel, submitFinal, resetMilestones } =
    useGameScore("labirent");

  function clear() {
    pressed.current.clear();
    touch.current = { forward: 0, side: 0, turn: 0 };
    ids.current = { move: -1, look: -1 };
    swipe.current = null;
    for (const pad of [movePad.current, lookPad.current])
      pad?.firstElementChild?.removeAttribute("style");
  }
  function draw() {
    const w = world.current;
    scene.current?.draw(w, quiet.current);
    if (compass.current) {
      const path = routeTo(w, nextMark(w));
      const waypoint = path[1] ?? nextMark(w);
      const bearing = Math.atan2(waypoint.x - w.hero.x, waypoint.z - w.hero.z) - w.yaw;
      compass.current.style.transform = `rotate(${bearing}rad)`;
    }
  }
  function reset() {
    clear();
    world.current = startFloor();
    setMap(null);
    setHud(dashboard(world.current));
    resetMilestones();
    draw();
  }
  useGameBoot(reset);

  function operate() {
    if (!running || map) return;
    const w = world.current,
      event = interactWithFixture(w);
    if (event === "wheel") {
      playActionCue("winch");
      haptic("tick");
    }
    if (event === "exit") {
      reportLevel(w.level + 1);
      haptic("win");
      sounds.levelUp();
      if (w.level + 1 < FLOORS.length) {
        world.current = startFloor(w.level + 1, w.elapsed);
        clear();
      } else
        void submitFinal(300 + Math.max(0, Math.round(180 - w.elapsed)), {
          level: FLOORS.length,
        });
    }
    setHud(dashboard(world.current));
    draw();
  }
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const renderer = cisternRenderer(el);
    scene.current = renderer;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => {
      quiet.current = preference.matches;
    };
    motion();
    preference.addEventListener("change", motion);
    const resize = () => {
      const rect = el.getBoundingClientRect();
      const scale = Math.min(
        window.devicePixelRatio || 1,
        760 / Math.max(1, rect.width),
        510 / Math.max(1, rect.height),
      );
      el.width = Math.max(2, Math.round(rect.width * scale));
      el.height = Math.max(2, Math.round(rect.height * scale));
      draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    return () => {
      preference.removeEventListener("change", motion);
      observer.disconnect();
      renderer?.dispose();
      scene.current = null;
    };
  }, []);

  // The canvas loop and keyboard share the current interaction after a floor transition.
  const latest = useRef(operate);
  useEffect(() => {
    latest.current = operate;
  });
  useEffect(() => {
    clear();
    if (!running || hud.done) return;
    const down = (e: KeyboardEvent) => {
      if (!driveKeys.has(e.code) && !["KeyM", "KeyE", "Space"].includes(e.code))
        return;
      if (
        e.code === "Space" &&
        (e.target as HTMLElement)?.closest("button:not(.gf-cistern-use)")
      )
        return;
      if (e.code === "KeyM" && !e.repeat) {
        e.preventDefault();
        setMap(
          map ? null : { ...world.current, hero: { ...world.current.hero } },
        );
        return;
      }
      if (map) return;
      e.preventDefault();
      if ((e.code === "KeyE" || e.code === "Space") && !e.repeat)
        latest.current();
      else pressed.current.add(e.code);
    };
    const up = (e: KeyboardEvent) => pressed.current.delete(e.code);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      clear();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [running, map, hud.done]);
  useGameLoop(running && !map && !hud.done, (frames, now) => {
    const w = world.current,
      k = pressed.current,
      t = touch.current,
      previous = w.walked;
    stepWalk(
      w,
      clamp(
        t.forward +
          Number(k.has("ArrowUp") || k.has("KeyW")) -
          Number(k.has("ArrowDown") || k.has("KeyS")),
      ),
      clamp(t.side + Number(k.has("KeyD")) - Number(k.has("KeyA"))),
      clamp(t.turn + Number(k.has("ArrowRight")) - Number(k.has("ArrowLeft"))),
      frames / 60,
    );
    if (Math.floor(previous / 0.8) !== Math.floor(w.walked / 0.8))
      playActionCue("stoneBed", 0.57 + 0.1 * (Math.floor(w.walked / 0.8) % 2));
    if (now >= nextPaint.current) {
      nextPaint.current = now + 1000 / 35;
      draw();
      const next = dashboard(w);
      if (next.action !== hud.action) setHud(next);
    }
  });
  function padMove(which: Pad, e: PointerEvent<HTMLButtonElement>) {
    if (ids.current[which] !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect(),
      x = clamp((e.clientX - rect.left - rect.width / 2) / (rect.width * 0.36)),
      y =
        which === "move"
          ? clamp(
              -(e.clientY - rect.top - rect.height / 2) / (rect.height * 0.36),
            )
          : 0;
    if (which === "move") {
      touch.current.side = x;
      touch.current.forward = y;
    } else touch.current.turn = x;
    const icon = e.currentTarget.firstElementChild as HTMLElement | null;
    if (icon) icon.style.transform = `translate(${x * 11}px,${-y * 10}px)`;
  }
  function release(which: Pad, id: number) {
    if (ids.current[which] !== id) return;
    ids.current[which] = -1;
    if (which === "move") {
      touch.current.side = 0;
      touch.current.forward = 0;
    } else touch.current.turn = 0;
    (which === "move"
      ? movePad
      : lookPad
    ).current?.firstElementChild?.removeAttribute("style");
  }
  function pad(which: Pad, label: string) {
    return (
      <button
        type="button"
        className={`gf-cistern-pad gf-cistern-${which}`}
        aria-label={label}
        ref={which === "move" ? movePad : lookPad}
        onPointerDown={(e) => {
          if (!running || map || hud.done || ids.current[which] !== -1) return;
          ids.current[which] = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          padMove(which, e);
        }}
        onPointerMove={(e) => padMove(which, e)}
        onPointerUp={(e) => release(which, e.pointerId)}
        onPointerCancel={(e) => release(which, e.pointerId)}
        onLostPointerCapture={(e) => release(which, e.pointerId)}
      >
        <i aria-hidden>{which === "move" ? "✥" : "↔"}</i>
        <span>{label}</span>
      </button>
    );
  }
  const objective =
    hud.open === hud.total
      ? "Çıkışa git"
      : `${WHEELS[hud.open].name} çarkı bul`;
  return (
    <section className="gf-cistern" aria-label="Labirent">
      <header>
        <strong>{FLOORS[hud.level].name}</strong>
        <span>
          Kat {hud.level + 1}/{FLOORS.length}
        </span>
      </header>
      <div className="gf-cistern-view">
        <canvas
          ref={canvas}
          aria-label="Sarnıç galerisi, bakmak için sürükle"
          onPointerDown={(e) => {
            if (!running || map || swipe.current) return;
            swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const s = swipe.current;
            if (!s || s.id !== e.pointerId) return;
            const dx = e.clientX - s.x;
            const dy = e.clientY - s.y;
            s.moved += Math.abs(dx) + Math.abs(dy);
            world.current.yaw += dx * 0.009;
            world.current.pitch = clamp(
              world.current.pitch + dy * 0.004,
              -0.38,
              0.42,
            );
            s.x = e.clientX;
            s.y = e.clientY;
          }}
          onPointerUp={(e) => {
            const s = swipe.current;
            if (s?.id === e.pointerId) {
              swipe.current = null;
              if (s.moved < 9 && nearAction(world.current)) operate();
            }
          }}
          onLostPointerCapture={(e) => {
            if (swipe.current?.id === e.pointerId) swipe.current = null;
          }}
          onPointerCancel={(e) => {
            if (swipe.current?.id === e.pointerId) swipe.current = null;
          }}
        />
        <span className="gf-cistern-objective">
          <i ref={compass} className="gf-cistern-compass" aria-hidden>
            ▲
          </i>
          {objective}
        </span>
        <button
          className="gf-cistern-map"
          type="button"
          aria-label="Harita"
          onClick={() => {
            clear();
            setMap({ ...world.current, hero: { ...world.current.hero } });
          }}
        >
          ▦ <span>Harita</span>
        </button>
        {hud.done && (
          <div
            className="gf-cistern-end"
            role="dialog"
            aria-label="Sarnıcın çıkışı"
          >
            <strong>Dört katın kapısı açıldı!</strong>
            <button type="button" onClick={reset}>
              Tekrar gez
            </button>
          </div>
        )}
      </div>
      <div className="gf-cistern-controls">
        {pad("move", "Yürü")}
        {pad("look", "Dön")}
        <button
          type="button"
          className="gf-cistern-use"
          aria-label={
            hud.action === "wheel"
              ? "Çarkı çevir"
              : hud.action === "exit"
                ? "Çıkışa geç"
                : "Kullan"
          }
          data-ready={Boolean(hud.action)}
          onClick={operate}
        >
          <i aria-hidden>{hud.action === "exit" ? "◆" : "◉"}</i>
          {hud.action === "wheel"
            ? "Çevir"
            : hud.action === "exit"
              ? "Çık"
              : "Kullan"}
        </button>
      </div>
      {running && map && <FloorMap world={map} close={() => setMap(null)} />}
    </section>
  );
}
