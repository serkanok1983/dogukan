"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { useGameBoot } from "@/lib/gameSession";
import { assetPath } from "@/lib/asset";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { useSettings } from "@/lib/settings";
import { startRallyEngine } from "./street/rallyEngine";
import { playActionCue } from "./actionAudio";
import {
  LAPS,
  clamp,
  neutral,
  newPrix,
  stepPrix,
  timeStamp,
  type Prix,
} from "./grandprix/race";
import { circuitMap, roadAt, ROAD } from "./grandprix/circuit";
import { renderPrix } from "./grandprix/view";
import "./grandprix/prix.css";

const layout = circuitMap
  .map((p) => `${p.x.toFixed(1)},${(-p.z).toFixed(1)}`)
  .join(" ");
function dashboard(s: Prix) {
  const here = roadAt(s.distance);
  return {
    speed: Math.round(s.speed * 3.6),
    place: s.place,
    lap: s.lap,
    time: timeStamp(s.time),
    lights: Math.ceil(s.lights),
    best: timeStamp(s.bestLap),
    mapX: here.x,
    mapY: -here.z,
    done: s.done,
    cue:
      Math.abs(s.offset) > ROAD
        ? "Çakıl"
        : s.distance < 5 && s.lights <= 0 && s.speed < 2
          ? "Gazı basılı tut"
          : "",
  };
}
const keys = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "KeyA",
  "KeyD",
  "KeyW",
  "KeyS",
  "Space",
]);
export default function GrandPrix() {
  const canvas = useRef<HTMLCanvasElement>(null),
    panorama = useRef<HTMLImageElement | null>(null);
  const race = useRef<Prix>(newPrix()),
    touch = useRef(neutral()),
    pressed = useRef(new Set<string>());
  const wheel = useRef<HTMLDivElement>(null),
    gas = useRef<HTMLButtonElement>(null),
    brake = useRef<HTMLButtonElement>(null);
  const fingers = useRef({ steer: -1, gas: -1, brake: -1 }),
    engine = useRef<ReturnType<typeof startRallyEngine>>(undefined);
  const running = useGameRunning(),
    soundOn = useSettings((s) => s.soundOn);
  const { submitFinal, reportLevel, resetMilestones } =
    useGameScore("viraj-gp");
  const [hud, setHud] = useState(() => dashboard(newPrix()));
  const nextHud = useRef(0),
    ready = useRef(false);
  function clearInput() {
    touch.current = neutral();
    pressed.current.clear();
    fingers.current = { steer: -1, gas: -1, brake: -1 };
    wheel.current?.style.setProperty("--turn", "0deg");
    wheel.current?.setAttribute("aria-valuenow", "0");
    gas.current?.removeAttribute("data-held");
    brake.current?.removeAttribute("data-held");
  }
  function reset() {
    clearInput();
    race.current = newPrix();
    ready.current = true;
    nextHud.current = 0;
    setHud(dashboard(race.current));
    resetMilestones();
  }
  useGameBoot(reset);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const picture = new Image();
    picture.src = assetPath("/games/viraj-gp/fener-burnu.webp");
    panorama.current = picture;
    function draw() {
      if (!el) return;
      const box = el.getBoundingClientRect(),
        dpr = Math.min(
          1.6,
          window.devicePixelRatio || 1,
          1150 / Math.max(1, box.width),
        );
      const w = Math.max(1, Math.round(box.width * dpr)),
        h = Math.max(1, Math.round(box.height * dpr));
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
      const c = el.getContext("2d");
      if (c) renderPrix(c, race.current, picture, false);
    }
    picture.onload = draw;
    const observer = new ResizeObserver(draw);
    observer.observe(el);
    draw();
    return () => {
      observer.disconnect();
      picture.onload = null;
      panorama.current = null;
    };
  }, []);
  useEffect(() => {
    if (!running || hud.done || !soundOn) return;
    engine.current = startRallyEngine("mercan");
    return () => {
      engine.current?.stop();
      engine.current = undefined;
    };
  }, [running, hud.done, soundOn]);
  useEffect(() => {
    if (!running || hud.done) return;
    function keyboard(e: KeyboardEvent) {
      if (
        !keys.has(e.code) ||
        (e.code === "Space" &&
          (e.target as HTMLElement)?.closest("button:not(.gf-gp-pedal)"))
      )
        return;
      e.preventDefault();
      if (e.type === "keydown") pressed.current.add(e.code);
      else pressed.current.delete(e.code);
    }
    window.addEventListener("keydown", keyboard);
    window.addEventListener("keyup", keyboard);
    window.addEventListener("blur", clearInput);
    return () => {
      window.removeEventListener("keydown", keyboard);
      window.removeEventListener("keyup", keyboard);
      window.removeEventListener("blur", clearInput);
      clearInput();
    };
  }, [running, hud.done]);
  useGameLoop(running && !hud.done, (frames, now) => {
    if (!ready.current) return;
    const s = race.current,
      k = pressed.current;
    const left = k.has("ArrowLeft") || k.has("KeyA"),
      right = k.has("ArrowRight") || k.has("KeyD");
    const steer = clamp(
      touch.current.steer + Number(right) - Number(left),
      -1,
      1,
    );
    const throttle = touch.current.gas || k.has("KeyW") || k.has("ArrowUp");
    const braking =
      touch.current.brake ||
      k.has("KeyS") ||
      k.has("ArrowDown") ||
      k.has("Space");
    const signals = stepPrix(
      s,
      { steer, gas: throttle, brake: braking },
      frames / 60,
    );
    engine.current?.rev(
      s.speed,
      0,
      s.hit,
      Math.abs(s.offset) > ROAD ? "gravel" : "asphalt",
      s.tireLoad,
      throttle && !braking,
    );
    if (wheel.current) {
      wheel.current.style.setProperty(
        "--turn",
        `${(s.steering * 69).toFixed(1)}deg`,
      );
      wheel.current.setAttribute(
        "aria-valuenow",
        String(Math.round(s.steering * 100)),
      );
    }
    const ctx = canvas.current?.getContext("2d");
    if (ctx) renderPrix(ctx, s, panorama.current, braking);
    for (const signal of signals) {
      if (signal === "contact") {
        playActionCue("skid");
        haptic("hit");
      }
      if (signal === "go") sounds.countdown();
      if (signal === "pass") playActionCue("overtake");
      if (signal === "kerb") playActionCue("gear", 0.72);
      if (signal === "lap") {
        playActionCue("checkpoint");
        reportLevel(1);
      }
      if (signal === "finish") {
        playActionCue("jackpot");
        haptic("win");
        reportLevel(2);
        void submitFinal(
          100 + (6 - s.place) * 150 + Math.max(0, Math.round(180 - s.time)),
          { level: 2 },
        );
      }
    }
    if (now >= nextHud.current || signals.length) {
      nextHud.current = now + 85;
      setHud(dashboard(s));
    }
  });
  function startControl(
    el: HTMLElement,
    id: number,
    which: "steer" | "gas" | "brake",
  ) {
    if (!running || hud.done || fingers.current[which] !== -1) return false;
    fingers.current[which] = id;
    el.setPointerCapture(id);
    return true;
  }
  function steerAt(e: PointerEvent<HTMLDivElement>) {
    if (fingers.current.steer !== e.pointerId) return;
    const b = e.currentTarget.getBoundingClientRect();
    touch.current.steer = clamp(
      (e.clientX - b.left - b.width / 2) / (b.width * 0.4),
      -1,
      1,
    );
  }
  function release(
    which: "steer" | "gas" | "brake",
    id: number,
    el: HTMLElement,
  ) {
    if (fingers.current[which] !== id) return;
    fingers.current[which] = -1;
    if (which === "steer") touch.current.steer = 0;
    else touch.current[which] = false;
    el.removeAttribute("data-held");
  }
  function pedal(which: "gas" | "brake", label: string) {
    return (
      <button
        type="button"
        ref={which === "gas" ? gas : brake}
        aria-label={label}
        className={`gf-gp-pedal gf-gp-${which}`}
        onPointerDown={(e) => {
          if (startControl(e.currentTarget, e.pointerId, which)) {
            touch.current[which] = true;
            e.currentTarget.setAttribute("data-held", "");
          }
        }}
        onLostPointerCapture={(e) =>
          release(which, e.pointerId, e.currentTarget)
        }
        onPointerUp={(e) => release(which, e.pointerId, e.currentTarget)}
        onPointerCancel={(e) => release(which, e.pointerId, e.currentTarget)}
      >
        <i aria-hidden>{which === "gas" ? "▲" : "Ⅱ"}</i>
        {label}
      </button>
    );
  }
  return (
    <section className="gf-gp" aria-label="Viraj GP">
      <header className="gf-gp-bar">
        <strong>Fener Burnu</strong>
        <span>
          Tur {hud.lap}/{LAPS}
        </span>
        <span aria-label="Yarış sırası">{hud.place}/5</span>
        <time>{hud.time}</time>
      </header>
      <div className="gf-gp-view">
        <canvas ref={canvas} aria-label="Fener Burnu yarış pisti" />
        <svg
          aria-label="Pist haritası"
          role="img"
          viewBox="-16 -214 240 315"
          className="gf-gp-map"
        >
          <polygon
            points={layout}
            stroke="#131f26"
            strokeWidth="14"
            fill="none"
            strokeLinejoin="round"
          />
          <polygon
            points={layout}
            stroke="#f8efd8"
            strokeWidth="7"
            fill="none"
            strokeLinejoin="round"
          />
          <circle
            cx={hud.mapX}
            cy={hud.mapY}
            r="13"
            fill="#ff9451"
            stroke="#1e2224"
            strokeWidth="5"
          />
        </svg>
        <span className="gf-gp-speed" aria-label="Hız">
          {hud.speed} <small>km/sa</small>
        </span>
        {hud.lights > 0 ? (
          <div className="gf-gp-lights" aria-label={`Starta ${hud.lights}`}>
            {[3, 2, 1].map((n) => (
              <i key={n} data-lit={hud.lights <= n} />
            ))}
          </div>
        ) : (
          hud.cue && <span className="gf-gp-cue">{hud.cue}</span>
        )}
        {hud.done && (
          <div className="gf-gp-result" role="dialog" aria-label="Yarış sonucu">
            <strong>Damalı bayrak!</strong>
            <span>
              {hud.place}. sıra · {hud.time}
            </span>
            <span>En hızlı turun {hud.best}</span>
            <button type="button" onClick={reset}>
              Tekrar yarış
            </button>
          </div>
        )}
      </div>
      <div className="gf-gp-controls">
        <div
          tabIndex={0}
          role="slider"
          ref={wheel}
          aria-label="Direksiyon"
          aria-valuemin={-100}
          aria-valuemax={100}
          aria-valuenow={0}
          className="gf-gp-wheel"
          onPointerDown={(e) => {
            if (startControl(e.currentTarget, e.pointerId, "steer")) steerAt(e);
          }}
          onPointerMove={steerAt}
          onPointerUp={(e) => release("steer", e.pointerId, e.currentTarget)}
          onLostPointerCapture={(e) =>
            release("steer", e.pointerId, e.currentTarget)
          }
          onPointerCancel={(e) =>
            release("steer", e.pointerId, e.currentTarget)
          }
        >
          <span aria-hidden>◀</span>
          <i aria-hidden>
            <b />
          </i>
          <span aria-hidden>▶</span>
        </div>
        {pedal("brake", "Fren")}
        {pedal("gas", "Gaz")}
      </div>
    </section>
  );
}
