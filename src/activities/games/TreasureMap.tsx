"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { useGameBoot } from "@/lib/gameSession";
import { readJSON, treasureKey, writeJSON } from "@/lib/storage";
import { sounds } from "@/lib/sounds";
import { haptic } from "@/lib/haptics";
import { createSceneLayer } from "./sky/sceneLayer";
import { Stick } from "./street/Cabinet";
import { playActionCue } from "./actionAudio";
import { Chart } from "./treasure/Chart";
import {
  bearingName,
  cameraReach,
  finds,
  footing,
  huntStep,
  startHunt,
  type Hunt,
} from "./treasure/island";
import { islandMesh, movingIsland, openedChests } from "./treasure/scenery";
import "./treasure/hunt.css";

const empty = new Float32Array(0);
const sky = { sky: "#66b3cb", horizon: "#fee1b0" };
const keyboard = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "KeyQ",
  "KeyE",
  "KeyF",
  "Space",
]);
function readHud(s: Hunt) {
  const target = finds[s.count],
    dx = target ? target.x - s.x : 0,
    dz = target ? target.z - s.z : 0;
  const dist = Math.hypot(dx, dz),
    near = dist < 1.85;
  const discovery = s.lastFound >= 0 && s.time - s.foundTime < 2.4;
  return {
    count: s.count,
    near,
    angle: Math.atan2(dx, dz) - s.yaw,
    location: target
      ? near
        ? "Burada kaz"
        : `${bearingName(dx, dz)} · ${Math.ceil(dist)} m`
      : "Koleksiyon tamam",
    clue: discovery
      ? finds[s.lastFound].name
      : s.flash
        ? "Kumu yokladın. Pusulayı izle."
        : (target?.hint ?? "On emaneti de buldun."),
    found: discovery,
    water: s.water,
  };
}

