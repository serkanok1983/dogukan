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
  cornerAdvice,
  neutral,
  newPrix,
  stepPrix,
  timeStamp,
  type Prix,
} from "./grandprix/race";
import { CIRCUITS, CIRCUIT_NAMES, ROAD } from "./grandprix/circuit";
import { prixGarageKey, readJSON, writeJSON } from "@/lib/storage";
import { PrixGarage } from "./grandprix/PrixGarage";
import { readPrixGarage, type PrixGarageState } from "./grandprix/garage";
import { renderPrix } from "./grandprix/view";
import "./grandprix/prix.css";

type Pedal = "gas" | "brake";

function dashboard(s: Prix) {
  const { roadAt } = CIRCUITS[s.track];
  const here = roadAt(s.distance);
  const corner = cornerAdvice(s.distance, s.speed, s.track);
  const rivalDots = s.rivals.map((rv) => {
    const pos = roadAt(rv.distance);
    return { x: pos.x, y: -pos.z, color: rv.color };
  });
  return {
    track: s.track,
    car: s.car,
    speed: Math.round(s.speed * 3.6),
    drafting: s.drafting && !s.done,
    place: s.place,
    lap: s.lap,
    time: timeStamp(s.time),
    lights: Math.ceil(s.lights),
    best: timeStamp(s.bestLap),
    mapX: here.x,
    mapY: -here.z,
    rivalDots,
    done: s.done,
    corner,
    returnRight: s.offset < -ROAD,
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
  const steeringFinger = useRef(-1),
    pedalFingers = useRef(new Map<number, Pedal>()),
    engine = useRef<ReturnType<typeof startRallyEngine>>(undefined);
  const wheelGrip = useRef({ startX: 0, range: 1, initial: 0 });
  const running = useGameRunning(),
    soundOn = useSettings((s) => s.soundOn);
  const { player, submitFinal, reportLevel, resetMilestones } =
    useGameScore("viraj-gp");
  const [hud, setHud] = useState(() => dashboard(newPrix()));
  const saved = useRef(readPrixGarage(null));
  const [garage, setGarage] = useState<{
    state: PrixGarageState;
    coast: HTMLImageElement | null;
  } | null>(null);
  const driving = running && !garage && !hud.done;
  function store(next: PrixGarageState) {
    saved.current = next;
    if (player) writeJSON(prixGarageKey(player), next);
  }
  const nextHud = useRef(0),
    ready = useRef(false);
  function clearInput() {
    touch.current = neutral();
    pressed.current.clear();
    steeringFinger.current = -1;
    pedalFingers.current.clear();
    wheel.current?.style.setProperty("--turn", "0deg");
    wheel.current?.setAttribute("aria-valuenow", "0");
    gas.current?.removeAttribute("data-held");
    brake.current?.removeAttribute("data-held");
  }
  function reset() {
    clearInput();
    race.current = newPrix(saved.current.track, saved.current.car);
    setGarage(null);
    ready.current = true;
    nextHud.current = 0;
    setHud(dashboard(race.current));
    resetMilestones();
  }
  useGameBoot(() => {
    if (player)
      saved.current = readPrixGarage(
        readJSON<unknown>(prixGarageKey(player), null),
      );
    reset();
  });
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
    if (!driving || !soundOn) return;
    engine.current = startRallyEngine(hud.car);
    return () => {
      engine.current?.stop();
      engine.current = undefined;
    };
  }, [driving, hud.car, soundOn]);
  useEffect(() => {
    if (!driving) return;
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
  }, [driving]);
  useGameLoop(driving, (frames, now) => {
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
      if (signal === "pass") {
        playActionCue("overtake");
        haptic("tick");
      }
      if (signal === "kerb") playActionCue("gear", 0.72);
      if (signal === "lap") {
        playActionCue("checkpoint");
        haptic("tick");
        reportLevel(1);
      }
      if (signal === "finish") {
        if (s.time < (saved.current.records[s.track] ?? Infinity))
          store({
            ...saved.current,
            records: { ...saved.current.records, [s.track]: s.time },
          });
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
  function grabWheel(e: PointerEvent<HTMLDivElement>) {
    if (!running || hud.done || steeringFinger.current !== -1) return;
    steeringFinger.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    const bounds = e.currentTarget.getBoundingClientRect();
    const across = (e.clientX - bounds.left) / bounds.width;
    // Press an arrow to turn immediately, or drag from any point on the wheel.
    const initial = across < 0.24 ? -0.85 : across > 0.76 ? 0.85 : 0;
    wheelGrip.current = {
      startX: e.clientX,
      range: clamp(bounds.width * 0.34, 36, 54),
      initial,
    };
    touch.current.steer = initial;
  }
  function steerAt(e: PointerEvent<HTMLDivElement>) {
    if (steeringFinger.current !== e.pointerId) return;
    const { startX, range, initial } = wheelGrip.current;
    const delta = e.clientX - startX;
    const turn = (Math.sign(delta) * Math.max(0, Math.abs(delta) - 3)) / range;
    touch.current.steer = clamp(initial + turn, -1, 1);
  }
  function releaseWheel(e: PointerEvent<HTMLDivElement>) {
    if (steeringFinger.current !== e.pointerId) return;
    steeringFinger.current = -1;
    touch.current.steer = 0;
  }
  function setPedal(id: number, next?: Pedal) {
    const held = pedalFingers.current;
    if (held.get(id) === next) return;
    if (next) held.set(id, next);
    else held.delete(id);
    const feet = touch.current;
    feet.gas = false;
    feet.brake = false;
    for (const pedal of held.values()) feet[pedal] = true;
    gas.current?.toggleAttribute("data-held", feet.gas);
    brake.current?.toggleAttribute("data-held", feet.brake);
  }
  function slidePedal(e: PointerEvent<HTMLButtonElement>) {
    if (!pedalFingers.current.has(e.pointerId)) return;
    // Safari and Chrome keep pointer capture on the first pedal during a slide.
    const below = document.elementFromPoint(e.clientX, e.clientY);
    if (gas.current?.contains(below)) setPedal(e.pointerId, "gas");
    else if (brake.current?.contains(below)) setPedal(e.pointerId, "brake");
  }
  function liftPedal(e: PointerEvent<HTMLButtonElement>) {
    setPedal(e.pointerId);
  }
  function pedal(which: Pedal, label: string) {
    return (
      <button
        type="button"
        ref={which === "gas" ? gas : brake}
        aria-label={label}
        className={`gf-gp-pedal gf-gp-${which}`}
        onPointerDown={(e) => {
          if (!driving) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setPedal(e.pointerId, which);
        }}
        onPointerMove={slidePedal}
        onLostPointerCapture={liftPedal}
        onPointerUp={liftPedal}
        onPointerCancel={liftPedal}
      >
        <i aria-hidden>{which === "gas" ? "▲" : "Ⅱ"}</i>
        {label}
      </button>
    );
  }
  return (
    <section className="gf-gp" aria-label="Viraj GP">
      <header className="gf-gp-bar">
        <strong>{CIRCUIT_NAMES[hud.track]}</strong>
        <span>
          Tur {hud.lap}/{LAPS}
        </span>
        <span aria-label="Yarış sırası">{hud.place}/5</span>
        <time>{hud.time}</time>
      </header>
      <div className="gf-gp-view">
        <canvas
          ref={canvas}
          aria-label={CIRCUIT_NAMES[hud.track] + " yarış pisti"}
        />
        <button
          className="gf-gp-garage"
          type="button"
          onClick={() => {
            clearInput();
            setGarage({ state: saved.current, coast: panorama.current });
          }}
        >
          Garaj
        </button>
        <svg
          aria-label="Pist haritası"
          role="img"
          viewBox={CIRCUITS[hud.track].viewBox}
          className="gf-gp-map"
        >
          <polygon
            points={CIRCUITS[hud.track].outline}
            stroke="#131f26"
            strokeWidth="14"
            fill="none"
            strokeLinejoin="round"
          />
          <polygon
            points={CIRCUITS[hud.track].outline}
            stroke="#f8efd8"
            strokeWidth="7"
            fill="none"
            strokeLinejoin="round"
          />
          {hud.rivalDots.map((dot, idx) => (
            <circle
              key={idx}
              cx={dot.x}
              cy={dot.y}
              r="8.5"
              fill={dot.color}
              stroke="#131f26"
              strokeWidth="3"
            />
          ))}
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
          {hud.drafting && <em>» Rüzgâr izi</em>}
        </span>
        {hud.lights > 0 ? (
          <div className="gf-gp-lights" aria-label={`Starta ${hud.lights}`}>
            {[3, 2, 1].map((n) => (
              <i key={n} data-lit={hud.lights <= n} />
            ))}
          </div>
        ) : hud.cue === "Çakıl" && !hud.done ? (
          <span
            className="gf-gp-cue gf-gp-bend"
            data-brake="true"
            aria-label={
              hud.returnRight ? "Sağa dönüp yola çık" : "Sola dönüp yola çık"
            }
          >
            <b aria-hidden>{hud.returnRight ? "↱" : "↰"}</b> Yola dön
          </span>
        ) : hud.cue ? (
          <span className="gf-gp-cue">{hud.cue}</span>
        ) : hud.corner && !hud.done ? (
          <span
            className="gf-gp-cue gf-gp-bend"
            data-brake={hud.corner.brake}
            aria-label={`${hud.corner.direction} viraj${hud.corner.brake ? ", fren" : ""}`}
          >
            <b aria-hidden>{hud.corner.direction === "Sağ" ? "↱" : "↰"}</b>
            {hud.corner.brake ? "Fren" : `${hud.corner.direction} viraj`}
          </span>
        ) : null}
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
          onPointerDown={grabWheel}
          onPointerMove={steerAt}
          onPointerUp={releaseWheel}
          onLostPointerCapture={releaseWheel}
          onPointerCancel={releaseWheel}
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
      {garage && (
        <PrixGarage
          saved={garage.state}
          coast={garage.coast}
          back={() => setGarage(null)}
          drive={(car, track) => {
            store({ ...saved.current, car, track });
            sounds.tap();
            reset();
          }}
        />
      )}
    </section>
  );
}
