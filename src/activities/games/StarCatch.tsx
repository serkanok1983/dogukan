"use client";

import { GameTouchBar } from "@/components/GameTouchBar";
import { classicSteering } from "./classics/classicSteering";
import { useClassicWidth } from "./classics/useClassicField";
import { ClassicField } from "./classics/ClassicField";

import { useCallback, useEffect, useRef, useState } from "react";
import { drawParticles, spawnBurst, updateParticles, type Particle } from "@/lib/particles";
import { createGameJuice } from "@/lib/gameJuice";
import { useGameActive, useGameBoot } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { sounds } from "@/lib/sounds";
import { pickRandom } from "@/lib/utils";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";

const GAME_SLUG = "top-yakala";

type Item = { x: number; y: number; emoji: string; vy: number; pts: number; bad?: boolean };

const ITEMS = [
  { emoji: "⭐", pts: 15 },
  { emoji: "🌟", pts: 20 },
  { emoji: "✨", pts: 25 },
  { emoji: "🍎", pts: 10 },
  { emoji: "🍌", pts: 10 },
  { emoji: "🍇", pts: 12 },
  { emoji: "🎁", pts: 30 },
  { emoji: "💎", pts: 50 },
];
const BAD = ["💣", "🌧️"];

const H = 440;
const DURATION = 60;

export function StarCatch() {
  const active = useGameActive();
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const W = useClassicWidth(canvasRef, 320, H);
  const [score, setScore] = useState(0);
  const [, setTimeLeft] = useState(DURATION);
  const [done, setDone] = useState(false);
  const [combo, setCombo] = useState(0);
  const scoreGame = useGameScore(GAME_SLUG);
  const submitted = useRef(false);

  const basket = useRef(0.5);
  const items = useRef<Item[]>([]);
  const particles = useRef<Particle[]>([]);
  const juiceRef = useRef(createGameJuice());
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const frame = useRef(0);
  const overRef = useRef(false);
  const magnetUntil = useRef(0);
  const timeLeftRef = useRef(DURATION);

  const reset = useCallback(() => {
    basket.current = 0.5;
    items.current = [];
    particles.current = [];
    scoreRef.current = 0;
    comboRef.current = 0;
    frame.current = 0;
    overRef.current = false;
    magnetUntil.current = 0;
    setScore(0);
    setCombo(0);
    timeLeftRef.current = DURATION;
    setTimeLeft(DURATION);
    setDone(false);
    submitted.current = false;
    scoreGame.resetMilestones();
  }, [scoreGame]);

  useGameBoot(reset);

  useEffect(() => {
    if (done && !submitted.current) {
      submitted.current = true;
      scoreGame.submitFinal(score);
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

    const steering = classicSteering();
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.clientX;
      basket.current = Math.max(0.08, Math.min(0.92, (clientX - rect.left) / rect.width));
    };
    canvas.addEventListener("pointerdown", onMove);
    canvas.addEventListener("pointermove", onMove);

    let raf = 0;
    const loop = () => {
      if (!running || overRef.current || done) return;
      basket.current = steering.move(basket.current, 0.08);
      frame.current++;
      const speed = 0.006 + Math.min(0.008, scoreRef.current * 0.00002);

      if (frame.current % 38 === 0) {
        if (frame.current % (38 * 8) === 0) {
          items.current.push({ x: 0.18 + Math.random() * 0.64, y: 0, emoji: "🧲", vy: speed, pts: 15 });
        } else if (Math.random() < 0.12) {
          items.current.push({
            x: Math.random() * 0.85 + 0.05,
            y: 0,
            emoji: pickRandom(BAD),
            vy: speed + 0.002,
            pts: 0,
            bad: true,
          });
        } else {
          const it = pickRandom(ITEMS);
          items.current.push({
            x: Math.random() * 0.85 + 0.05,
            y: 0,
            emoji: it.emoji,
            vy: speed + Math.random() * 0.004,
            pts: it.pts,
          });
        }
      }

      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#1e3a8a");
      grad.addColorStop(1, "#7c3aed");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      const bx = basket.current * W;
      const magnetic = frame.current < magnetUntil.current;
      if (magnetic) {
        ctx.beginPath();
        ctx.arc(bx, H - 34, W * 0.29, Math.PI, 2 * Math.PI);
        ctx.strokeStyle = "#98fff2";
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.font = "36px serif";
      ctx.textAlign = "center";
      ctx.fillText("🧺", bx, H - 28);

      items.current = items.current.filter((s) => {
        if (magnetic && !s.bad && s.y > 0.58 && Math.abs(s.x - basket.current) < 0.32)
          s.x += (basket.current - s.x) * 0.11;
        s.y += s.vy;
        const sx = s.x * W;
        const sy = s.y * H;
        ctx.font = s.bad ? "26px serif" : "28px serif";
        ctx.fillText(s.emoji, sx, sy);

        if (s.y > 0.86 && Math.abs(s.x - basket.current) < 0.12) {
          if (s.bad) {
            comboRef.current = 0;
            setCombo(0);
            scoreRef.current = Math.max(0, scoreRef.current - 20);
            setScore(scoreRef.current);
            scoreGame.checkMilestone(scoreRef.current);
            sounds.wrong();
            spawnBurst(particles.current, sx, sy, 10, ["#ef4444", "#000"]);
          } else {
            if (s.emoji === "🧲") {
              magnetUntil.current = frame.current + 250;
              sounds.levelUp();
            }
            comboRef.current += 1;
            const bonus = Math.min(comboRef.current, 10) * 2;
            const gained = s.pts + bonus;
            scoreRef.current += gained;
            setScore(scoreRef.current);
            if (scoreRef.current % 80 < gained) void scoreGame.checkMilestone(scoreRef.current);
            setCombo(comboRef.current);
            sounds.coin();
            if (comboRef.current % 5 === 0) sounds.combo(comboRef.current);
            spawnBurst(particles.current, sx, sy, 10, ["#fde047", "#fbbf24", "#fff"]);
            juiceRef.current.burst(sx, sy, "#fde047", 12);
            juiceRef.current.popScore(sx, sy, `+${gained}`);
          }
          return false;
        }
        return s.y < 1.05;
      });

      updateParticles(particles.current);
      drawParticles(ctx, particles.current);
      const fx = juiceRef.current;
      fx.update();
      fx.draw(ctx, W, H);

      ctx.fillStyle = "#fff";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`⭐ ${scoreRef.current}`, 8, 22);
      ctx.fillText(`⏱ ${timeLeftRef.current}s`, 8, 42);
      if (comboRef.current >= 3) {
        ctx.fillStyle = "#fde047";
        ctx.fillText(`🔥 x${comboRef.current}`, W - 70, 22);
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      steering.dispose();
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onMove);
      canvas.removeEventListener("pointermove", onMove);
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
        <p className="round-label">Mıknatısı yakala. Yıldızları sepetine çekerken bombalardan kaç.</p>
        {!active && <p className="game-waiting">ℹ️ Başla&apos;ya basınca oyun başlar</p>}
      </div>
      <ClassicField width={W} height={H}>
        <canvas ref={canvasRef} width={W} height={H} className="game-canvas touch-canvas" />
      </ClassicField>
      <GameTouchBar gameId="klasik-yon" />
      {done ? (
        <div className="game-over">
          <p>🎉 Süre doldu! Puan: {score}</p>
          {combo > 0 && <p className="hint-text">En uzun seri: {combo}</p>}
          <button type="button" className="btn-primary" onClick={reset}>
            Tekrar oyna
          </button>
        </div>
      ) : null}
    </div>
  );
}
