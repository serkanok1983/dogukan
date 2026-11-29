"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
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
  const painting = useRef<HTMLCanvasElement | null>(null);
  const overview = useRef<HTMLCanvasElement>(null);
  const pad = useRef<HTMLDivElement>(null);
  const held = useRef(new Map<string, Direction>());
  const canvasSwipe = useRef<{ id: number; x: number; y: number } | null>(null);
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

  const showHeld = useCallback(() => {
    const directions = new Set(held.current.values());
    pad.current?.querySelectorAll<HTMLButtonElement>("button[data-direction]").forEach(button => {
      button.toggleAttribute("data-held", directions.has(button.dataset.direction as Direction));
    });
  }, []);
  const release = useCallback((key?: string) => {
    if (key === undefined) held.current.clear();
    else if (!held.current.delete(key)) return;
    showHeld();
  }, [showHeld]);

  const render = () => {
    const screen = canvas.current;
    if (!screen || !screen.width || !screen.height) return;
    const c = screen.getContext("2d");
    if (!c) return;
    if (!painting.current) {
      painting.current = document.createElement("canvas");
      painting.current.width = WIDTH * 2;
      painting.current.height = HEIGHT * 2;
    }
    const source = painting.current;
    const world = source.getContext("2d");
    if (!world) return;
    world.setTransform(2, 0, 0, 2, 0, 0);
    world.save();
    spec.draw(world, game.current, reduced.current);
    world.restore();
    drawParticles(world, motes.current);

    const zoom = Math.max(screen.width / WIDTH, screen.height / HEIGHT);
    const width = screen.width / zoom, height = screen.height / zoom;
    const [px, py] = spec.point(game.current);
    const x = Math.max(0, Math.min(WIDTH - width, px - width / 2));
    const y = Math.max(0, Math.min(HEIGHT - height, py - height / 2));
    c.drawImage(source, x * 2, y * 2, width * 2, height * 2, 0, 0, screen.width, screen.height);
    const map = overview.current;
    if (map) {
      const ctx = map.getContext("2d");
      if (ctx) {
        ctx.drawImage(source, 0, 0, map.width, map.height);
        ctx.strokeStyle = "#fff8c0";
        ctx.lineWidth = 3;
        ctx.strokeRect(x / WIDTH * map.width, y / HEIGHT * map.height,
          width / WIDTH * map.width, height / HEIGHT * map.height);
      }
    }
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
      release();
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
    showHeld();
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
    const clear = () => release();
    const onDown = (e: KeyboardEvent) => keyPressed(e);
    const onUp = (e: KeyboardEvent) => {
      release(e.code);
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
  }, [release]);
  const firstPaint = useEffectEvent(render);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const resize = () => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.round(rect.width * ratio);
      el.height = Math.round(rect.height * ratio);
      firstPaint();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    release();
    firstPaint();
  }, [running, release]);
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
    release();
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
        <canvas ref={overview} width={130} height={102} className="gf-grid-overview"
          role="img" aria-label="Haritanın tamamı ve görünen alan" />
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
          onPointerDown={(e) => {
            if (!running || scene.phase !== "playing" || canvasSwipe.current) return;
            canvasSwipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            const sw = canvasSwipe.current;
            if (!sw || sw.id !== e.pointerId || !running || scene.phase !== "playing") return;
            const dx = e.clientX - sw.x;
            const dy = e.clientY - sw.y;
            if (Math.hypot(dx, dy) < 24) return;
            const dir: Direction =
              Math.abs(dx) > Math.abs(dy)
                ? dx > 0
                  ? "right"
                  : "left"
                : dy > 0
                  ? "down"
                  : "up";
            sw.x = e.clientX;
            sw.y = e.clientY;
            move(dir);
            render();
          }}
          onPointerUp={(e) => {
            if (canvasSwipe.current?.id === e.pointerId) canvasSwipe.current = null;
          }}
          onPointerCancel={(e) => {
            if (canvasSwipe.current?.id === e.pointerId) canvasSwipe.current = null;
          }}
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
      <div className="gf-grid-controls" ref={pad} aria-label="Yön tuşları">
        {BUTTONS.map(([dir, icon, label]) => (
          <button
            key={dir}
            type="button"
            aria-label={label}
            data-direction={dir}
            disabled={scene.phase !== "playing"}
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              press(String(e.pointerId), dir);
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const key = String(e.pointerId);
              const next = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLButtonElement>("button[data-direction]");
              const direction = next?.parentElement === pad.current
                ? next?.dataset.direction as Direction | undefined
                : undefined;
              if (held.current.get(key) === direction) return;
              release(key);
              if (direction) press(key, direction);
            }}
            onPointerUp={(e) => release(String(e.pointerId))}
            onLostPointerCapture={(e) => release(String(e.pointerId))}
            onPointerCancel={(e) => release(String(e.pointerId))}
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
