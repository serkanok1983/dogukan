"use client";

import { GameTouchBar } from "@/components/GameTouchBar";
import { useClassicWidth } from "./classics/useClassicField";
import { ClassicField } from "./classics/ClassicField";

import { useCallback, useEffect, useRef, useState } from "react";
import { matchGameKey } from "@/lib/gameKeys";
import { drawParticles, spawnBurst, updateParticles, type Particle } from "@/lib/particles";
import { createGameJuice } from "@/lib/gameJuice";
import { useGameActive, useGameBoot } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useCanvasFit } from "@/hooks/useCanvasFit";
import { decay, useGameLoop } from "@/hooks/useGameLoop";
import { sounds } from "@/lib/sounds";
import { randInt } from "@/lib/utils";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";
import { canvasFont } from "@/lib/canvasFont";
import "./touch-targets.css";

const GAME_SLUG = "ziplama-adasi";

type Plat = {
  x: number;
  y: number;
  w: number;
  kind: "normal" | "spring" | "moving" | "portal";
  movePhase?: number;
  anchorX?: number;
  exitX?: number;
  star?: boolean;
};

const H = 480;
const PW = 72;
const START_W = 100;
const GRAVITY = 0.42;
const JUMP = -12.5;
const SPRING_JUMP = -17;
const PLAYER_R = 16;

/** The two ends share a height, and always leave the child a normal bounce to steer. */
export function makeSkyPlatform(index: number, y: number, width = 320, previousX = width / 2 - PW / 2): Plat {
  const withinField = (x: number) => Math.max(16, Math.min(width - PW - 16, x));
  if (index % 8 === 3) {
    const direction = index % 16 === 3 ? -1 : 1;
    const x = withinField(previousX + 70 * direction);
    return { x, y, w: PW, kind: "portal", exitX: withinField(previousX - 70 * direction) };
  }
  const x = randInt(withinField(previousX - 95), withinField(previousX + 95));
  const roll = Math.random();
  return {
    x, y, w: PW,
    kind: roll > 0.88 ? "spring" : roll > 0.78 ? "moving" : "normal",
    anchorX: x,
    movePhase: Math.random() * Math.PI * 2,
    star: index > 1 && index % 4 === 0,
  };
}
export function skyLanding(p: Plat, x: number): number | null {
  if (x > p.x + 6 && x < p.x + p.w - 6)
    return p.exitX === undefined ? x : p.exitX + (x - p.x);
  if (p.exitX !== undefined && x > p.exitX + 6 && x < p.exitX + p.w - 6)
    return p.x + (x - p.exitX);
  return null;
}

function clearInput(leftHeld: React.MutableRefObject<boolean>, rightHeld: React.MutableRefObject<boolean>) {
  leftHeld.current = false;
  rightHeld.current = false;
}

