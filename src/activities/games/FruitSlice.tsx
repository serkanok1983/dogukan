"use client";

import { useClassicWidth } from "./classics/useClassicField";
import { ClassicField } from "./classics/ClassicField";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { drawParticles, spawnBurst, updateParticles, type Particle } from "@/lib/particles";
import { createGameJuice } from "@/lib/gameJuice";
import { useGameActive, useGameBoot } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useCanvasFit } from "@/hooks/useCanvasFit";
import { FRAME_MS, useGameLoop } from "@/hooks/useGameLoop";
import { sounds } from "@/lib/sounds";
import { pickRandom, randInt } from "@/lib/utils";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";
import { canvasFont } from "@/lib/canvasFont";

import { frostFruit, fruitTimeScale } from "./classics/supplies";

const GAME_SLUG = "meyve-bicagi";

type Fruit = {
  id: number;
  emoji: string;
  juiceColor: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  pts: number;
  sliced: boolean;
  bomb?: boolean;
  frost?: boolean;
};

type FruitHalf = {
  emoji: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  r: number;
  side: -1 | 1;
  life: number;
};

const FRUITS = [
  { emoji: "🍉", pts: 15, r: 28, juiceColor: "#fb7185" },
  { emoji: "🍎", pts: 10, r: 24, juiceColor: "#f87171" },
  { emoji: "🍊", pts: 12, r: 24, juiceColor: "#fb923c" },
  { emoji: "🍋", pts: 10, r: 22, juiceColor: "#fde047" },
  { emoji: "🍌", pts: 10, r: 22, juiceColor: "#fef08a" },
  { emoji: "🍇", pts: 8, r: 20, juiceColor: "#c084fc" },
  { emoji: "🥝", pts: 15, r: 24, juiceColor: "#86efac" },
  { emoji: "🍑", pts: 12, r: 24, juiceColor: "#fdba74" },
];

const H = 500;
const DURATION = 50;
const MAX_FRUITS = 6;

function markFruitSliced(f: Fruit) {
  f.sliced = true;
}

function stepFruits(list: Fruit[], pace: number, dt: number, W: number, H: number) {
  return list.filter((f) => {
    if (f.sliced) return false;
    f.x += f.vx * pace * dt;
    f.y += f.vy * pace * dt;
    f.vy += 0.18 * pace * dt;
    return f.y < H + 60 && f.x > -60 && f.x < W + 60;
  });
}

function stepHalves(list: FruitHalf[], dt: number, H: number) {
  return list.filter((h) => {
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    h.vy += 0.28 * dt;
    h.rot += h.vrot * dt;
    h.life -= dt;
    return h.life > 0 && h.y < H + 70;
  });
}

function scaleFruitPositions(fruits: Fruit[], halves: FruitHalf[], factor: number) {
  for (const item of fruits) item.x *= factor;
  for (const half of halves) half.x *= factor;
}

export function lineIntersectsCircle(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cx: number,
  cy: number,
  r: number,
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const fx = x1 - cx;
  const fy = y1 - cy;
  const a = dx * dx + dy * dy;
  if (a < 0.0001) return fx * fx + fy * fy <= r * r;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  let det = b * b - 4 * a * c;
  if (det < 0) return false;
  det = Math.sqrt(det);
  const t1 = (-b - det) / (2 * a);
  const t2 = (-b + det) / (2 * a);
  return (t1 >= 0 && t1 <= 1) || (t2 >= 0 && t2 <= 1) || (t1 < 0 && t2 > 1);
}