export function TreasureMap() {
  const canvas = useRef<HTMLCanvasElement>(null),
    state = useRef(startHunt());
  const scene = useRef<ReturnType<typeof createSceneLayer>>(null);
  const terrain = useRef<Float32Array | null>(null);
  const collection = useRef({ count: 0, mesh: empty });
  const input = useRef({ stickX: 0, stickY: 0, jump: false, dig: false });
  const keys = useRef(new Set<string>()),
    drag = useRef<{ id: number; x: number; moved: number } | null>(null),
    wasNear = useRef(false);
  const [hud, setHud] = useState(() => readHud(startHunt()));
  const [chart, setChart] = useState<Pick<
      Hunt,
      "x" | "z" | "yaw" | "count"
    > | null>(null),
    [complete, setComplete] = useState(false);
  const { player, resetMilestones, reportLevel, submitFinal } =
    useGameScore("hazine-haritasi");
  const running = useGameRunning(),
    live = running && !chart && !complete;
  const nextReadout = useRef(0);
  const draw = useCallback(() => {
    const el = canvas.current,
      layer = scene.current,
      land = terrain.current;
    if (!el || !layer || !land) return;
    const s = state.current,
      w = el.width,
      h = el.height,
      si = Math.sin(s.yaw),
      co = Math.cos(s.yaw);
    const desired = w > h ? 5.6 : 4.5,
      height = w > h ? 2.64 : 2.86,
      reach = cameraReach(s, desired, height),
      eye = s.y + 1.52 + ((height - 1.52) * reach) / desired;
    const x = s.x - reach * si,
      z = s.z - reach * co;
    const settled =
      s.count - Number(s.lastFound >= 0 && s.time - s.foundTime < 0.5);
    if (collection.current.count !== settled)
      collection.current = { count: settled, mesh: openedChests(settled) };
    layer.draw(
      {
        x,
        y: Math.max(eye, footing(x, z) + 1.03),
        z,
        sine: si,
        cosine: co,
        pitch: (w > h ? 0.27 : 0.29) + (1 - reach / desired) * 0.62,
        focal: Math.min(0.85 * h, 1.22 * w),
        w,
        h,
      },
      sky,
      land,
      collection.current.mesh,
      movingIsland(s),
    );
  }, []);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    scene.current = createSceneLayer(el);
    terrain.current = islandMesh();
    const resize = () => {
      const b = el.getBoundingClientRect(),
        scale = Math.min(
          1.5,
          window.devicePixelRatio || 1,
          1000 / Math.max(1, b.width, b.height),
        );
      el.width = Math.max(1, Math.round(b.width * scale));
      el.height = Math.max(1, Math.round(b.height * scale));
      draw();
    };
    const obs = new ResizeObserver(resize);
    obs.observe(el);
    resize();
    return () => {
      obs.disconnect();
      scene.current?.dispose();
      scene.current = null;
      terrain.current = null;
    };
  }, [draw]);
  function resetControls() {
    keys.current.clear();
    input.current = { stickX: 0, stickY: 0, jump: false, dig: false };
    drag.current = null;
  }
  function begin(count: unknown) {
    state.current = startHunt(count);
    setHud(readHud(state.current));
    setChart(null);
    setComplete(state.current.count === finds.length);
    resetControls();
    nextReadout.current = 0;
    resetMilestones();
    draw();
  }
  function restart() {
    if (player) writeJSON(treasureKey(player), 0);
    begin(0);
  }
  useGameBoot(() => begin(player ? readJSON(treasureKey(player), 0) : 0));
  useEffect(() => {
    if (!live) return;
    function press(e: KeyboardEvent) {
      if (
        !keyboard.has(e.code) ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target instanceof HTMLElement &&
          (e.target.matches("input,textarea,select") ||
            (e.code === "Space" && e.target.closest("button"))))
      )
        return;
      e.preventDefault();
      if (e.type === "keyup") {
        keys.current.delete(e.code);
        return;
      }
      keys.current.add(e.code);
      if (e.repeat) return;
      if (e.code === "KeyF") input.current.dig = true;
      if (e.code === "Space") input.current.jump = true;
    }
    window.addEventListener("keydown", press);
    window.addEventListener("keyup", press);
    window.addEventListener("blur", resetControls);
    return () => {
      resetControls();
      window.removeEventListener("keydown", press);
      window.removeEventListener("keyup", press);
      window.removeEventListener("blur", resetControls);
    };
  }, [live]);
  useGameLoop(live, (frames, now) => {
    const s = state.current,
      i = input.current,
      k = keys.current,
      dt = frames / 60;
    s.yaw += (Number(k.has("KeyE")) - Number(k.has("KeyQ"))) * 2.25 * dt;
    const ev = huntStep(
      s,
      {
        x:
          i.stickX +
          Number(k.has("KeyD") || k.has("ArrowRight")) -
          Number(k.has("KeyA") || k.has("ArrowLeft")),
        forward:
          -i.stickY +
          Number(k.has("KeyW") || k.has("ArrowUp")) -
          Number(k.has("KeyS") || k.has("ArrowDown")),
        jump: i.jump,
        dig: i.dig,
      },
      dt,
    );
    i.jump = i.dig = false;
    for (const e of ev) {
      if (e === "jump") sounds.jump();
      if (e === "splash") playActionCue("shallows");
      if (e === "step")
        playActionCue(
          s.water ? "shallows" : "sandStep",
          0.86 + 0.18 * Math.cos(s.stride),
        );
      if (e === "dig") {
        playActionCue("shovel");
        haptic("tick");
      }
      if (e === "found") {
        if (player) writeJSON(treasureKey(player), s.count);
        reportLevel(s.count);
        playActionCue("checkpoint");
        haptic("win");
      }
      if (e === "finish") {
        void submitFinal(s.count, { level: s.count });
        setComplete(true);
      }
    }
    draw();
    const nextHud = readHud(s);
    if (nextHud.near && !wasNear.current && s.count < finds.length) {
      haptic("tick");
    }
    wasNear.current = nextHud.near;
    if (
      now >= nextReadout.current ||
      ev.includes("found") ||
      ev.includes("miss")
    ) {
      nextReadout.current = now + 100;
      setHud(nextHud);
    }
  });
  return (
    <section className="gf-hunt" aria-label="Sedef Koyu hazine keşfi">
      <div className="gf-hunt-world">
        <canvas
          ref={canvas}
          aria-label="Sedef Koyu. Manzarayı yana sürükleyerek etrafa bak."
          onPointerDown={(e) => {
            if (!live || drag.current) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { id: e.pointerId, x: e.clientX, moved: 0 };
          }}
          onPointerMove={(e) => {
            const p = drag.current;
            if (p?.id !== e.pointerId) return;
            const dx = e.clientX - p.x;
            p.moved += Math.abs(dx);
            state.current.yaw += dx * 0.009;
            p.x = e.clientX;
          }}
          onPointerUp={(e) => {
            const p = drag.current;
            if (p?.id === e.pointerId) {
              drag.current = null;
              if (p.moved < 8 && live && readHud(state.current).near) {
                input.current.dig = true;
              }
            }
          }}
          onLostPointerCapture={(e) => {
            if (drag.current?.id === e.pointerId) drag.current = null;
          }}
        />
        <div className="gf-hunt-compass">
          <i aria-hidden style={{ transform: `rotate(${hud.angle}rad)` }}>
            ▲
          </i>
          <span>{hud.location}</span>
        </div>
        <button
          type="button"
          className="gf-hunt-mapbutton"
          onClick={() => {
            resetControls();
            const { x, z, yaw, count } = state.current;
            setChart({ x, z, yaw, count });
          }}
          aria-label="Hazine haritasını aç"
        >
          Harita
        </button>
        <div className="gf-hunt-clue" data-found={hud.found}>
          <strong>
            {hud.count}/{finds.length}
          </strong>
          <span>{hud.clue}</span>
        </div>
        {complete && (
          <div
            className="gf-hunt-finish"
            role="dialog"
            aria-label="Koleksiyon tamam"
          >
            <h2>Yıldız haritası</h2>
            <p>On emanet de çantanda.</p>
            <button type="button" onClick={() => setComplete(false)}>
              Adada dolaş
            </button>
            <button type="button" onClick={restart}>
              Yeniden ara
            </button>
          </div>
        )}
      </div>
      <div className="gf-hunt-controls">
        <Stick
          onMove={(x, y) => {
            if (live) {
              input.current.stickX = x;
              input.current.stickY = y;
            }
          }}
        />
        <button
          type="button"
          onPointerDown={(e) => {
            if (e.button === 0 && live) input.current.jump = true;
          }}
          onClick={(e) => {
            if (e.detail === 0 && live) input.current.jump = true;
          }}
        >
          <i aria-hidden>↑</i>Zıpla
        </button>
        <button
          type="button"
          data-near={hud.near && hud.count < finds.length}
          onPointerDown={(e) => {
            if (e.button === 0 && live) input.current.dig = true;
          }}
          onClick={(e) => {
            if (e.detail === 0 && live) input.current.dig = true;
          }}
        >
          <i aria-hidden>⛏</i>Kaz
        </button>
      </div>
      {chart && <Chart {...chart} close={() => setChart(null)} />}
    </section>
  );
}
