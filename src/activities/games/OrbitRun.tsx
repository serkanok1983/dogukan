"use client";

import { useEffect, useRef, useState } from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { useGameBoot, useRegisterRestart } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { playActionCue } from "./actionAudio";
import {
  belt,
  clamp,
  launch,
  quota,
  step,
  type Flight,
} from "./orbitalFlight/flight";
import { backdrop, renderFlight, sceneScale } from "./orbitalFlight/render";
import "./orbitalFlight/cockpit.css";

const HELP =
  "Halkayı kayaların üzerine sürükle. Işınla kayayı parçala, içindeki yeşil kristalleri vur. Yaklaşan kayada turuncu halkayı görünce kalkan aç.";
const status = (f: Flight) => ({
  wave: f.wave,
  score: f.score,
  hull: f.hull,
  cleared: f.cleared,
  passed: f.passed,
  ready: f.recharge === 0,
  done: f.done,
});
const initial = {
  wave: 1,
  score: 0,
  hull: 3,
  cleared: 0,
  passed: 0,
  ready: true,
  done: false,
};

export default function OrbitRun() {
  const running = useGameRunning();
  const { resetMilestones, submitFinal, reportLevel } =
    useGameScore("yorunge-kirici");
  const flight = useRef<Flight | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<{ sky: HTMLCanvasElement; wave: number } | null>(null);
  const keys = useRef(new Set<string>());
  const controls = useRef({ firePointer: -1, tap: false, shield: false, drag: -1 });
  const reduce = useRef(false);
  const [hud, setHud] = useState(initial);
  const restart = () => {
    flight.current = launch();
    setHud(initial);
    resetMilestones();
  };
  useGameBoot(restart);
  useRegisterRestart(restart);

  useEffect(() => {
    if (!running) return;
    reduce.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const held = keys.current,
      pad = controls.current;
    const handles = [
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "Space",
      "KeyX",
    ];
    function down(e: KeyboardEvent) {
      if (!handles.includes(e.code)) return;
      if (
        (e.target as HTMLElement | null)?.closest("button") &&
        e.code === "Space"
      )
        return;
      e.preventDefault();
      held.add(e.code);
      if (!e.repeat && e.code === "Space") pad.tap = true;
      if (!e.repeat && e.code === "KeyX") pad.shield = true;
    }
    function up(e: KeyboardEvent) {
      held.delete(e.code);
    }
    function release() {
      held.clear();
      Object.assign(pad, { firePointer: -1, tap: false, shield: false, drag: -1 });
    }
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    return () => {
      release();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
    };
  }, [running]);

  useGameLoop(running && !hud.done, (dt) => {
    const f = flight.current,
      el = canvas.current,
      c = el?.getContext("2d");
    if (!f || !el || !c) return;
    const seconds = dt / 60,
      k = keys.current,
      pad = controls.current;
    f.target.x = clamp(
      f.target.x +
        (Number(k.has("ArrowRight")) - Number(k.has("ArrowLeft"))) *
          seconds *
          1.6,
      0.96,
    );
    f.target.y = clamp(
      f.target.y +
        (Number(k.has("ArrowDown")) - Number(k.has("ArrowUp"))) * seconds * 1.6,
      0.75,
    );
    const readyBefore = f.recharge === 0;
    const dragAimFire =
      pad.drag !== -1 &&
      f.rocks.some((rock) => {
        const s = 2.5 / (2 + rock.z);
        return Math.hypot(rock.x * s - f.pilot.x, rock.y * s - f.pilot.y) <= rock.radius * s + 0.045;
      });
    const events = step(
      f,
      seconds,
      pad.firePointer !== -1 || pad.tap || k.has("Space") || dragAimFire,
      pad.shield,
    );
    pad.tap = false;
    pad.shield = false;
    for (const event of events) {
      switch (event) {
        case "fire":
          playActionCue("plasma");
          break;
        case "shield":
          playActionCue("barrier");
          break;
        case "split":
          playActionCue("fracture");
          haptic("tick");
          break;
        case "crystal":
          playActionCue("prism");
          break;
        case "gate":
          playActionCue("checkpoint");
          haptic("tick");
          break;
        case "echo":
          playActionCue("riposte");
          haptic("tick");
          break;
        case "hit":
          sounds.wrong();
          haptic("hit");
          break;
        case "wave":
          sounds.levelUp();
          reportLevel(f.wave);
          break;
        case "end":
          sounds.gameOver();
          void submitFinal(f.score, { level: f.wave });
          break;
      }
    }
    if (events.some((e) => e !== "fire") || readyBefore !== (f.recharge === 0))
      setHud(status(f));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(el.clientWidth * dpr)),
      h = Math.max(1, Math.round(el.clientHeight * dpr));
    if (
      !scene.current ||
      el.width !== w ||
      el.height !== h ||
      scene.current.wave !== f.wave
    ) {
      el.width = w;
      el.height = h;
      scene.current = { sky: backdrop(w, h, f.wave), wave: f.wave };
    }
    renderFlight(c, f, scene.current.sky, reduce.current);
  });
  const aim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!running || !flight.current) return;
    const b = e.currentTarget.getBoundingClientRect(),
      s = sceneScale(b.width, b.height);
    flight.current.target = {
      x: clamp((e.clientX - b.x - b.width / 2) / s, 0.96),
      y: clamp((e.clientY - b.y - b.height / 2) / s, 0.75),
    };
  };
  const lane = belt(hud.wave);
  const line = `${hud.wave}. kuşak. ${lane.name}. ${lane.gates ? `Turkuaz geçitler: ${hud.passed}/${lane.gates}.` : ""} ${hud.hull} can. ${hud.cleared} kristal, hedef ${quota(hud.wave)}. ${hud.score} puan. ${hud.ready ? "Kalkan hazır." : "Kalkan doluyor."}`;
  return (
    <section className="gf-orbit" aria-label={line}>
      <header>
        <span title={lane.name}>Kuşak {hud.wave}</span>
        <span aria-label={`${hud.hull} can`}>♥ {hud.hull}</span>
        <span>
          ◈ {Math.min(hud.cleared,quota(hud.wave))}/{quota(hud.wave)} {lane.gates > 0 && <b aria-label="geçit">◎ {hud.passed}/{lane.gates}</b>}
        </span>
        <span>{hud.score} puan</span>
      </header>
      <div className="gf-orbit-belt">{lane.name}{lane.gates > 0 && " · Turkuaz halkanın içinden geç"}</div>
      <canvas
        ref={canvas}
        aria-label={HELP}
        onPointerDown={(e) => {
          if (!running || hud.done || controls.current.drag !== -1 || e.button !== 0) return;
          controls.current.drag = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          aim(e);
        }}
        onPointerMove={(e) => {
          if (controls.current.drag === e.pointerId) aim(e);
        }}
        onLostPointerCapture={(e) => {
          if (controls.current.drag === e.pointerId) controls.current.drag = -1;
        }}
      />
      <div className="gf-orbit-pad">
        <button
          type="button"
          disabled={!running || !hud.ready || hud.done}
          onPointerDown={(e) => {
            if (e.button === 0) controls.current.shield = true;
          }}
          onClick={(e) => {
            if (e.detail === 0) controls.current.shield = true;
          }}
        >
          ⬡ {hud.ready ? "Kalkan" : "Doluyor"}
        </button>
        <button
          type="button"
          disabled={!running || hud.done}
          onPointerDown={(e) => {
            if (controls.current.firePointer !== -1 || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            controls.current.firePointer = e.pointerId;
            controls.current.tap = true;
          }}
          onLostPointerCapture={(e) => {
            if (controls.current.firePointer === e.pointerId) controls.current.firePointer = -1;
          }}
          onClick={(e) => {
            if (e.detail === 0) controls.current.tap = true;
          }}
        >
          ✦ Işın
        </button>
      </div>
      {hud.done && (
        <button type="button" className="gf-orbit-retry" onClick={restart}>
          Tekrar uç
        </button>
      )}
    </section>
  );
}
