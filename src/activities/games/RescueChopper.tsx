"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { useGameBoot, useRegisterRestart } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { playActionCue } from "./actionAudio";
import { Stick } from "./street/Cabinet";
import {
  RESCUE_ZONES,
  SKY_H,
  SKY_W,
  createRescueZone,
  releaseWater,
  stepChopper,
  toggleRope,
  type RescueWorld,
} from "./chopper/rescueSim";
import { drawRescueChopper } from "./chopper/chopperArt";
import "./chopper/chopper.css";

function readHud(w: RescueWorld) {
  const safe = w.animals.filter((a) => a.state === "safe").length;
  const fires = w.smokes.filter((s) => s.heat > 0).length;
  return {
    zone: w.zoneIndex + 1,
    name: w.spec.name,
    safe,
    total: w.animals.length,
    fires,
    ropeOut: w.ropeOut,
    score: w.score,
    won: w.won,
  };
}

export default function RescueChopper() {
  const running = useGameRunning();
  const { resetMilestones, reportLevel, submitFinal, checkMilestone } =
    useGameScore("kurtarma-helikopteri");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<RescueWorld>(createRescueZone(0, 0));
  const stickRef = useRef<[number, number]>([0, 0]);
  const keysRef = useRef(new Set<string>());
  const targetTouchRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const reducedRef = useRef(false);
  const [hud, setHud] = useState(() => readHud(createRescueZone(0, 0)));
  const [finishedAll, setFinishedAll] = useState(false);

  const paint = () => {
    const c = canvasRef.current?.getContext("2d");
    if (c) drawRescueChopper(c, worldRef.current, reducedRef.current);
  };

  const resetAll = () => {
    worldRef.current = createRescueZone(0, 0);
    stickRef.current = [0, 0];
    keysRef.current.clear();
    targetTouchRef.current = null;
    setFinishedAll(false);
    setHud(readHud(worldRef.current));
    resetMilestones();
    paint();
  };

  useGameBoot(resetAll);
  useRegisterRestart(resetAll);

  useEffect(() => {
    const pref = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      reducedRef.current = pref.matches;
      paint();
    };
    update();
    pref.addEventListener("change", update);
    return () => pref.removeEventListener("change", update);
  }, []);

  const handleEvents = (events: ReturnType<typeof stepChopper>) => {
    const w = worldRef.current;
    for (const ev of events) {
      if (ev === "scoop") {
        playActionCue("shallows", 1.1);
        haptic("tick");
      } else if (ev === "splash") {
        playActionCue("shallows", 0.95);
        haptic("tick");
      } else if (ev === "doused") {
        sounds.success();
        haptic("hit");
      } else if (ev === "ropeToggle") {
        playActionCue("winch", w.ropeOut ? 0.9 : 1.15);
        haptic("tick");
      } else if (ev === "pickup") {
        sounds.coin();
        haptic("tick");
      } else if (ev === "deliver") {
        playActionCue("checkpoint", 1.18);
        sounds.star();
        haptic("win");
      } else if (ev === "zoneClear") {
        reportLevel(w.zoneIndex + 1);
        sounds.levelUp();
        haptic("win");
        if (w.zoneIndex + 1 >= RESCUE_ZONES.length) {
          setFinishedAll(true);
          void submitFinal(w.score, { level: RESCUE_ZONES.length });
        }
      }
    }
    if (events.length) {
      setHud(readHud(w));
      void checkMilestone(w.score);
    }
  };

  const onRope = () => {
    if (!running || finishedAll) return;
    handleEvents(toggleRope(worldRef.current));
    paint();
  };

  const onWater = () => {
    if (!running || finishedAll) return;
    handleEvents(releaseWater(worldRef.current));
    paint();
  };

  useEffect(() => {
    if (!running || finishedAll) return;
    const held = keysRef.current;
    const onDown = (e: KeyboardEvent) => {
      if (
        ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyA", "KeyD", "KeyW", "KeyS"].includes(
          e.code,
        )
      ) {
        e.preventDefault();
        held.add(e.code);
      } else if (e.code === "KeyZ" || e.code === "KeyE") {
        e.preventDefault();
        if (!e.repeat) onRope();
      } else if (
        (e.code === "Space" || e.code === "KeyX") &&
        !(e.target as HTMLElement)?.closest("button")
      ) {
        e.preventDefault();
        if (!e.repeat) onWater();
      }
    };
    const onUp = (e: KeyboardEvent) => held.delete(e.code);
    const clear = () => held.clear();
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", clear);
    return () => {
      clear();
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", clear);
    };
  });

  useGameLoop(running && !finishedAll, (frames) => {
    const w = worldRef.current;
    const k = keysRef.current;
    let sx =
      stickRef.current[0] +
      Number(k.has("ArrowRight") || k.has("KeyD")) -
      Number(k.has("ArrowLeft") || k.has("KeyA"));
    let sy =
      stickRef.current[1] +
      Number(k.has("ArrowDown") || k.has("KeyS")) -
      Number(k.has("ArrowUp") || k.has("KeyW"));

    const guide = targetTouchRef.current;
    if (guide && Math.hypot(sx, sy) < 0.05) {
      const dx = guide.x - w.x;
      const dy = guide.y - w.y;
      const d = Math.hypot(dx, dy);
      if (d > 14) {
        sx = dx / d;
        sy = dy / d;
      }
    }
    const norm = Math.max(1, Math.hypot(sx, sy));
    handleEvents(stepChopper(w, sx / norm, sy / norm, frames / 60));
    paint();
  });

  const advanceZone = () => {
    const w = worldRef.current;
    if (finishedAll) {
      resetAll();
      return;
    }
    worldRef.current = createRescueZone(w.zoneIndex + 1, w.score);
    setHud(readHud(worldRef.current));
    paint();
  };

  const setCanvasTarget = (e: PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    targetTouchRef.current = {
      id: e.pointerId,
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * SKY_W,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * SKY_H,
    };
  };

  return (
    <section className="gf-chopper" aria-label="Kurtarma Helikopteri">
      <header className="gf-chopper-bar">
        <strong>
          {hud.zone}/{RESCUE_ZONES.length} · {hud.name}
        </strong>
        <span>
          🐾 {hud.safe}/{hud.total}
          {hud.fires > 0 ? ` · 🔥 ${hud.fires}` : ""}
        </span>
        <span>★ {hud.score}</span>
      </header>
      <div className="gf-chopper-stage">
        <canvas
          ref={canvasRef}
          width={SKY_W}
          height={SKY_H}
          aria-label="Kurtarma Helikopteri oyun alanı. Çubukla uç, denizden su al, halatla dostları kurtar."
          onPointerDown={(e) => {
            if (!running || finishedAll || hud.won || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setCanvasTarget(e);
          }}
          onPointerMove={(e) => {
            if (targetTouchRef.current?.id === e.pointerId) setCanvasTarget(e);
          }}
          onPointerUp={(e) => {
            if (targetTouchRef.current?.id === e.pointerId) targetTouchRef.current = null;
          }}
          onPointerCancel={(e) => {
            if (targetTouchRef.current?.id === e.pointerId) targetTouchRef.current = null;
          }}
        />
        {(hud.won || finishedAll) && (
          <div className="gf-chopper-clear" role="dialog" aria-label="Bölge kurtarıldı">
            <strong>
              {finishedAll ? "Dört adanın dostları da güvende!" : `${hud.name} güvende!`}
            </strong>
            <span>{hud.score} puan</span>
            <button type="button" className="gf-chopper-water" onClick={advanceZone}>
              {finishedAll ? "Yeniden uç" : "Sıradaki ada ▶"}
            </button>
          </div>
        )}
      </div>
      <div className="gf-chopper-controls" role="group" aria-label="Helikopter kontrolleri">
        <Stick
          onMove={(x, y) => {
            if (running) stickRef.current = [x, y];
          }}
        />
        <button
          type="button"
          data-active={hud.ropeOut}
          aria-label="Halat"
          onClick={onRope}
        >
          <i aria-hidden>🪢</i>
          {hud.ropeOut ? "Halat topla" : "Halat sarkıt"}
        </button>
        <button
          type="button"
          className="gf-chopper-water"
          aria-label="Su serp"
          onClick={onWater}
        >
          <i aria-hidden>💧</i>Su serp
        </button>
      </div>
    </section>
  );
}
