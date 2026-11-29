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
import { FRAME_MS, useGameLoop } from "@/hooks/useGameLoop";
import { sounds } from "@/lib/sounds";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";
import { canvasFont } from "@/lib/canvasFont";

const GAME_SLUG = "yagmur-damlasi";

type Drop = {
  x: number;
  y: number;
  vy: number;
  kind: "rain" | "hail" | "rainbow";
  r: number;
};

const H = 480;
const DURATION = 55;

export function RainCatcher() {
  const active = useGameActive();
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const W = useClassicWidth(canvasRef, 320, H);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [, setCombo] = useState(0);
  const scoreGame = useGameScore(GAME_SLUG);
  const submitted = useRef(false);

  const umbrellaX = useRef(0.5);
  const drops = useRef<Drop[]>([]);
  const particles = useRef<Particle[]>([]);
  const juiceRef = useRef(createGameJuice());
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const frame = useRef(0);
  const spawnAcc = useRef(0);
  const spawnCount = useRef(0);
  const overRef = useRef(false);
  const timeLeftRef = useRef(DURATION);
  const steeringRef = useRef<ReturnType<typeof classicSteering> | null>(null);

  const reset = useCallback(() => {
    umbrellaX.current = 0.5;
    drops.current = [];
    particles.current = [];
    scoreRef.current = 0;
    comboRef.current = 0;
    frame.current = 0;
    spawnAcc.current = 0;
    spawnCount.current = 0;
    overRef.current = false;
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
      if (!running || overRef.current || done) return;
      const rect = canvas.getBoundingClientRect();
      umbrellaX.current = Math.max(0.06, Math.min(0.94, (e.clientX - rect.left) / Math.max(1, rect.width)));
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
      umbrellaX.current = steeringRef.current.move(umbrellaX.current, 0.06, dt);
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

    const speed = 0.0058 + Math.min(0.011, scoreRef.current * 0.000035);
    const elapsed = DURATION - timeLeftRef.current;
    const wind = elapsed < 9 ? 0 : Math.sin(((elapsed - 9) * Math.PI) / 12);

    spawnAcc.current += dt;
    if (spawnAcc.current >= 14) {
      spawnAcc.current -= 14;
      spawnCount.current += 1;
      const isRainbow = spawnCount.current % 16 === 0;
      const isHail = !isRainbow && Math.random() < 0.14;
      drops.current.push({
        x: Math.random() * 0.88 + 0.06,
        y: -0.02,
        vy: speed + (isHail ? 0.0045 : isRainbow ? 0.002 : Math.random() * 0.0038),
        kind: isRainbow ? "rainbow" : isHail ? "hail" : "rain",
        r: isHail ? 10 : isRainbow ? 11 : 7,
      });
    }

    // Gökyüzü
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, wind > 0.1 ? "#315775" : wind < -0.1 ? "#544862" : "#374151");
    bg.addColorStop(0.5, "#4b5563");
    bg.addColorStop(1, "#1f2937");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    if (Math.abs(wind) > 0.1) {
      ctx.strokeStyle = "#c1e4ef80";
      ctx.lineWidth = 2;
      for (let gust = 0; gust < 7; gust++) {
        const x = (gust * 73 + wind * frame.current + W * 100) % W;
        const y = 65 + ((gust * 51) % 270);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + wind * 20, y - 2);
        ctx.stroke();
      }
    }

    // Bulutlar
    ctx.fillStyle = "rgba(107,114,128,0.5)";
    ctx.beginPath();
    ctx.ellipse(W * 0.25, 30, 50, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(W * 0.7, 20, 60, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Damlalar
    drops.current = drops.current.filter((d) => {
      d.y += d.vy * dt;
      d.x = Math.max(
        0.04,
        Math.min(0.96, d.x + wind * (d.kind === "hail" ? 0.0006 : 0.0018) * dt),
      );
      const dx = d.x * W;
      const dy = d.y * H;

      if (d.y > 0.81 && d.y < 0.93 && Math.abs(d.x - umbrellaX.current) < 0.115) {
        if (d.kind === "rainbow") {
          comboRef.current += 2;
          const pts = 25 + Math.min(comboRef.current, 10);
          scoreRef.current += pts;
          setScore(scoreRef.current);
          void scoreGame.checkMilestone(scoreRef.current);
          setCombo(comboRef.current);
          sounds.star();
          fx.haptic("hit");
          fx.burst(dx, dy, "#fde047", 14);
          fx.popScore(dx, dy - 14, `🌈 +${pts}`, "#fde047");
        } else if (d.kind === "rain") {
          comboRef.current += 1;
          const pts = 5 + Math.min(comboRef.current, 10);
          scoreRef.current += pts;
          setScore(scoreRef.current);
          void scoreGame.checkMilestone(scoreRef.current);
          setCombo(comboRef.current);
          sounds.coin();
          fx.haptic("tick");
          spawnBurst(particles.current, dx, dy, 6, ["#60a5fa", "#93c5fd", "#fff"]);
          fx.popScore(dx, dy - 10, `+${pts}`, "#60a5fa");
          if (comboRef.current % 5 === 0) sounds.combo(comboRef.current);
        } else {
          comboRef.current = 0;
          setCombo(0);
          scoreRef.current = Math.max(0, scoreRef.current - 15);
          setScore(scoreRef.current);
          sounds.wrong();
          fx.haptic("fail");
          fx.shakeScreen(5);
          spawnBurst(particles.current, dx, dy, 8, ["#9ca3af", "#6b7280"]);
        }
        return false;
      }

      if (d.kind === "rainbow") {
        ctx.font = "22px serif";
        ctx.textAlign = "center";
        ctx.fillText("🌈", dx, dy + 6);
      } else if (d.kind === "rain") {
        ctx.fillStyle = "#60a5fa";
        ctx.beginPath();
        ctx.ellipse(dx, dy, 3.2, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(191,219,254,0.65)";
        ctx.beginPath();
        ctx.ellipse(dx, dy, 1.8, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = "#9ca3af";
        ctx.beginPath();
        ctx.arc(dx, dy, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "14px serif";
        ctx.textAlign = "center";
        ctx.fillText("❄️", dx, dy + 5);
      }

      return d.y < 1.05;
    });

    // Şemsiye (E2E fillText("☂️", x, y) konum ölçümü korunur)
    const ux = umbrellaX.current * W;
    const uy = H - 55;
    ctx.font = "52px serif";
    ctx.textAlign = "center";
    ctx.fillText("☂️", ux, uy + 30);

    updateParticles(particles.current, dt);
    drawParticles(ctx, particles.current);
    fx.update(dt);
    fx.draw(ctx, W, H);

    ctx.fillStyle = "#fff";
    ctx.font = canvasFont("bold 16px var(--font-nunito), sans-serif");
    ctx.textAlign = "left";
    ctx.fillText(`☂️ ${scoreRef.current}`, 12, 30);
    ctx.fillText(`⏱ ${Math.ceil(timeLeftRef.current)}s`, 12, 52);
    if (comboRef.current >= 3) {
      ctx.fillStyle = "#60a5fa";
      ctx.textAlign = "right";
      ctx.fillText(`🔥 x${comboRef.current}`, W - 12, 30);
    }
  });

  return (
    <div className="game-panel canvas-game gf-toast-low">
      <div className="gf-classic-hud">
        <ScoreHud
          score={score}
          selfHigh={scoreGame.selfHigh}
          rivalHigh={scoreGame.rivalHigh}
          rivalName={scoreGame.rivalName}
          playerName={scoreGame.playerName}
        />
        <p className="round-label">Rüzgâr yağmuru yana taşır. Şemsiyeyi damlanın düşeceği yere kaydır.</p>
        {!active && <p className="game-waiting">ℹ️ Başla{"'"}ya basınca oyun başlar</p>}
      </div>
      <ClassicField width={W} height={H}>
        <canvas ref={canvasRef} width={W} height={H} className="game-canvas touch-canvas" />
      </ClassicField>
      <GameTouchBar gameId="klasik-yon" />
      {done && (
        <div className="game-over">
          <p>☂️ Süre doldu! Puan: {score}</p>
          <button type="button" className="btn-primary" onClick={reset}>
            Tekrar oyna
          </button>
        </div>
      )}
    </div>
  );
}
