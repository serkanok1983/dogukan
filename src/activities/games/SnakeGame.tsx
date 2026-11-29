"use client";

import { ClassicField } from "./classics/ClassicField";

import { useCallback, useEffect, useRef, useState } from "react";
import { matchGameKey } from "@/lib/gameKeys";
import { drawParticles, spawnBurst, updateParticles, type Particle } from "@/lib/particles";
import { createGameJuice } from "@/lib/gameJuice";
import { useGameActive, useGameBoot } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { FRAME_MS, useGameLoop } from "@/hooks/useGameLoop";
import { sounds } from "@/lib/sounds";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";
import { useCanvasFit } from "@/hooks/useCanvasFit";
import { GameTouchBar } from "@/components/GameTouchBar";
import { speak } from "@/lib/speech";

import { nextFruit, portalExit, snakeGrove } from "./classics/ports";

const GAME_SLUG = "yilan-oyunu";
const GRID = 24;
const CELL = 24;
const GAME_SIZE = GRID * CELL;
/** Adım süresi (ms): yavaş başlar, yılan uzadıkça hızlanır. */
const BASE_STEP_MS = 195;
const MIN_STEP_MS = 82;
const WAIT_LINE = "Bir oka bas, yılan yola çıksın!";

function snakeStepMs(length: number): number {
  return Math.max(MIN_STEP_MS, BASE_STEP_MS - (length - 1) * 3);
}

export type Pt = { x: number; y: number };

/**
 * Tek adımda iki hızlı dönüş tuşunu sıraya koyar (ör. Yukarı → Sol).
 * Böylece ikinci tuş kaybolmaz ve yılan kendi üstüne dönmez.
 */
export function enqueueSnakeTurn(
  currentDir: Pt,
  queue: Pt[],
  candidate: Pt,
  free: boolean,
): Pt[] {
  const ref = queue.length > 0 ? queue[queue.length - 1] : currentDir;
  if (ref.x === candidate.x && ref.y === candidate.y) return queue;
  if (!free && ref.x === -candidate.x && ref.y === -candidate.y) return queue;
  if (free) return [candidate];
  if (queue.length >= 2) return [queue[0], candidate];
  return [...queue, candidate];
}