export function FruitSlice() {
  const active = useGameActive();
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const W = useClassicWidth(canvasRef, 360, H);
  useCanvasFit(canvasRef, W, H, { hudRef, minWidth: 260, dpr: "auto" });
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [, setCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const scoreGame = useGameScore(GAME_SLUG);
  const submitted = useRef(false);

  const fruits = useRef<Fruit[]>([]);
  const halves = useRef<FruitHalf[]>([]);
  const particles = useRef<Particle[]>([]);
  const juiceRef = useRef(createGameJuice());
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const strokeHitsRef = useRef(0);
  const livesRef = useRef(3);
  const frame = useRef(0);
  const spawnAcc = useRef(0);
  const overRef = useRef(false);
  const timeLeftRef = useRef(DURATION);
  const nextId = useRef(0);
  const frozenUntil = useRef(0);
  const trail = useRef<{ x: number; y: number }[]>([]);
  const slicing = useRef(false);

  const previousWidth = useRef(W);
  useEffect(() => {
    const factor = W / previousWidth.current;
    scaleFruitPositions(fruits.current, halves.current, factor);
    previousWidth.current = W;
  }, [W]);

  const reset = useCallback(() => {
    fruits.current = [];
    halves.current = [];
    particles.current = [];
    trail.current = [];
    slicing.current = false;
    scoreRef.current = 0;
    comboRef.current = 0;
    strokeHitsRef.current = 0;
    livesRef.current = 3;
    frame.current = 0;
    spawnAcc.current = 0;
    overRef.current = false;
    nextId.current = 0;
    frozenUntil.current = 0;
    setScore(0);
    setCombo(0);
    setLives(3);
    timeLeftRef.current = DURATION;
    setDone(false);
    submitted.current = false;
    scoreGame.resetMilestones();
  }, [scoreGame]);

  useGameBoot(reset);

  useEffect(() => {
    if (done && !submitted.current) {
      submitted.current = true;
      void scoreGame.submitFinal(score);
    }
  }, [done, score, scoreGame]);

  const cutAtSegment = useEffectEvent(
    (x1: number, y1: number, x2: number, y2: number) => {
      if (!running || overRef.current || done) return;
      const fx = juiceRef.current;
      for (const f of fruits.current) {
        if (f.sliced) continue;
        if (!lineIntersectsCircle(x1, y1, x2, y2, f.x, f.y, f.r + 8)) continue;
        markFruitSliced(f);
        if (f.bomb) {
          comboRef.current = 0;
          setCombo(0);
          sounds.explode();
          fx.haptic("fail");
          livesRef.current = Math.max(0, livesRef.current - 1);
          setLives(livesRef.current);
          fx.shakeScreen(12);
          fx.flashScreen(0.35);
          spawnBurst(particles.current, f.x, f.y, 20, ["#ef4444", "#f97316", "#1f2937"]);
          if (livesRef.current <= 0) {
            overRef.current = true;
            setDone(true);
            sounds.gameOver();
          }
          continue;
        }

        // Meyveyi iki dönen parçaya ayır
        for (const side of [-1, 1] as const) {
          halves.current.push({
            emoji: f.emoji,
            x: f.x + side * 6,
            y: f.y,
            vx: f.vx * 0.6 + side * (2.6 + Math.random() * 1.4),
            vy: Math.min(-2, f.vy * 0.45) - 1.5,
            rot: 0,
            vrot: side * (0.09 + Math.random() * 0.05),
            r: f.r,
            side,
            life: 44,
          });
        }

        if (f.frost) {
          frozenUntil.current = frame.current + 190;
          sounds.combo(3);
          fx.popScore(f.x, f.y - 34, "Buz zamanı ❄️", "#bae6fd");
        }
        comboRef.current += 1;
        strokeHitsRef.current += 1;
        const multiBonus = strokeHitsRef.current >= 2 ? 12 : 0;
        const bonus = Math.min(comboRef.current, 10) * 2 + multiBonus;
        const pts = f.pts + bonus;
        scoreRef.current += pts;
        setScore(scoreRef.current);
        void scoreGame.checkMilestone(scoreRef.current);
        setCombo(comboRef.current);
        fx.haptic("tick");
        if (strokeHitsRef.current >= 2) {
          sounds.combo(Math.min(8, strokeHitsRef.current + 2));
          fx.popScore(f.x, f.y - 34, `ÇİFT KESİK! +${pts}`, "#fde047");
        } else {
          sounds.coin();
          if (comboRef.current % 5 === 0) sounds.combo(comboRef.current);
          fx.popScore(f.x, f.y - 14, `+${pts}`);
        }
        fx.burst(f.x, f.y, f.juiceColor, 14);
        spawnBurst(particles.current, f.x, f.y, 10, [f.juiceColor, "#fde047", "#fff"]);
      }
    },
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!running || !canvas || done) return;

    const getPos = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / Math.max(1, rect.width)) * W,
        y: ((clientY - rect.top) / Math.max(1, rect.height)) * H,
      };
    };

    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      slicing.current = true;
      strokeHitsRef.current = 0;
      const pos = getPos(e.clientX, e.clientY);
      trail.current = [pos];
      // Doğrudan dokunarak kesmeye de izin ver (6 yaş dostu).
      cutAtSegment(pos.x, pos.y, pos.x, pos.y);
    };
    const onMove = (e: PointerEvent) => {
      if (!slicing.current) return;
      e.preventDefault();
      const pos = getPos(e.clientX, e.clientY);
      const prev = trail.current[trail.current.length - 1] ?? pos;
      trail.current.push(pos);
      if (trail.current.length > 18) trail.current.shift();
      cutAtSegment(prev.x, prev.y, pos.x, pos.y);
    };
    const onEnd = () => {
      slicing.current = false;
      strokeHitsRef.current = 0;
      trail.current = [];
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onEnd);
    canvas.addEventListener("pointercancel", onEnd);
    canvas.addEventListener("pointerleave", onEnd);
    return () => {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onEnd);
      canvas.removeEventListener("pointercancel", onEnd);
      canvas.removeEventListener("pointerleave", onEnd);
    };
  }, [W, running, done]);

  useGameLoop(running && !done, (dt) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx || overRef.current) return;
    const fx = juiceRef.current;

    frame.current += dt;
    timeLeftRef.current = Math.max(0, timeLeftRef.current - (dt * FRAME_MS) / 1000);
    if (timeLeftRef.current === 0) {
      overRef.current = true;
      setDone(true);
      fx.haptic("win");
      sounds.win();
      return;
    }

    const pace = fruitTimeScale(frame.current, frozenUntil.current);
    const spawnEvery = Math.max(
      8,
      (19 - Math.min(8, Math.floor(scoreRef.current / 100))) / pace,
    );
    spawnAcc.current += dt;
    if (spawnAcc.current >= spawnEvery && fruits.current.length < MAX_FRUITS) {
      spawnAcc.current -= spawnEvery;
      const frost = frostFruit(nextId.current);
      const isBomb = !frost && Math.random() < 0.08;
      const fruit = isBomb
        ? { emoji: "💣", pts: 0, r: 26, juiceColor: "#ef4444" }
        : frost
          ? { emoji: "🫐", pts: 20, r: 27, juiceColor: "#7dd3fc" }
          : pickRandom(FRUITS);
      const id = nextId.current++;
      fruits.current.push({
        id,
        emoji: fruit.emoji,
        juiceColor: fruit.juiceColor,
        x: randInt(50, Math.max(52, W - 50)),
        y: H + 30,
        vx: (Math.random() - 0.5) * 4,
        vy: -(8.5 + Math.random() * 6.5),
        r: fruit.r,
        pts: fruit.pts,
        sliced: false,
        bomb: isBomb,
        frost,
      });
    }

    fruits.current = stepFruits(fruits.current, pace, dt, W, H);
    halves.current = stepHalves(halves.current, dt, H);

    updateParticles(particles.current, dt);

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, pace < 1 ? "#295982" : "#832561");
    bg.addColorStop(0.4, "#b83b5e");
    bg.addColorStop(1, "#f08a5d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Kılıç izi
    if (trail.current.length >= 2) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 1; i < trail.current.length; i++) {
        const ratio = i / trail.current.length;
        ctx.strokeStyle = `rgba(255, 255, 255, ${ratio * 0.85})`;
        ctx.lineWidth = 2 + ratio * 7;
        ctx.beginPath();
        ctx.moveTo(trail.current[i - 1].x, trail.current[i - 1].y);
        ctx.lineTo(trail.current[i].x, trail.current[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Bütün meyveler
    fruits.current.forEach((f) => {
      ctx.save();
      if (f.frost) {
        ctx.strokeStyle = "#b8f6ff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r + 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.font = `${f.r * 2}px serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(f.emoji, f.x, f.y);
      ctx.restore();
    });

    // Kesilen yarım meyveler
    halves.current.forEach((h) => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, h.life / 20);
      ctx.translate(h.x, h.y);
      ctx.rotate(h.rot);
      ctx.beginPath();
      if (h.side < 0) ctx.rect(-h.r * 1.4, -h.r * 1.4, h.r * 1.4, h.r * 2.8);
      else ctx.rect(0, -h.r * 1.4, h.r * 1.4, h.r * 2.8);
      ctx.clip();
      ctx.font = `${h.r * 2}px serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(h.emoji, 0, 0);
      ctx.restore();
    });

    drawParticles(ctx, particles.current);
    fx.update(dt);
    fx.draw(ctx, W, H);

    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.fillRect(0, 0, W, 50);
    ctx.fillStyle = "#fff";
    ctx.font = canvasFont("bold 16px var(--font-nunito), sans-serif");
    ctx.textAlign = "left";
    ctx.fillText(`🍉 ${scoreRef.current}`, 12, 33);
    ctx.textAlign = "right";
    ctx.fillText(`⏱ ${Math.ceil(timeLeftRef.current)}s`, W - 12, 33);
    if (comboRef.current >= 3) {
      ctx.fillStyle = "#fde047";
      ctx.textAlign = "center";
      ctx.fillText(`🔥 x${comboRef.current}`, W / 2, 33);
    }
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    ctx.font = "20px serif";
    ctx.fillText("❤️".repeat(Math.max(0, livesRef.current)), 12, 72);
  });

  return (
    <div className="game-panel canvas-game">
      <div ref={hudRef} className="gf-classic-hud">
        <ScoreHud
          score={score}
          selfHigh={scoreGame.selfHigh}
          rivalHigh={scoreGame.rivalHigh}
          rivalName={scoreGame.rivalName}
          playerName={scoreGame.playerName}
        />
        <p className="round-label">Parmağını kaydırarak meyveleri kes! 💣 bombalardan kaçın</p>
        {!active && <p className="game-waiting">ℹ️ Başla{"'"}ya basınca oyun başlar</p>}
      </div>
      <ClassicField width={W} height={H}>
        <canvas ref={canvasRef} width={W} height={H} className="game-canvas touch-canvas" />
      </ClassicField>
      {done && (
        <div className="game-over">
          <p>{lives <= 0 ? "💥 Oyun bitti! " : "🎉 Süre doldu! "}Puan: {score}</p>
          <button type="button" className="btn-primary" onClick={reset}>
            Tekrar oyna
          </button>
        </div>
      )}
    </div>
  );
}
