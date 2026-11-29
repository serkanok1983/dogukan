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
  BOARD_H,
  BOARD_W,
  MARBLE_STAGES,
  createContraption,
  flipRampAt,
  flipSelectedRamp,
  releaseMarbleStream,
  selectNextRamp,
  stepContraption,
  type ContraptionWorld,
} from "./marble/contraption";
import { drawMarbleBoard } from "./marble/marbleArt";
import "./marble/marble.css";

function readHud(w: ContraptionWorld) {
  const lit = w.chimes.filter((c) => c.lit).length;
  return {
    stage: w.stageIndex + 1,
    name: w.spec.name,
    caught: w.caught,
    quota: w.spec.quota,
    lit,
    chimes: w.chimes.length,
    score: w.score,
    won: w.won,
  };
}

export default function MarbleMelody() {
  const running = useGameRunning();
  const { resetMilestones, reportLevel, submitFinal, checkMilestone } =
    useGameScore("melodi-bilyeleri");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<ContraptionWorld>(createContraption(0, 0));
  const reducedRef = useRef(false);
  const [hud, setHud] = useState(() => readHud(createContraption(0, 0)));
  const [finishedAll, setFinishedAll] = useState(false);

  const paint = () => {
    const c = canvasRef.current?.getContext("2d");
    if (c) drawMarbleBoard(c, worldRef.current, reducedRef.current);
  };

  const resetAll = () => {
    worldRef.current = createContraption(0, 0);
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

  const handleEvents = (events: ReturnType<typeof stepContraption>) => {
    const w = worldRef.current;
    for (const ev of events) {
      if (ev === "drop") {
        playActionCue("glassBrick", 1.15);
        haptic("tick");
      } else if (ev === "flip") {
        playActionCue("cabinHinge", 1.1);
        haptic("tick");
      } else if (ev === "select") {
        sounds.tap();
      } else if (ev === "woodTap") {
        playActionCue("paddle", 1.2);
      } else if (ev === "chime0") {
        sounds.bell(0);
        haptic("tick");
      } else if (ev === "chime1") {
        sounds.bell(1);
        haptic("tick");
      } else if (ev === "chime2") {
        sounds.bell(2);
        haptic("tick");
      } else if (ev === "chime3") {
        sounds.bell(3);
        haptic("tick");
      } else if (ev === "goal") {
        sounds.coin();
        haptic("hit");
      } else if (ev === "stageClear") {
        reportLevel(w.stageIndex + 1);
        sounds.levelUp();
        haptic("win");
        if (w.stageIndex + 1 >= MARBLE_STAGES.length) {
          setFinishedAll(true);
          void submitFinal(w.score, { level: MARBLE_STAGES.length });
        }
      }
    }
    if (events.some((e) => e !== "woodTap")) {
      setHud(readHud(w));
      void checkMilestone(w.score);
    }
  };

  const onSelect = () => {
    if (!running || finishedAll) return;
    handleEvents(selectNextRamp(worldRef.current));
    paint();
  };

  const onFlip = () => {
    if (!running || finishedAll) return;
    handleEvents(flipSelectedRamp(worldRef.current));
    paint();
  };

  const onDrop = () => {
    if (!running || finishedAll) return;
    handleEvents(releaseMarbleStream(worldRef.current));
    paint();
  };

  useEffect(() => {
    if (!running || finishedAll) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "ArrowLeft" || e.code === "ArrowRight" || e.code === "Tab") {
        if (e.code !== "Tab") {
          e.preventDefault();
          onSelect();
        }
      } else if (e.code === "ArrowUp" || e.code === "ArrowDown" || e.code === "KeyR") {
        e.preventDefault();
        onFlip();
      } else if (
        e.code === "Space" &&
        !(e.target as HTMLElement)?.closest("button")
      ) {
        e.preventDefault();
        onDrop();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useGameLoop(running && !finishedAll, (frames) => {
    const events = stepContraption(worldRef.current, frames / 60);
    handleEvents(events);
    paint();
  });

  const advanceStage = () => {
    const w = worldRef.current;
    if (finishedAll) {
      resetAll();
      return;
    }
    worldRef.current = createContraption(w.stageIndex + 1, w.score);
    setHud(readHud(worldRef.current));
    paint();
  };

  const onCanvasTap = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!running || finishedAll || hud.won || e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scale = Math.min(rect.width / BOARD_W, rect.height / BOARD_H);
    const padX = (rect.width - BOARD_W * scale) / 2;
    const padY = (rect.height - BOARD_H * scale) / 2;
    const bx = (e.clientX - rect.left - padX) / Math.max(0.01, scale);
    const by = (e.clientY - rect.top - padY) / Math.max(0.01, scale);
    const flipped = flipRampAt(worldRef.current, bx, by);
    if (flipped.length) {
      handleEvents(flipped);
      paint();
    } else if (by < 110) {
      onDrop();
    }
  };

  return (
    <section className="gf-marble" aria-label="Melodi Bilyeleri">
      <header className="gf-marble-bar">
        <strong>
          {hud.stage}/{MARBLE_STAGES.length} · {hud.name}
        </strong>
        <span>
          🔮 {hud.caught}/{hud.quota} · ♪ {hud.lit}/{hud.chimes}
        </span>
        <span>★ {hud.score}</span>
      </header>
      <div className="gf-marble-stage">
        <canvas
          ref={canvasRef}
          width={BOARD_W}
          height={BOARD_H}
          aria-label="Melodi Bilyeleri parkuru. Ahşap oluklara dokunarak yönünü çevir, bilyeleri müzikli çanlardan geçir."
          onPointerDown={onCanvasTap}
        />
        {(hud.won || finishedAll) && (
          <div className="gf-marble-clear" role="dialog" aria-label="Parkur tamamlandı">
            <strong>
              {finishedAll ? "Büyük orkestra tamamlandı!" : `${hud.name} çaldı!`}
            </strong>
            <span>{hud.score} puan</span>
            <button type="button" className="gf-marble-drop" onClick={advanceStage}>
              {finishedAll ? "Yeniden çal" : "Sıradaki parkur ▶"}
            </button>
          </div>
        )}
      </div>
      <div className="gf-marble-controls" role="group" aria-label="Bilye parkuru kontrolleri">
        <button type="button" aria-label="Oluk seç" onClick={onSelect}>
          <i aria-hidden>⇄</i>Oluk seç
        </button>
        <button type="button" aria-label="Oluğu çevir" onClick={onFlip}>
          <i aria-hidden>↻</i>Çevir
        </button>
        <button
          type="button"
          className="gf-marble-drop"
          aria-label="Bilye bırak"
          onClick={onDrop}
        >
          <i aria-hidden>🔮</i>Bilye bırak
        </button>
      </div>
    </section>
  );
}
