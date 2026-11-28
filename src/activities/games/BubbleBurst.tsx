"use client";

import { useClassicWidth } from "./classics/useClassicField";
import { ClassicField } from "./classics/ClassicField";

import { useCallback, useEffect, useRef, useState } from "react";
import { drawParticles, spawnBurst, updateParticles, type Particle } from "@/lib/particles";
import { createGameJuice } from "@/lib/gameJuice";
import { useGameActive, useGameBoot } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { sounds } from "@/lib/sounds";
import { speak } from "@/lib/speech";
import { randInt } from "@/lib/utils";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";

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
  const W = useClassicWidth(canvasRef, 320, H);
  const [score, setScore] = useState(0);
  const [, setTimeLeft] = useState(ROUND);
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
    setScore(0);
    setCombo(0);
    timeLeftRef.current = ROUND;
    setTimeLeft(ROUND);
    setDone(false);
    submitted.current = false;
    scoreGame.resetMilestones();
  }, [scoreGame]);

  useGameBoot(reset);

  useEffect(() => {
    if (done && !submitted.current) {
      submitted.current = true;
      scoreGame.submitFinal(score);
      speak(`Süre doldu! ${score} puan.`);
    }
  }, [done, score, scoreGame]);

  useEffect(() => {
    if (!running || done) return;
    const t = setInterval(() => {
      setTimeLeft((tm) => {
        const next = tm <= 1 ? 0 : tm - 1;
        timeLeftRef.current = next;
        if (tm <= 1) {
          setDone(true);
          sounds.win();
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, done]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!running || !canvas || done) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const popAt = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * W;
      const y = ((clientY - rect.top) / rect.height) * H;
      for (let i = bubbles.current.length - 1; i >= 0; i--) {
        const b = bubbles.current[i];
        if (Math.hypot(x - b.x, y - b.y) < b.r + 8) {
          spawnBurst(particles.current, b.x, b.y, 12, [b.color, "#fff"]);
          bubbles.current.splice(i, 1);
          let count = 1;
          if (b.pearl) {
            bubbles.current = bubbles.current.filter((next) => {
              if (Math.hypot(b.x - next.x, b.y - next.y) > 98 + next.r) return true;
              spawnBurst(particles.current, next.x, next.y, 8, [next.color, "#fff"]);
              count++;
              return false;
            });
            sounds.combo(count + 1);
          }
          comboRef.current += count;
          const bonus = comboRef.current * 3;
          const pts = 10 * count + bonus;
          juiceRef.current.burst(b.x, b.y, b.color, 16);
          juiceRef.current.popScore(b.x, b.y - 12, `+${pts}`);
          if (comboRef.current >= 4) juiceRef.current.shakeScreen(3);
          scoreRef.current += pts;
          setScore(scoreRef.current);
          scoreGame.checkMilestone(scoreRef.current);
          setCombo(comboRef.current);
          sounds.pop();
          if (comboRef.current % 5 === 0) sounds.combo(comboRef.current);
          return;
        }
      }
    };

    const onPointer = (e: PointerEvent) => popAt(e.clientX, e.clientY);
    canvas.addEventListener("pointerdown", onPointer);

    let raf = 0;
    const loop = () => {
      if (!running || done) return;
      frame.current++;
      if (frame.current % 28 === 0) {
        bubbles.current.push({
          x: randInt(30, W - 30),
          y: H + 20,
          r: randInt(18, 32),
          vy: -(0.6 + Math.random() * 0.8 + scoreRef.current * 0.001),
          color: COLORS[randInt(0, COLORS.length - 1)],
          hue: randInt(0, 360),
          pearl: frame.current % (28 * 6) === 0,
        });
      }

      bubbles.current = bubbles.current.filter((b) => {
        b.y += b.vy;
        b.x += Math.sin(frame.current * 0.05 + b.hue) * 0.4;
        return b.y > -40;
      });

      updateParticles(particles.current);

      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#0ea5e9");
      bg.addColorStop(0.5, "#38bdf8");
      bg.addColorStop(1, "#bae6fd");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      bubbles.current.forEach((b) => {
        const g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, 0, b.x, b.y, b.r);
        g.addColorStop(0, "rgba(255,255,255,0.9)");
        g.addColorStop(0.45, b.color);
        g.addColorStop(1, "rgba(0,0,0,0.15)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.5)";
        ctx.lineWidth = 2;
        ctx.stroke();
        if (b.pearl) {
          ctx.strokeStyle = "#ffef9f";
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r + 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = "#fff8d8";
          ctx.font = "bold 22px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("✦", b.x, b.y + 7);
        }
      });

      drawParticles(ctx, particles.current);
      const fx = juiceRef.current;
      fx.update();
      fx.draw(ctx, W, H);

      ctx.fillStyle = "#0c4a6e";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`🫧 ${scoreRef.current}`, 10, 24);
      ctx.fillText(`⏱ ${timeLeftRef.current}s`, 10, 44);
      if (comboRef.current >= 3) {
        ctx.fillStyle = "#be185d";
        ctx.textAlign = "right";
        ctx.fillText(`🔥 x${comboRef.current}`, W - 10, 24);
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onPointer);
    };
  }, [W, running, done, reset, scoreGame]);

  return (
    <div className="game-panel canvas-game">
      <div className="gf-classic-hud">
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
