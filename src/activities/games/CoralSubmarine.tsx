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
  DIVES,
  OCEAN_H,
  OCEAN_W,
  VIEW_H,
  VIEW_W,
  createDive,
  pulseSonar,
  stepDive,
  triggerClaw,
  type DiveWorld,
} from "./submarine/reef";
import { drawCoralSubmarine } from "./submarine/reefArt";
import "./submarine/submarine.css";

function readHud(w: DiveWorld) {
  const scanned = w.creatures.filter((c) => c.scanned).length;
  const relics = w.relics.filter((r) => r.collected).length;
  return {
    dive: w.diveIndex + 1,
    name: w.spec.name,
    scanned,
    totalCreatures: w.creatures.length,
    relics,
    totalRelics: w.relics.length,
    score: w.score,
    won: w.won,
  };
}

export default function CoralSubmarine() {
  const running = useGameRunning();
  const { resetMilestones, reportLevel, submitFinal, checkMilestone } =
    useGameScore("mercan-denizaltisi");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<DiveWorld>(createDive(0, 0));
  const stickRef = useRef<[number, number]>([0, 0]);
  const keysRef = useRef(new Set<string>());
  const guideRef = useRef<{ id: number; worldX: number; worldY: number } | null>(null);
  const reducedRef = useRef(false);
  const [hud, setHud] = useState(() => readHud(createDive(0, 0)));
  const [finishedAll, setFinishedAll] = useState(false);

  const paint = () => {
    const c = canvasRef.current?.getContext("2d");
    if (c) drawCoralSubmarine(c, worldRef.current, reducedRef.current);
  };

  const resetAll = () => {
    worldRef.current = createDive(0, 0);
    stickRef.current = [0, 0];
    keysRef.current.clear();
    guideRef.current = null;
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

  const handleEvents = (events: ReturnType<typeof stepDive>) => {
    const w = worldRef.current;
    for (const ev of events) {
      if (ev === "sonar") {
        playActionCue("prism", 0.92);
        haptic("tick");
      } else if (ev === "claw") {
        playActionCue("servo", 0.95);
        haptic("tick");
      } else if (ev === "scanned") {
        sounds.star();
        haptic("hit");
      } else if (ev === "salvaged") {
        playActionCue("checkpoint", 1.15);
        sounds.coin();
        haptic("win");
      } else if (ev === "diveClear") {
        reportLevel(w.diveIndex + 1);
        sounds.levelUp();
        haptic("win");
        if (w.diveIndex + 1 >= DIVES.length) {
          setFinishedAll(true);
          void submitFinal(w.score, { level: DIVES.length });
        }
      }
    }
    if (events.length) {
      setHud(readHud(w));
      void checkMilestone(w.score);
    }
  };

  const onSonar = () => {
    if (!running || finishedAll) return;
    handleEvents(pulseSonar(worldRef.current));
    paint();
  };

  const onClaw = () => {
    if (!running || finishedAll) return;
    handleEvents(triggerClaw(worldRef.current));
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
      } else if (e.code === "KeyZ" || e.code === "KeyF") {
        e.preventDefault();
        if (!e.repeat) onSonar();
      } else if (
        (e.code === "Space" || e.code === "KeyE") &&
        !(e.target as HTMLElement)?.closest("button")
      ) {
        e.preventDefault();
        if (!e.repeat) onClaw();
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

    const g = guideRef.current;
    if (g && Math.hypot(sx, sy) < 0.05) {
      const dx = g.worldX - w.x;
      const dy = g.worldY - w.y;
      const d = Math.hypot(dx, dy);
      if (d > 14) {
        sx = dx / d;
        sy = dy / d;
      }
    }
    const norm = Math.max(1, Math.hypot(sx, sy));
    handleEvents(stepDive(w, sx / norm, sy / norm, frames / 60));
    paint();
  });

  const advanceDive = () => {
    const w = worldRef.current;
    if (finishedAll) {
      resetAll();
      return;
    }
    worldRef.current = createDive(w.diveIndex + 1, w.score);
    setHud(readHud(worldRef.current));
    paint();
  };

  const setGuideFromPointer = (e: PointerEvent<HTMLCanvasElement>) => {
    const w = worldRef.current;
    const rect = e.currentTarget.getBoundingClientRect();
    const camX = Math.max(0, Math.min(OCEAN_W - VIEW_W, w.x - VIEW_W / 2));
    const camY = Math.max(0, Math.min(OCEAN_H - VIEW_H, w.y - VIEW_H / 2));
    guideRef.current = {
      id: e.pointerId,
      worldX: camX + ((e.clientX - rect.left) / Math.max(1, rect.width)) * VIEW_W,
      worldY: camY + ((e.clientY - rect.top) / Math.max(1, rect.height)) * VIEW_H,
    };
  };

  return (
    <section className="gf-sub" aria-label="Mercan Denizaltısı">
      <header className="gf-sub-bar">
        <strong>
          {hud.dive}/{DIVES.length} · {hud.name}
        </strong>
        <span>
          🐬 {hud.scanned}/{hud.totalCreatures} · 🦪 {hud.relics}/{hud.totalRelics}
        </span>
        <span>★ {hud.score}</span>
      </header>
      <div className="gf-sub-stage">
        <canvas
          ref={canvasRef}
          width={VIEW_W}
          height={VIEW_H}
          aria-label="Mercan Denizaltısı sualtı keşfi. Çubukla yüz, fenerle canlıları aydınlat, kıskaçla hazine çıkar."
          onPointerDown={(e) => {
            if (!running || finishedAll || hud.won || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setGuideFromPointer(e);
          }}
          onPointerMove={(e) => {
            if (guideRef.current?.id === e.pointerId) setGuideFromPointer(e);
          }}
          onPointerUp={(e) => {
            if (guideRef.current?.id === e.pointerId) guideRef.current = null;
          }}
          onPointerCancel={(e) => {
            if (guideRef.current?.id === e.pointerId) guideRef.current = null;
          }}
        />
        {(hud.won || finishedAll) && (
          <div className="gf-sub-clear" role="dialog" aria-label="Dalış tamamlandı">
            <strong>
              {finishedAll ? "Üç okyanus kuşağı da keşfedildi!" : `${hud.name} keşfedildi!`}
            </strong>
            <span>{hud.score} puan</span>
            <button type="button" className="gf-sub-claw" onClick={advanceDive}>
              {finishedAll ? "Yeniden dal" : "Daha derine dal ▶"}
            </button>
          </div>
        )}
      </div>
      <div className="gf-sub-controls" role="group" aria-label="Denizaltı kontrolleri">
        <Stick
          onMove={(x, y) => {
            if (running) stickRef.current = [x, y];
          }}
        />
        <button type="button" aria-label="Sonar feneri" onClick={onSonar}>
          <i aria-hidden>🔦</i>Fener
        </button>
        <button
          type="button"
          className="gf-sub-claw"
          aria-label="Kıskaç"
          onClick={onClaw}
        >
          <i aria-hidden>🦾</i>Kıskaç
        </button>
      </div>
    </section>
  );
}
