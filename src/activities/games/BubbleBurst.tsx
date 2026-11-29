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
import { speak } from "@/lib/speech";
import { randInt } from "@/lib/utils";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";
import { canvasFont } from "@/lib/canvasFont";

const GAME_SLUG = "baloncuk-patlat";

type Bubble = {
  x: number;
  y: number;
  r: number;
  vy: number;
  color: string;
  hue: number;
  pearl: boolean;
};

const COLORS = ["#f472b6", "#60a5fa", "#4ade80", "#fbbf24", "#a78bfa", "#fb7185"];
const H = 480;
const ROUND = 45;

export function BubbleBurst() {
  const active = useGameActive();
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const W = useClassicWidth(canvasRef, 320, H);
  useCanvasFit(canvasRef, W, H, { hudRef, minWidth: 240, dpr: "auto" });
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [, setCombo] = useState(0);
  const scoreGame = useGameScore(GAME_SLUG);
  const submitted = useRef(false);

  const bubbles = useRef<Bubble[]>([]);
  const particles = useRef<Particle[]>([]);
  const juiceRef = useRef(createGameJuice());
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const frame = useRef(0);
  const spawnAcc = useRef(0);
  const spawnCount = useRef(0);
  const draggingRef = useRef(false);
  const timeLeftRef = useRef(ROUND);

  const previousWidth = useRef(W);
  useEffect(() => {
    const factor = W / previousWidth.current;
    for (const item of bubbles.current) item.x *= factor;
    previousWidth.current = W;
  }, [W]);

  const reset = useCallback(() => {
    bubbles.current = [];
    particles.current = [];
    scoreRef.current = 0;
    comboRef.current = 0;
    frame.current = 0;
    spawnAcc.current = 0;
    spawnCount.current = 0;
    draggingRef.current = false;
    setScore(0);
    setCombo(0);
    timeLeftRef.current = ROUND;
    setDone(false);
    submitted.current = false;
    scoreGame.resetMilestones();
  }, [scoreGame]);

  useGameBoot(reset);

  useEffect(() => {
    if (done && !submitted.current) {
      submitted.current = true;
      void scoreGame.submitFinal(score);
      speak(`Süre doldu! ${score} puan.`);
    }
  }, [done, score, scoreGame]);

  const popAt = useEffectEvent((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !running || done) return;
    const fx = juiceRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * W;
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * H;
    for (let i = bubbles.current.length - 1; i >= 0; i--) {
      const b = bubbles.current[i];
      if (Math.hypot(x - b.x, y - b.y) < b.r + 12) {
        spawnBurst(particles.current, b.x, b.y, 12, [b.color, "#fff"]);
        bubbles.current.splice(i, 1);
        let count = 1;
        if (b.pearl) {
          bubbles.current = bubbles.current.filter((next) => {
            if (Math.hypot(b.x - next.x, b.y - next.y) > 104 + next.r) return true;
            spawnBurst(particles.current, next.x, next.y, 8, [next.color, "#fff"]);
            count++;
            return false;
          });
          sounds.combo(count + 1);
        }
        comboRef.current += count;
        const bonus = Math.min(comboRef.current, 15) * 3;
        const pts = 10 * count + bonus;
        fx.burst(b.x, b.y, b.color, 16);
        fx.popScore(b.x, b.y - 12, count > 1 ? `İNCİ! +${pts}` : `+${pts}`);
        fx.haptic(b.pearl ? "hit" : "tick");
        if (comboRef.current >= 4) fx.shakeScreen(2.5);
        scoreRef.current += pts;
        setScore(scoreRef.current);
        void scoreGame.checkMilestone(scoreRef.current);
        setCombo(comboRef.current);
        sounds.pop();
        if (comboRef.current % 5 === 0) sounds.combo(comboRef.current);
        return;
      }
    }
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!running || !canvas || done) return;

    const onDown = (e: PointerEvent) => {
      draggingRef.current = true;
      popAt(e.clientX, e.clientY);
    };
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      popAt(e.clientX, e.clientY);
    };
    const onEnd = () => {
      draggingRef.current = false;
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
  }, [running, done]);

  useGameLoop(running && !done, (dt) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const fx = juiceRef.current;

    frame.current += dt;
    timeLeftRef.current = Math.max(0, timeLeftRef.current - (dt * FRAME_MS) / 1000);
    if (timeLeftRef.current === 0) {
      setDone(true);
      fx.haptic("win");
      sounds.win();
      return;
    }

    spawnAcc.current += dt;
    if (spawnAcc.current >= 26) {
      spawnAcc.current -= 26;
      spawnCount.current += 1;
      bubbles.current.push({
        x: randInt(32, Math.max(34, W - 32)),
        y: H + 24,
        r: randInt(20, 34),
        vy: -(0.7 + Math.random() * 0.8 + Math.min(0.9, scoreRef.current * 0.0008)),
        color: COLORS[randInt(0, COLORS.length - 1)],
        hue: randInt(0, 360),
        pearl: spawnCount.current % 6 === 0,
      });
    }

    bubbles.current = bubbles.current.filter((b) => {
      b.y += b.vy * dt;
      b.x += Math.sin(frame.current * 0.05 + b.hue) * 0.4 * dt;
      return b.y > -40;
    });

    updateParticles(particles.current, dt);

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0ea5e9");
    bg.addColorStop(0.5, "#38bdf8");
    bg.addColorStop(1, "#bae6fd");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    bubbles.current.forEach((b) => {
      const g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, 0, b.x, b.y, b.r);
      g.addColorStop(0, "rgba(255,255,255,0.92)");
      g.addColorStop(0.45, b.color);
      g.addColorStop(1, "rgba(0,0,0,0.15)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();
      if (b.pearl) {
        ctx.strokeStyle = "#ffef9f";
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#fff8d8";
        ctx.font = canvasFont("bold 22px var(--font-nunito), sans-serif");
        ctx.textAlign = "center";
        ctx.fillText("✦", b.x, b.y + 7);
      }
    });

    drawParticles(ctx, particles.current);
    fx.update(dt);
    fx.draw(ctx, W, H);

    ctx.fillStyle = "#0c4a6e";
    ctx.font = canvasFont("bold 15px var(--font-nunito), sans-serif");
    ctx.textAlign = "left";
    ctx.fillText(`🫧 ${scoreRef.current}`, 10, 24);
    ctx.fillText(`⏱ ${Math.ceil(timeLeftRef.current)}s`, 10, 44);
    if (comboRef.current >= 3) {
      ctx.fillStyle = "#be185d";
      ctx.textAlign = "right";
      ctx.fillText(`🔥 x${comboRef.current}`, W - 10, 24);
    }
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
        <p className="round-label">İncili baloncuğu bul. Dokununca çevresindekiler de patlar.</p>
        {!active && <p className="game-waiting">ℹ️ Başla&apos;ya basınca baloncuklar gelir</p>}
      </div>
      <ClassicField width={W} height={H}>
        <canvas ref={canvasRef} width={W} height={H} className="game-canvas touch-canvas" />
      </ClassicField>
      {done && (
        <div className="game-over">
          <p>🫧 Süre doldu! Puan: {score}</p>
          <button type="button" className="btn-primary" onClick={reset}>
            Tekrar oyna
          </button>
        </div>
      )}
    </div>
  );
}
