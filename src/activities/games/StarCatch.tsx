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
import { FRAME_MS, lerpFactor, useGameLoop } from "@/hooks/useGameLoop";
import { sounds } from "@/lib/sounds";
import { pickRandom } from "@/lib/utils";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";
import { canvasFont } from "@/lib/canvasFont";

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
  const spawnAcc = useRef(0);
  const spawnCount = useRef(0);
  const overRef = useRef(false);
  const magnetUntil = useRef(0);
  const timeLeftRef = useRef(DURATION);
  const steeringRef = useRef<ReturnType<typeof classicSteering> | null>(null);

  const reset = useCallback(() => {
    basket.current = 0.5;
    items.current = [];
    particles.current = [];
    scoreRef.current = 0;
    comboRef.current = 0;
    frame.current = 0;
    spawnAcc.current = 0;
    spawnCount.current = 0;
    overRef.current = false;
    magnetUntil.current = 0;
    setScore(0);
    setCombo(0);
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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!running || !canvas || done) return;

    const steering = classicSteering();
    steeringRef.current = steering;
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      basket.current = Math.max(0.08, Math.min(0.92, (e.clientX - rect.left) / Math.max(1, rect.width)));
    };
    canvas.addEventListener("pointerdown", onMove);
    canvas.addEventListener("pointermove", onMove);

    return () => {
      steering.dispose();
      steeringRef.current = null;
      canvas.removeEventListener("pointerdown", onMove);
      canvas.removeEventListener("pointermove", onMove);
    };
  }, [running, done]);

  useGameLoop(running && !done, (dt) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx || overRef.current) return;
    const fx = juiceRef.current;

    if (steeringRef.current) {
      basket.current = steeringRef.current.move(basket.current, 0.08, dt);
    }
    frame.current += dt;
    timeLeftRef.current = Math.max(0, timeLeftRef.current - (dt * FRAME_MS) / 1000);
    if (timeLeftRef.current === 0) {
      overRef.current = true;
      setDone(true);
      fx.haptic("win");
      sounds.win();
      return;
    }

    const speed = 0.0058 + Math.min(0.0075, scoreRef.current * 0.000018);
    spawnAcc.current += dt;
    if (spawnAcc.current >= 36) {
      spawnAcc.current -= 36;
      spawnCount.current += 1;
      if (spawnCount.current % 8 === 0) {
        items.current.push({ x: 0.18 + Math.random() * 0.64, y: 0, emoji: "🧲", vy: speed, pts: 15 });
      } else if (Math.random() < 0.12) {
        items.current.push({
          x: Math.random() * 0.85 + 0.05,
          y: 0,
          emoji: pickRandom(BAD),
          vy: speed + 0.0018,
          pts: 0,
          bad: true,
        });
      } else {
        const it = pickRandom(ITEMS);
        items.current.push({
          x: Math.random() * 0.85 + 0.05,
          y: 0,
          emoji: it.emoji,
          vy: speed + Math.random() * 0.0035,
          pts: it.pts,
        });
      }
    }

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#1e3a8a");
    grad.addColorStop(1, "#7c3aed");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Gece gökyüzü parıltıları
    for (let i = 0; i < 24; i++) {
      const sx = (i * 113 + 29) % W;
      const sy = (i * 71 + 18) % (H - 80);
      ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.25 * Math.sin(frame.current * 0.06 + i)})`;
      ctx.fillRect(sx, sy, 2, 2);
    }

    const bx = basket.current * W;
    const magnetic = frame.current < magnetUntil.current;
    if (magnetic) {
      ctx.beginPath();
      ctx.arc(bx, H - 34, W * 0.29, Math.PI, 2 * Math.PI);
      ctx.strokeStyle = "#98fff2";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    // E2E fillText("🧺", x, y) konum ölçümü korunur.
    ctx.font = "36px serif";
    ctx.textAlign = "center";
    ctx.fillText("🧺", bx, H - 28);

    items.current = items.current.filter((s) => {
      if (magnetic && !s.bad && s.y > 0.56 && Math.abs(s.x - basket.current) < 0.34) {
        s.x += (basket.current - s.x) * lerpFactor(0.12, dt);
      }
      s.y += s.vy * dt;
      const sx = s.x * W;
      const sy = s.y * H;
      ctx.font = s.bad ? "26px serif" : "28px serif";
      ctx.fillText(s.emoji, sx, sy);

      if (s.y > 0.84 && Math.abs(s.x - basket.current) < 0.135) {
        if (s.bad) {
          comboRef.current = 0;
          setCombo(0);
          scoreRef.current = Math.max(0, scoreRef.current - 20);
          setScore(scoreRef.current);
          sounds.wrong();
          fx.haptic("fail");
          fx.shakeScreen(6);
          spawnBurst(particles.current, sx, sy, 10, ["#ef4444", "#1f2937"]);
        } else {
          if (s.emoji === "🧲") {
            magnetUntil.current = frame.current + 260;
            sounds.levelUp();
            fx.popScore(sx, sy - 26, "🧲 Mıknatıs!", "#98fff2");
          }
          comboRef.current += 1;
          const bonus = Math.min(comboRef.current, 10) * 2;
          const gained = s.pts + bonus;
          scoreRef.current += gained;
          setScore(scoreRef.current);
          if (scoreRef.current % 80 < gained) void scoreGame.checkMilestone(scoreRef.current);
          setCombo(comboRef.current);
          sounds.coin();
          fx.haptic("tick");
          if (comboRef.current % 5 === 0) sounds.combo(comboRef.current);
          spawnBurst(particles.current, sx, sy, 10, ["#fde047", "#fbbf24", "#fff"]);
          fx.burst(sx, sy, "#fde047", 12);
          fx.popScore(sx, sy, `+${gained}`);
        }
        return false;
      }
      return s.y < 1.05;
    });

    updateParticles(particles.current, dt);
    drawParticles(ctx, particles.current);
    fx.update(dt);
    fx.draw(ctx, W, H);

    ctx.fillStyle = "#fff";
    ctx.font = canvasFont("bold 14px var(--font-nunito), sans-serif");
    ctx.textAlign = "left";
    ctx.fillText(`⭐ ${scoreRef.current}`, 8, 22);
    ctx.fillText(`⏱ ${Math.ceil(timeLeftRef.current)}s`, 8, 42);
    if (comboRef.current >= 3) {
      ctx.fillStyle = "#fde047";
      ctx.textAlign = "right";
      ctx.fillText(`🔥 x${comboRef.current}`, W - 10, 22);
    }
  });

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
