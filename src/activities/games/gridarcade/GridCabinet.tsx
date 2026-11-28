"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useGameLoop, FRAME_MS } from "@/hooks/useGameLoop";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { useGameBoot } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import {
  drawParticles,
  spawnBurst,
  updateParticles,
  type Particle,
} from "@/lib/particles";
import { sounds } from "@/lib/sounds";
import { expeditionEffect } from "../frontiers/expeditionAudio";
import {
  HEIGHT,
  WIDTH,
  type Cabinet,
  type Direction,
  type GridState,
  type Signal,
} from "./types";
import "./grid-cabinet.css";

const KEYS: Record<string, Direction> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
};
const BUTTONS = [
  ["left", "←", "Sola git"],
  ["up", "↑", "Yukarı git"],
  ["down", "↓", "Aşağı git"],
  ["right", "→", "Sağa git"],
] as const;

export function GridCabinet<G extends GridState>({
  spec,
}: {
  spec: Cabinet<G>;
}) {
  const [initial] = useState(() => spec.make(1));
  const game = useRef(initial);
  const canvas = useRef<HTMLCanvasElement>(null);
  const held = useRef(new Map<string, Direction>());
  const delay = useRef(0);
  const lastLock = useRef(-Infinity);
  const motes = useRef<Particle[]>([]);
  const reduced = useRef(false);
  const [score, setScore] = useState(initial.score);
  const [status, setStatus] = useState(() => spec.status(initial));
  const [objective, setObjective] = useState(() => spec.objective(initial));
  const [scene, setScene] = useState(() => ({
    name: spec.name(initial),
    level: 1,
    phase: initial.phase,
  }));
  const running = useGameRunning();
  const { resetMilestones, reportLevel, submitFinal } = useGameScore(spec.slug);
  const levelLine = `${scene.level}. bölüm, ${scene.name}`;
  const result = scene.phase === "won" ? "Bölüm tamamlandı" : "Tekrar dene";
  const nextLabel = scene.phase === "won" ? "Sonraki bölüm" : "Yeniden başla";

  const render = () => {
    const c = canvas.current?.getContext("2d");
    if (!c) return;
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.save();
    spec.draw(c, game.current, reduced.current);
    c.restore();
    drawParticles(c, motes.current);
  };
  const refresh = () => {
    setScore(game.current.score);
    setStatus(spec.status(game.current));
    setObjective(spec.objective(game.current));
  };
  const update = (signal: Signal, wasPlaying: boolean) => {
    const g = game.current;
    if (signal !== "quiet") {
      const [x, y] = spec.point(g);
      const burst = (count: number, colors: string[]) => {
        if (!reduced.current)
          spawnBurst(motes.current, x, y, count, colors, 1.5);
      };
      switch (signal) {
        case "dig":
          expeditionEffect("soil");
          burst(3, ["#cb875a", "#daaa70"]);
          break;
        case "trace":
          expeditionEffect("etch");
          break;
        case "core":
          expeditionEffect("crystal");
          haptic("tick");
          burst(15, ["#caffdf", "#5df8e0"]);
          break;
        case "dodge":
          expeditionEffect("dodge");
          burst(8, ["#ffe491", "#c9eff0"]);
          break;
        case "freeze":
          expeditionEffect("freeze");
          haptic("win");
          burst(18, ["#b5eaff", "#e2ffff"]);
          break;
        case "relay":
          expeditionEffect("circuit", 1.32);
          haptic("win");
          burst(22, ["#fff1a8", "#80fbc5"]);
          break;
        case "seal":
          expeditionEffect("circuit");
          haptic("win");
          burst(20, ["#9dffee", "#ffda77"]);
          break;
        case "push":
        case "fall":
          expeditionEffect("rubble", signal === "fall" ? 0.85 : 1.25);
          break;
        case "hit":
          sounds.explode();
          haptic("fail");
          burst(15, ["#ff9c83", "#ffe0aa"]);
          break;
        case "locked":
          if (g.clock - lastLock.current > 3) {
            lastLock.current = g.clock;
            sounds.softWrong();
          }
          break;
      }
      refresh();
    }
    if (wasPlaying && g.phase !== "playing") {
      held.current.clear();
      if (g.phase === "won") {
        reportLevel(g.level);
        sounds.levelUp();
      } else sounds.gameOver();
      void submitFinal(g.score, { level: g.level });
      setScene({ name: spec.name(g), level: g.level, phase: g.phase });
      refresh();
    }
  };
  const move = (dir: Direction) => {
    const g = game.current;
    if (g.phase !== "playing") return;
    update(spec.move(g, dir), true);
  };
  const press = (key: string, dir: Direction) => {
    if (!running || game.current.phase !== "playing" || held.current.has(key))
      return;
    held.current.set(key, dir);
    move(dir);
    delay.current = spec.moveDelay;
    render();
  };
  const keyPressed = useEffectEvent((e: KeyboardEvent) => {
    const dir = KEYS[e.code];
    if (!running || !dir || game.current.phase !== "playing") return;
    e.preventDefault();
    if (!e.repeat) press(e.code, dir);
  });

  useEffect(() => {
    const clear = () => held.current.clear();
    const onDown = (e: KeyboardEvent) => keyPressed(e);
    const onUp = (e: KeyboardEvent) => {
      held.current.delete(e.code);
    };
    document.addEventListener("keydown", onDown);
    document.addEventListener("keyup", onUp);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const preference = () => {
      reduced.current = media.matches;
    };
    preference();
    media.addEventListener("change", preference);
    return () => {
      document.removeEventListener("keydown", onDown);
      document.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
      media.removeEventListener("change", preference);
    };
  }, []);
  const firstPaint = useEffectEvent(render);
  useEffect(() => {
    held.current.clear();
    firstPaint();
  }, [running]);
  useGameBoot(() => {
    resetMilestones();
  });
  useGameLoop(running && scene.phase === "playing", (dt) => {
    const g = game.current;
    const seconds = (dt * FRAME_MS) / 1000;
    delay.current -= seconds;
    if (held.current.size && delay.current <= 0) {
      const keys = Array.from(held.current.values());
      move(keys[keys.length - 1]);
      delay.current = spec.moveDelay;
    }
    if (g.phase === "playing") update(spec.tick(g, seconds), true);
    updateParticles(motes.current, dt);
    render();
  });
  const restart = (level: number) => {
    if (!running) return;
    const g = spec.make(level);
    game.current = g;
    held.current.clear();
    delay.current = 0;
    lastLock.current = -Infinity;
    motes.current = [];
    setScene({ name: spec.name(g), level, phase: g.phase });
    refresh();
    render();
    resetMilestones();
    sounds.spring();
  };
  return (
    <section
      className={`gf-grid-cabinet gf-grid-${spec.slug}`}
      aria-label={spec.title}
    >
      <div className="gf-grid-dash">
        <div>
          <strong>{scene.name}</strong>
          <span>{status}</span>
        </div>
        <span className="gf-grid-score" aria-label={`${score} puan`}>
          {score} ✦
        </span>
      </div>
      <div className="gf-grid-screen">
        <canvas
          ref={canvas}
          width={WIDTH * 2}
          height={HEIGHT * 2}
          aria-label={`${spec.title}. ${levelLine}. ${status}. ${spec.hint}`}
          role="img"
        />
        {scene.phase !== "playing" && (
          <div className="gf-grid-result">
            <strong>{result}</strong>
            <button
              type="button"
              onClick={() =>
                restart(scene.level + Number(scene.phase === "won"))
              }
            >
              {nextLabel}
            </button>
          </div>
        )}
      </div>
      <p className="gf-grid-objective">{objective}</p>
      <div className="gf-grid-controls" aria-label="Yön tuşları">
        {BUTTONS.map(([dir, icon, label]) => (
          <button
            key={dir}
            type="button"
            aria-label={label}
            disabled={scene.phase !== "playing"}
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              press(String(e.pointerId), dir);
            }}
            onPointerUp={(e) => held.current.delete(String(e.pointerId))}
            onLostPointerCapture={(e) =>
              held.current.delete(String(e.pointerId))
            }
            onPointerCancel={(e) => held.current.delete(String(e.pointerId))}
            onClick={(e) => {
              if (!e.detail && running) {
                move(dir);
                render();
              }
            }}
          >
            <span aria-hidden>{icon}</span>
          </button>
        ))}
      </div>
      {spec.slug === "cekirdek-kuryesi" && scene.phase === "playing" && (
        <button
          type="button"
          className="gf-grid-reset"
          aria-label="Mağarayı baştan kaz"
          onClick={() => restart(scene.level)}
        >
          <span aria-hidden>↺</span>
          <span> Mağarayı baştan kaz</span>
        </button>
      )}
    </section>
  );
}
