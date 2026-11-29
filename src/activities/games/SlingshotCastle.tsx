"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { useGameBoot, useRegisterRestart } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { playActionCue } from "./actionAudio";
import {
  CASTLES,
  WORLD_H,
  WORLD_W,
  createCastle,
  fireOrSpecial,
  nudgeAim,
  setAimPull,
  stepCastle,
  type CastleWorld,
} from "./slingshot/castle";
import { drawCastleWorld } from "./slingshot/castleArt";
import "./slingshot/castle.css";

function readHud(w: CastleWorld) {
  const rescued = w.friends.filter((f) => f.freed).length;
  const inAir = w.shots.find((s) => !s.specialUsed && s.kind !== "acorn");
  return {
    stage: w.stageIndex + 1,
    name: w.spec.name,
    rescued,
    total: w.friends.length,
    score: w.score,
    specialReady: Boolean(inAir),
    won: w.stageWon,
  };
}

export default function SlingshotCastle() {
  const running = useGameRunning();
  const { resetMilestones, reportLevel, submitFinal, checkMilestone } =
    useGameScore("sapan-kalesi");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<CastleWorld>(createCastle(0, 0));
  const dragRef = useRef<{ id: number; startX: number; startY: number; moved: boolean } | null>(null);
  const reducedRef = useRef(false);
  const [hud, setHud] = useState(() => readHud(createCastle(0, 0)));
  const [finishedAll, setFinishedAll] = useState(false);

  const paint = () => {
    const c = canvasRef.current?.getContext("2d");
    if (c) drawCastleWorld(c, worldRef.current, reducedRef.current);
  };

  const resetAll = () => {
    worldRef.current = createCastle(0, 0);
    dragRef.current = null;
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

  const handleEvents = (events: ReturnType<typeof stepCastle>) => {
    const w = worldRef.current;
    for (const ev of events) {
      if (ev === "launch") {
        playActionCue("launch", 1.05);
        haptic("tick");
      } else if (ev === "split") {
        playActionCue("prism", 1.2);
        haptic("tick");
      } else if (ev === "slam") {
        playActionCue("stoneBed", 0.9);
        haptic("hit");
      } else if (ev === "woodHit") {
        playActionCue("deckBoards", 1.05);
      } else if (ev === "iceHit") {
        playActionCue("glassBrick", 1.25);
      } else if (ev === "stoneHit") {
        playActionCue("stoneSteps", 0.85);
      } else if (ev === "barrelPop") {
        playActionCue("overload");
        haptic("hit");
      } else if (ev === "freed") {
        sounds.star();
        haptic("win");
      } else if (ev === "stageClear") {
        reportLevel(w.stageIndex + 1);
        sounds.levelUp();
        haptic("win");
        if (w.stageIndex + 1 >= CASTLES.length) {
          setFinishedAll(true);
          void submitFinal(w.score, { level: CASTLES.length });
        }
      }
    }
    if (events.length) {
      setHud(readHud(w));
      void checkMilestone(w.score);
    }
  };

  const triggerFire = () => {
    if (!running || finishedAll) return;
    handleEvents(fireOrSpecial(worldRef.current));
    paint();
  };

  const adjustAim = (dAngle: number) => {
    if (!running || finishedAll) return;
    nudgeAim(worldRef.current, dAngle);
    playActionCue("gear", dAngle > 0 ? 1.12 : 0.92);
    paint();
  };

  useEffect(() => {
    if (!running || finishedAll) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        adjustAim(0.06);
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        adjustAim(-0.06);
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        nudgeAim(worldRef.current, 0, 0.08);
        paint();
      } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        nudgeAim(worldRef.current, 0, -0.08);
        paint();
      } else if (e.code === "Space" && !(e.target as HTMLElement)?.closest("button")) {
        e.preventDefault();
        if (!e.repeat) triggerFire();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useGameLoop(running && !finishedAll, (frames) => {
    const events = stepCastle(worldRef.current, frames / 60);
    handleEvents(events);
    paint();
  });

  const nextCastle = () => {
    const w = worldRef.current;
    if (finishedAll) {
      resetAll();
      return;
    }
    worldRef.current = createCastle(w.stageIndex + 1, w.score);
    setHud(readHud(worldRef.current));
    paint();
  };

  const onCanvasDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!running || finishedAll || hud.won || e.button !== 0) return;
    const w = worldRef.current;
    if (w.shots.length > 0) {
      triggerFire();
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { id: e.pointerId, startX: e.clientX, startY: e.clientY, moved: false };
  };

  const onCanvasMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId || !running) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = WORLD_W / Math.max(1, rect.width);
    const scaleY = WORLD_H / Math.max(1, rect.height);
    const dx = (e.clientX - d.startX) * scaleX;
    const dy = (e.clientY - d.startY) * scaleY;
    if (Math.hypot(dx, dy) > 8) {
      d.moved = true;
      setAimPull(worldRef.current, dx, dy);
      paint();
    }
  };

  const onCanvasUp = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    if (d.moved) {
      triggerFire();
    } else {
      worldRef.current.aiming = false;
      paint();
    }
  };

  return (
    <section className="gf-sling" aria-label="Sapan Kalesi">
      <header className="gf-sling-bar">
        <strong>
          {hud.stage}/{CASTLES.length} · {hud.name}
        </strong>
        <span>
          🦉 {hud.rescued}/{hud.total}
        </span>
        <span>★ {hud.score}</span>
      </header>
      <div className="gf-sling-stage">
        <canvas
          ref={canvasRef}
          width={WORLD_W}
          height={WORLD_H}
          aria-label="Sapan Kalesi oyun alanı. Sapanı gerip bırakarak kuleleri devir."
          onPointerDown={onCanvasDown}
          onPointerMove={onCanvasMove}
          onPointerUp={onCanvasUp}
          onPointerCancel={() => {
            dragRef.current = null;
            worldRef.current.aiming = false;
          }}
        />
        {(hud.won || finishedAll) && (
          <div className="gf-sling-clear" role="dialog" aria-label="Kale kurtarıldı">
            <strong>
              {finishedAll ? "Beş kalenin dostları da özgür!" : `${hud.name} açıldı!`}
            </strong>
            <span>{hud.score} puan</span>
            <button type="button" className="gf-sling-fire" onClick={nextCastle}>
              {finishedAll ? "Yeniden oyna" : "Sıradaki kale ▶"}
            </button>
          </div>
        )}
      </div>
      <div className="gf-sling-controls" role="group" aria-label="Sapan kontrolleri">
        <button type="button" aria-label="Yukarı nişan" onClick={() => adjustAim(0.08)}>
          <i aria-hidden>▲</i>Yükselt
        </button>
        <button type="button" aria-label="Aşağı nişan" onClick={() => adjustAim(-0.08)}>
          <i aria-hidden>▼</i>Alçalt
        </button>
        <button
          type="button"
          className="gf-sling-fire"
          aria-label={hud.specialReady ? "Özel güç" : "Fırlat"}
          onClick={triggerFire}
        >
          <i aria-hidden>{hud.specialReady ? "✦" : "🎯"}</i>
          {hud.specialReady ? "Özel" : "Fırlat"}
        </button>
      </div>
    </section>
  );
}