export function SnakeGame() {
  const active = useGameActive();
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  useCanvasFit(canvasRef, GAME_SIZE, GAME_SIZE, { hudRef, minWidth: 300, dpr: "auto" });
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const [apples, setApples] = useState(0);
  const scoreGame = useGameScore(GAME_SLUG);
  const submitted = useRef(false);
  const juiceRef = useRef(createGameJuice());
  const accRef = useRef(0);
  const particles = useRef<Particle[]>([]);
  /** İlk yön tuşuna kadar yılan bekler (çocuk hazır olmadan duvara çarpmasın). */
  const waitingRef = useRef(true);
  const state = useRef({
    snake: [{ x: 12, y: 12 }] as Pt[],
    dir: { x: 1, y: 0 },
    queue: [] as Pt[],
    food: { x: 15, y: 12 },
    starFood: null as (Pt & { ttl: number }) | null,
    apples: 0,
    bonus: true,
  });

  const draw = useCallback((dt = 0) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const fx = juiceRef.current;
    const { snake, food, starFood, dir } = state.current;
    const pulse = 0.7 + Math.sin(performance.now() * 0.008) * 0.3;
    const grove = snakeGrove(state.current.apples);
    ctx.fillStyle = "#0f2429";
    ctx.fillRect(0, 0, GAME_SIZE, GAME_SIZE);
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        if ((i + j) % 2 === 0) {
          ctx.fillStyle = "rgba(255,255,255,0.028)";
          ctx.fillRect(i * CELL, j * CELL, CELL, CELL);
        }
      }
    }
    ctx.save();
    fx.applyTransform(ctx);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const gate of grove.gates) {
      const x = (gate.x + 0.5) * CELL;
      const y = (gate.y + 0.5) * CELL;
      ctx.fillStyle = grove.water;
      ctx.fillRect(x - CELL / 2, y - CELL / 2, CELL, CELL);
      ctx.strokeStyle = "#82ffdf";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y, CELL * 0.39, CELL * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#ffdd83";
      ctx.fillRect(x - 2, y - CELL * 0.38, 4, 4);
    }

    for (let i = snake.length - 1; i >= 0; i--) {
      const s = snake[i];
      const cx = s.x * CELL + CELL / 2;
      const cy = s.y * CELL + CELL / 2;
      const r = i === 0 ? CELL * 0.45 : Math.max(CELL * 0.32, CELL * 0.42 - i * 0.12);
      ctx.fillStyle = i === 0 ? "#22d3ee" : i % 2 === 0 ? "#34d399" : "#10b981";
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      if (i > 0) {
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.beginPath();
        ctx.arc(cx - r * 0.25, cy - r * 0.25, r * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const head = snake[0];
    const hx = head.x * CELL + CELL / 2;
    const hy = head.y * CELL + CELL / 2;
    const exOff = dir.y !== 0 ? 4 : dir.x * 3;
    const eyOff = dir.x !== 0 ? 4 : dir.y * 3;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(hx + (dir.x !== 0 ? exOff : -exOff), hy + (dir.y !== 0 ? eyOff : -eyOff), 3.2, 0, Math.PI * 2);
    ctx.arc(hx + exOff, hy + eyOff, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(hx + (dir.x !== 0 ? exOff + dir.x : -exOff), hy + (dir.y !== 0 ? eyOff + dir.y : -eyOff), 1.6, 0, Math.PI * 2);
    ctx.arc(hx + exOff + dir.x, hy + eyOff + dir.y, 1.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.55 + pulse * 0.45;
    ctx.font = `${CELL - 3}px serif`;
    ctx.fillText("🍎", food.x * CELL + CELL / 2, food.y * CELL + CELL / 2);
    if (starFood) {
      ctx.font = `${CELL - 2}px serif`;
      ctx.fillText("🌟", starFood.x * CELL + CELL / 2, starFood.y * CELL + CELL / 2);
    }
    ctx.globalAlpha = 1;

    if (waitingRef.current) {
      ctx.globalAlpha = 0.45 + pulse * 0.45;
      ctx.fillStyle = "#fde047";
      ctx.font = `${CELL}px serif`;
      ctx.fillText("▲", hx, hy - CELL * 1.6);
      ctx.fillText("▼", hx, hy + CELL * 1.6);
      ctx.fillText("◀", hx - CELL * 1.6, hy);
      ctx.fillText("▶", hx + CELL * 1.6, hy);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    if (dt > 0) {
      fx.update(dt);
      updateParticles(particles.current, dt);
    }
    fx.draw(ctx, GAME_SIZE, GAME_SIZE);
    drawParticles(ctx, particles.current);
  }, []);

  const reset = useCallback(() => {
    state.current = {
      snake: [{ x: 12, y: 12 }],
      dir: { x: 1, y: 0 },
      queue: [],
      food: { x: 15, y: 12 },
      starFood: null,
      apples: 0,
      bonus: true,
    };
    particles.current = [];
    accRef.current = 0;
    waitingRef.current = true;
    speak(WAIT_LINE);
    setScore(0);
    setApples(0);
    setOver(false);
    submitted.current = false;
    scoreGame.resetMilestones();
    draw(0);
  }, [draw, scoreGame]);

  useGameBoot(reset);

  useEffect(() => {
    if (over && !submitted.current) {
      submitted.current = true;
      void scoreGame.submitFinal(score);
    }
  }, [over, score, scoreGame]);

  const queueDirection = useCallback((candidate: Pt) => {
    const st = state.current;
    const free = waitingRef.current;
    const nextQueue = enqueueSnakeTurn(st.dir, st.queue, candidate, free);
    if (nextQueue !== st.queue) {
      st.queue = nextQueue;
      if (free) waitingRef.current = false;
    }
  }, []);

  const stepSnake = useCallback(() => {
    if (!running || over) return;
    const st = state.current;
    const fx = juiceRef.current;
    if (st.queue.length > 0) {
      st.dir = st.queue.shift()!;
    }
    if (st.starFood) {
      st.starFood.ttl -= 1;
      if (st.starFood.ttl <= 0) st.starFood = null;
    }
    const incoming = { x: st.snake[0].x + st.dir.x, y: st.snake[0].y + st.dir.y };
    const portal = portalExit(incoming, st.apples);
    const head = portal ?? incoming;
    if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID) {
      setOver(true);
      fx.shakeScreen(10);
      fx.flashScreen(0.25);
      fx.haptic("fail");
      sounds.wrong();
      return;
    }
    const eating = head.x === st.food.x && head.y === st.food.y;
    const solid = eating ? st.snake : st.snake.slice(0, -1);
    if (solid.some((s) => s.x === head.x && s.y === head.y)) {
      setOver(true);
      fx.shakeScreen(10);
      fx.flashScreen(0.25);
      fx.haptic("fail");
      sounds.wrong();
      return;
    }
    if (portal) {
      sounds.tap();
      fx.haptic("tick");
      if (st.bonus) {
        st.bonus = false;
        setScore((s) => s + 5);
        fx.popScore(head.x * CELL + CELL / 2, head.y * CELL, "+5", "#67e8f9");
      }
    }
    st.snake.unshift(head);

    if (st.starFood && head.x === st.starFood.x && head.y === st.starFood.y) {
      st.starFood = null;
      sounds.star();
      fx.haptic("hit");
      fx.burst(head.x * CELL + CELL / 2, head.y * CELL + CELL / 2, "#fde047", 16);
      fx.popScore(head.x * CELL + CELL / 2, head.y * CELL - 6, "+25 🌟", "#fde047");
      setScore((s) => {
        const ns = s + 25;
        void scoreGame.checkMilestone(ns);
        return ns;
      });
    }

    if (eating) {
      sounds.pop();
      fx.haptic("tick");
      spawnBurst(particles.current, head.x * CELL + CELL / 2, head.y * CELL + CELL / 2, 8, [
        "#4ade80",
        "#fde047",
        "#fff",
      ]);
      fx.burst(head.x * CELL + CELL / 2, head.y * CELL + CELL / 2, "#34d399", 10);
      fx.popScore(head.x * CELL + CELL / 2, head.y * CELL, "+10");
      setScore((s) => {
        const ns = s + 10;
        void scoreGame.checkMilestone(ns);
        return ns;
      });
      st.apples++;
      setApples(st.apples);
      st.bonus = true;
      const next = nextFruit(st.snake, st.apples);
      if (next) {
        st.food = next;
        if (st.apples % 5 === 0 && !st.starFood) {
          const starSpot = nextFruit([...st.snake, next], st.apples);
          if (starSpot) st.starFood = { ...starSpot, ttl: 34 };
        }
      } else {
        sounds.win();
        fx.haptic("win");
        setOver(true);
      }
    } else {
      st.snake.pop();
    }
  }, [running, over, scoreGame]);

  useGameLoop(running && !over, (dt) => {
    const elapsedMs = dt * FRAME_MS;
    accRef.current = waitingRef.current ? 0 : accRef.current + elapsedMs;
    const speedMs = snakeStepMs(state.current.snake.length);
    while (accRef.current >= speedMs && !over) {
      accRef.current -= speedMs;
      stepSnake();
    }
    draw(dt);
  });

  useEffect(() => {
    draw(0);
  }, [draw]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!running || over) return;
      if (matchGameKey(e, "ArrowUp") || e.key === "w") {
        e.preventDefault();
        queueDirection({ x: 0, y: -1 });
      } else if (matchGameKey(e, "ArrowDown") || e.key === "s") {
        e.preventDefault();
        queueDirection({ x: 0, y: 1 });
      } else if (matchGameKey(e, "ArrowLeft") || e.key === "a") {
        e.preventDefault();
        queueDirection({ x: -1, y: 0 });
      } else if (matchGameKey(e, "ArrowRight") || e.key === "d") {
        e.preventDefault();
        queueDirection({ x: 1, y: 0 });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running, over, queueDirection]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !running || over) return;
    let start: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      start = { x: e.clientX, y: e.clientY };
    };
    const onMove = (e: PointerEvent) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (Math.hypot(dx, dy) < 22) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        queueDirection({ x: dx > 0 ? 1 : -1, y: 0 });
      } else {
        queueDirection({ x: 0, y: dy > 0 ? 1 : -1 });
      }
      start = { x: e.clientX, y: e.clientY };
    };
    const onUp = () => {
      start = null;
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    return () => {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, [running, over, queueDirection]);

  return (
    <div className="game-panel canvas-game acelya-game fullscreen-game">
      <div ref={hudRef} className="gf-classic-hud acelya-hud">
        <ScoreHud
          score={score}
          selfHigh={scoreGame.selfHigh}
          rivalHigh={scoreGame.rivalHigh}
          rivalName={scoreGame.rivalName}
          playerName={scoreGame.playerName}
        />
        <p className="round-label">{snakeGrove(apples).name} · İki turkuaz kapı bir tünel.</p>
        {!active && <p className="game-waiting">ℹ️ Başla&apos;ya basınca yılan hareket eder</p>}
      </div>
      <ClassicField width={GAME_SIZE} height={GAME_SIZE}>
        <canvas ref={canvasRef} width={GAME_SIZE} height={GAME_SIZE} className="game-canvas touch-canvas" />
      </ClassicField>
      {over && (
        <div className="game-over">
          <p>💥 Oyun bitti! Skor: {score}</p>
          <button type="button" className="btn-primary" onClick={reset}>
            Tekrar oyna
          </button>
        </div>
      )}
      <GameTouchBar gameId="snake" />
    </div>
  );
}