export function PlatformJump() {
  const active = useGameActive();
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const W = useClassicWidth(canvasRef, 320, H);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const [, setCombo] = useState(0);
  const scoreGame = useGameScore(GAME_SLUG);
  const submitted = useRef(false);

  const px = useRef(W / 2);
  const py = useRef(0);
  const vy = useRef(0);
  const vx = useRef(0);
  const plats = useRef<Plat[]>([]);
  const particles = useRef<Particle[]>([]);
  const juiceRef = useRef(createGameJuice());
  const clouds = useRef<{ x: number; y: number; s: number }[]>([]);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const overRef = useRef(false);
  const leftHeld = useRef(false);
  const rightHeld = useRef(false);
  const frame = useRef(0);
  const stageStep = useRef(0);

  useCanvasFit(canvasRef, W, H, { hudRef, minWidth: 240, dpr: "auto" });

  const previousWidth = useRef(W);
  useEffect(() => {
    const ratio = W / previousWidth.current;
    const shift = px.current * (ratio - 1);
    px.current += shift;
    for (const plat of plats.current) {
      const withinField = (x: number) => Math.max(0, Math.min(W - plat.w, x + shift));
      plat.x = withinField(plat.x);
      if (plat.exitX !== undefined) plat.exitX = withinField(plat.exitX);
      if (plat.anchorX !== undefined) plat.anchorX = withinField(plat.anchorX);
    }
    for (const cloud of clouds.current) cloud.x *= ratio;
    previousWidth.current = W;
  }, [W]);

  const addPlatformsAbove = useCallback((fromY: number, count: number) => {
    let y = fromY;
    for (let i = 0; i < count; i++) {
      y -= randInt(58, 76);
      const last = plats.current.at(-1);
      const origin = last?.exitX === undefined ? last?.anchorX ?? last?.x : (last.x + last.exitX) / 2;
      plats.current.push(makeSkyPlatform(++stageStep.current, y, W, origin));
    }
  }, [W]);

  const reset = useCallback(() => {
    const groundY = H - 72;
    plats.current = [
      {
        x: (W - START_W) / 2,
        y: groundY,
        w: START_W,
        kind: "normal",
      },
    ];
    stageStep.current = 0;
    addPlatformsAbove(groundY, 13);

    const startPlat = plats.current[0];
    px.current = startPlat.x + startPlat.w / 2;
    py.current = startPlat.y - PLAYER_R - 1;
    vy.current = 0;
    vx.current = 0;
    clearInput(leftHeld, rightHeld);

    particles.current = [];
    clouds.current = Array.from({ length: 6 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H * 0.55,
      s: 0.3 + Math.random() * 0.5,
    }));
    scoreRef.current = 0;
    comboRef.current = 0;
    overRef.current = false;
    frame.current = 0;
    setScore(0);
    setCombo(0);
    setOver(false);
    submitted.current = false;
    scoreGame.resetMilestones();
  }, [W, addPlatformsAbove, scoreGame]);

  useGameBoot(reset);

  useEffect(() => {
    if (over && !submitted.current) {
      submitted.current = true;
      scoreGame.submitFinal(score);
    }
  }, [over, score, scoreGame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!running || !canvas || over) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (matchGameKey(e, "ArrowLeft") || e.key === "a") leftHeld.current = true;
      if (matchGameKey(e, "ArrowRight") || e.key === "d") rightHeld.current = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (matchGameKey(e, "ArrowLeft") || e.key === "a") leftHeld.current = false;
      if (matchGameKey(e, "ArrowRight") || e.key === "d") rightHeld.current = false;
    };
    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      leftHeld.current = x < rect.width / 2;
      rightHeld.current = x >= rect.width / 2;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!leftHeld.current && !rightHeld.current) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      leftHeld.current = x < rect.width / 2;
      rightHeld.current = x >= rect.width / 2;
    };
    const clearTouch = () => clearInput(leftHeld, rightHeld);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearTouch);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", clearTouch);
    canvas.addEventListener("pointercancel", clearTouch);
    canvas.addEventListener("pointerleave", clearTouch);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearTouch);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", clearTouch);
      canvas.removeEventListener("pointercancel", clearTouch);
      canvas.removeEventListener("pointerleave", clearTouch);
      clearTouch();
    };
  }, [running, over]);

  const step = (dt: number) => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || overRef.current) return;
    const fx = juiceRef.current;
    frame.current += dt;

    if (leftHeld.current) vx.current = Math.max(vx.current - 0.55 * dt, -4.8);
    else if (rightHeld.current) vx.current = Math.min(vx.current + 0.55 * dt, 4.8);
    else vx.current *= decay(0.85, dt);

    px.current += vx.current * dt;
    if (px.current < -4) px.current += W + 8;
    else if (px.current > W + 4) px.current -= W + 8;

    vy.current += GRAVITY * dt;
    py.current += vy.current * dt;

    plats.current.forEach((p) => {
      if (p.kind === "moving") {
        p.movePhase = (p.movePhase ?? 0) + 0.035 * dt;
        p.x = Math.max(0, Math.min(W - p.w, (p.anchorX ?? p.x) + Math.sin(p.movePhase) * 32));
      }
      if (p.star && Math.hypot(px.current - (p.x + p.w / 2), py.current - (p.y - 22)) < 26) {
        p.star = false;
        scoreRef.current += 35;
        setScore(scoreRef.current);
        sounds.coin();
        fx.haptic("tick");
        fx.burst(p.x + p.w / 2, p.y - 22, "#fde047", 12);
        fx.popScore(p.x + p.w / 2, p.y - 34, "+35");
      }
    });

    if (vy.current > 0) {
      for (const p of plats.current) {
        const feet = py.current + PLAYER_R;
        const prevFeet = feet - vy.current * dt;
        const landing = skyLanding(p, px.current);
        if (prevFeet <= p.y + 8 && feet >= p.y - 6 && feet <= p.y + 16 && landing !== null) {
          py.current = p.y - PLAYER_R;
          vy.current = p.kind === "spring" ? SPRING_JUMP : JUMP;
          if (p.kind === "portal") {
            spawnBurst(particles.current, px.current, p.y, 10, [
              "#90ddd1",
              "#fff3b0",
            ]);
            px.current = landing;
            vx.current *= 0.5;
            sounds.star();
            fx.haptic("tick");
            spawnBurst(particles.current, landing, p.y, 10, [
              "#ffcd86",
              "#fff3b0",
            ]);
          } else if (p.kind === "spring") {
            sounds.spring();
            fx.haptic("hit");
            fx.popScore(px.current, p.y - 26, "SÜPER! 🚀", "#fde047");
            spawnBurst(
              particles.current,
              px.current,
              py.current + PLAYER_R,
              14,
              ["#fde047", "#fbbf24", "#fff"],
            );
          } else {
            sounds.jump();
            spawnBurst(
              particles.current,
              px.current,
              py.current + PLAYER_R,
              6,
              ["#86efac", "#4ade80"],
            );
          }
          comboRef.current += 1;
          if (comboRef.current % 5 === 0) {
            sounds.combo(comboRef.current);
            setCombo(comboRef.current);
          }
          break;
        }
      }
    }

    const scrollLine = H * 0.42;
    if (py.current < scrollLine) {
      const shift = scrollLine - py.current;
      py.current = scrollLine;
      plats.current.forEach((p) => (p.y += shift));
      clouds.current.forEach((c) => {
        c.y += shift * 0.3;
        if (c.y > H + 40) c.y = -20;
      });
      scoreRef.current += Math.floor(shift);
      setScore(scoreRef.current);
      void scoreGame.checkMilestone(scoreRef.current);

      let topY = plats.current.reduce((m, p) => Math.min(m, p.y), H);
      while (topY > 55) {
        topY -= randInt(58, 76);
        const last = plats.current.at(-1);
        const origin =
          last?.exitX === undefined
            ? (last?.anchorX ?? last?.x ?? W / 2 - PW / 2)
            : (last.x + last.exitX) / 2;
        plats.current.push(makeSkyPlatform(++stageStep.current, topY, W, origin));
      }
      plats.current = plats.current.filter((p) => p.y < H + 80);
    }

    const lowest = plats.current.reduce((m, p) => Math.max(m, p.y), 0);
    if (py.current - PLAYER_R > lowest + 100) {
      overRef.current = true;
      setOver(true);
      clearInput(leftHeld, rightHeld);
      fx.shakeScreen(10);
      fx.haptic("fail");
      sounds.gameOver();
    }

    updateParticles(particles.current, dt);

    const hue = (scoreRef.current / 8) % 360;
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, `hsl(${220 + hue * 0.1}, 80%, 55%)`);
    sky.addColorStop(0.55, `hsl(${200 + hue * 0.08}, 75%, 70%)`);
    sky.addColorStop(1, `hsl(${140 + hue * 0.05}, 70%, 75%)`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    clouds.current.forEach((c) => {
      c.x += c.s * 0.3 * dt;
      if (c.x > W + 50) c.x = -50;
      ctx.font = `${28 + c.s * 20}px serif`;
      ctx.textAlign = "center";
      ctx.fillText("☁️", c.x, c.y);
    });

    plats.current.forEach((p) => {
      if (p.kind === "portal" && p.exitX !== undefined) {
        for (const end of [p.x, p.exitX]) {
          const warm = end !== p.x;
          ctx.fillStyle = warm ? "#a66b50" : "#426e7b";
          ctx.fillRect(end, p.y, p.w, 11);
          ctx.fillStyle = warm ? "#e2a366" : "#79caae";
          ctx.fillRect(end + 4, p.y - 2, p.w - 8, 5);
          ctx.strokeStyle = warm ? "#ffd584" : "#98f0dc";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.ellipse(
            end + p.w / 2,
            p.y - 7,
            16,
            23,
            0,
            Math.PI,
            Math.PI * 2,
          );
          ctx.stroke();
          ctx.fillStyle = "#fff2c3";
          ctx.beginPath();
          const direction = end < W / 2 ? 1 : -1,
            center = end + p.w / 2;
          ctx.moveTo(center + direction * 7, p.y - 15);
          ctx.lineTo(center - direction * 4, p.y - 22);
          ctx.lineTo(center - direction * 4, p.y - 8);
          ctx.fill();
        }
        return;
      }
      const colors =
        p.kind === "spring"
          ? ["#fde047", "#f59e0b"]
          : p.kind === "moving"
            ? ["#a78bfa", "#7c3aed"]
            : ["#4ade80", "#16a34a"];
      const grd = ctx.createLinearGradient(p.x, p.y, p.x, p.y + 16);
      grd.addColorStop(0, colors[0]);
      grd.addColorStop(1, colors[1]);
      ctx.fillStyle = grd;
      ctx.beginPath();
      if (typeof ctx.roundRect === "function") ctx.roundRect(p.x, p.y, p.w, 16, 8);
      else ctx.rect(p.x, p.y, p.w, 16);
      ctx.fill();
      if (p.kind === "spring") {
        ctx.font = "14px serif";
        ctx.textAlign = "center";
        ctx.fillText("🚀", p.x + p.w / 2, p.y - 4);
      } else if (p.star) {
        const bob = Math.sin(frame.current * 0.1 + p.y) * 3;
        ctx.font = "20px serif";
        ctx.textAlign = "center";
        ctx.fillText("⭐", p.x + p.w / 2, p.y - 16 + bob);
      }
    });

    drawParticles(ctx, particles.current);

    const stretch = vy.current < -3 ? 1.12 : vy.current > 4 ? 0.92 : 1;
    const drawHero = (hx: number) => {
      ctx.save();
      ctx.translate(hx, py.current + 4);
      ctx.scale(2 - stretch, stretch);
      ctx.font = "32px serif";
      ctx.textAlign = "center";
      ctx.fillText("🦸", 0, 0);
      ctx.restore();
    };
    drawHero(px.current);
    if (px.current < PLAYER_R * 1.5) drawHero(px.current + W);
    else if (px.current > W - PLAYER_R * 1.5) drawHero(px.current - W);

    fx.update(dt);
    fx.draw(ctx, W, H);

    ctx.fillStyle = "rgba(255,255,255,0.94)";
    ctx.font = canvasFont("bold 14px var(--font-nunito), sans-serif");
    ctx.textAlign = "left";
    ctx.fillText(`⬆️ ${scoreRef.current}`, 10, 22);
    ctx.fillText(`🏆 ${Math.max(scoreGame.selfHigh, scoreRef.current)}`, 10, 40);
    if (comboRef.current >= 5) {
      ctx.textAlign = "right";
      ctx.fillStyle = "#fbbf24";
      ctx.fillText(`🔥 x${comboRef.current}`, W - 10, 22);
    }
  };

  useGameLoop(running && !over, step);

  const restart = () => {
    clearInput(leftHeld, rightHeld);
    reset();
  };

  return (
    <div className="game-panel canvas-game jump-game">
      <div ref={hudRef} className="gf-classic-hud">
        <ScoreHud
          score={score}
          selfHigh={scoreGame.selfHigh}
          rivalHigh={scoreGame.rivalHigh}
          rivalName={scoreGame.rivalName}
          playerName={scoreGame.playerName}
        />
        <p className="round-label">
          Adalara zıpla · 🚀 yaylı ada süper zıplar · Düşme!
        </p>
        {!active && <p className="game-waiting">ℹ️ Başla&apos;ya basınca oyun başlar</p>}
      </div>
      <ClassicField width={W} height={H}>
        <canvas ref={canvasRef} width={W} height={H} className="game-canvas touch-canvas" />
      </ClassicField>
      <GameTouchBar gameId="klasik-yon" />
      {over && (
        <div className="game-over">
          <p>🏝️ Skor: {score}</p>
          {score > scoreGame.selfHigh && score > 0 && (
            <p className="hint-text success">🎉 Yeni rekor!</p>
          )}
          <button type="button" className="btn-primary" onClick={restart}>
            Tekrar oyna
          </button>
        </div>
      )}
    </div>
  );
}
