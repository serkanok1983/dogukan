"use client";

import { useClassicWidth } from "./classics/useClassicField";
import { ClassicField } from "./classics/ClassicField";

import { useCallback, useEffect, useRef, useState } from "react";
import { matchGameKey } from "@/lib/gameKeys";
import {
  drawParticles,
  spawnBurst,
  updateParticles,
  type Particle,
} from "@/lib/particles";
import { createGameJuice } from "@/lib/gameJuice";
import { useGameBoot, useRegisterRestart } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useCanvasFit } from "@/hooks/useCanvasFit";
import { FRAME_MS, useGameLoop } from "@/hooks/useGameLoop";
import { useActivityStats } from "@/hooks/useProgress";
import { sounds } from "@/lib/sounds";
import { useGameScore } from "@/hooks/useGameScore";
import { GameTouchBar } from "@/components/GameTouchBar";
import { ScoreHud } from "@/components/ScoreHud";
import { canvasFont } from "@/lib/canvasFont";

const GAME_SLUG = "kosu-macera";

type Obs = {
  x: number;
  w: number;
  h: number;
  kind: "cactus" | "coin" | "bird" | "tunnel";
  yOffset: number;
};

const H = 400;
const GROUND = H - 56;
const DURATION = 60;
/** Skor durumu (DOM) kaç karede bir güncellenir. */
const SCORE_SYNC_FRAMES = 12;

export function hitsObstacle(obstacle: Obs, feet: number, sliding: boolean) {
  const ox = obstacle.x,
    oy = GROUND - obstacle.h + obstacle.yOffset;
  const px = 72,
    height = sliding ? 20 : 40;
  return (
    ox < px + 26 &&
    ox + obstacle.w > px + 8 &&
    feet - height + 8 < oy + obstacle.h &&
    feet - 4 > oy
  );
}

function moveObstacles(list: Obs[], dx: number) {
  for (const o of list) o.x -= dx;
}

export function RunnerDash() {
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const W = useClassicWidth(canvasRef, 320, H);
  const hudRef = useRef<HTMLDivElement>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [endReason, setEndReason] = useState<"crash" | "time" | null>(null);
  const scoreGame = useGameScore(GAME_SLUG);
  const ease = useActivityStats(GAME_SLUG)?.ease ?? 0.7;
  const baseSpeed = 4.2 + ease * 0.9;
  const submitted = useRef(false);

  const py = useRef(GROUND);
  const vy = useRef(0);
  const grounded = useRef(true);
  const jumpBufRef = useRef(0);
  const coinStreakRef = useRef(0);
  const obs = useRef<Obs[]>([]);
  const particles = useRef<Particle[]>([]);
  const juiceRef = useRef(createGameJuice());
  const speed = useRef(baseSpeed);
  const duck = useRef(false);
  const spawned = useRef(0);
  const frame = useRef(0);
  const spawnCd = useRef(0);
  const syncCd = useRef(0);
  const scoreRef = useRef(0);
  const timeLeftRef = useRef(DURATION);
  const overRef = useRef(false);

  useCanvasFit(canvasRef, W, H, { hudRef, minWidth: 240, dpr: "auto" });

  const reset = useCallback(() => {
    py.current = GROUND;
    vy.current = 0;
    grounded.current = true;
    jumpBufRef.current = 0;
    coinStreakRef.current = 0;
    obs.current = [];
    particles.current = [];
    speed.current = baseSpeed;
    spawned.current = 0;
    duck.current = false;
    frame.current = 0;
    spawnCd.current = 0;
    syncCd.current = 0;
    scoreRef.current = 0;
    overRef.current = false;
    timeLeftRef.current = DURATION;
    setScore(0);
    setDone(false);
    setEndReason(null);
    submitted.current = false;
    scoreGame.resetMilestones();
  }, [baseSpeed, scoreGame]);

  useGameBoot(reset);
  useRegisterRestart(reset);

  useEffect(() => {
    if (done && !submitted.current) {
      submitted.current = true;
      void scoreGame.submitFinal(score);
    }
  }, [done, score, scoreGame]);

  const performJump = useCallback(() => {
    duck.current = false;
    vy.current = -13;
    grounded.current = false;
    jumpBufRef.current = 0;
    sounds.jump();
    spawnBurst(particles.current, 70, py.current, 6, ["#fff", "#fde047"]);
  }, []);

  const jump = useCallback(() => {
    if (!running || overRef.current || done) return;
    if (grounded.current) {
      performJump();
    } else {
      jumpBufRef.current = 8;
    }
  }, [running, done, performJump]);

  const startSlide = useCallback(() => {
    if (!running || overRef.current || done) return;
    duck.current = true;
    jumpBufRef.current = 0;
    if (!grounded.current) {
      // Havadayken aşağı basılırsa hızlıca yere inip kaymaya geçer.
      vy.current = Math.max(vy.current, 11.5);
    }
  }, [running, done]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!running || !canvas || done) return;

    const onKey = (e: KeyboardEvent) => {
      if (matchGameKey(e, "ArrowDown") || e.key === "s") {
        e.preventDefault();
        startSlide();
        return;
      }
      if (matchGameKey(e, "Space") || matchGameKey(e, "ArrowUp") || e.key === "w") {
        e.preventDefault();
        if (!e.repeat) jump();
      }
    };
    const onRelease = (e: KeyboardEvent) => {
      if (matchGameKey(e, "ArrowDown") || e.key === "s") duck.current = false;
    };
    const clear = () => {
      duck.current = false;
    };

    let touchStartY: number | null = null;
    let swipedDown = false;
    const onPointerDown = (e: PointerEvent) => {
      touchStartY = e.clientY;
      swipedDown = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (touchStartY === null || swipedDown) return;
      if (e.clientY - touchStartY > 26) {
        swipedDown = true;
        startSlide();
      }
    };
    const onPointerUp = () => {
      if (touchStartY !== null && !swipedDown) {
        jump();
      }
      if (swipedDown) duck.current = false;
      touchStartY = null;
      swipedDown = false;
    };

    window.addEventListener("keyup", onRelease);
    window.addEventListener("blur", clear);
    window.addEventListener("keydown", onKey);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    return () => {
      clear();
      window.removeEventListener("keyup", onRelease);
      window.removeEventListener("blur", clear);
      window.removeEventListener("keydown", onKey);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
    };
  }, [running, done, jump, startSlide]);

  const finish = (reason: "crash" | "time") => {
    if (reason === "crash") overRef.current = true;
    setScore(Math.floor(scoreRef.current));
    setEndReason(reason);
    setDone(true);
  };

  const step = (dt: number) => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || overRef.current) return;
    const fx = juiceRef.current;
    frame.current += dt;
    const maxSpeed = 9.4 + ease * 1.6;
    speed.current = Math.min(maxSpeed, baseSpeed + scoreRef.current * 0.0075);

    // Süre döngüden sayılır: duraklayınca ve arka planda durur.
    timeLeftRef.current = Math.max(0, timeLeftRef.current - (dt * FRAME_MS) / 1000);
    if (timeLeftRef.current === 0) {
      sounds.win();
      fx.haptic("win");
      finish("time");
      return;
    }

    if (jumpBufRef.current > 0) jumpBufRef.current = Math.max(0, jumpBufRef.current - dt);

    spawnCd.current -= dt;
    if (spawnCd.current <= 0) {
      spawnCd.current = Math.max(30, 52 - speed.current * 2);
      const roll = Math.random();
      spawned.current++;
      if (spawned.current % 5 === 3) {
        obs.current.push({
          x: W + 20,
          w: 66,
          h: 73,
          yOffset: -27,
          kind: "tunnel",
        });
        spawnCd.current += 22;
      } else
        obs.current.push({
          x: W + 20,
          w: roll > 0.85 ? 28 : 22,
          h: roll > 0.85 ? 36 : 28,
          kind: roll > 0.68 ? "coin" : roll > 0.5 ? "bird" : "cactus",
          yOffset: roll > 0.68 ? (roll > 0.84 ? -48 : 0) : roll > 0.5 ? -36 : 0,
        });
    }

    vy.current += 0.55 * dt;
    py.current += vy.current * dt;
    if (py.current >= GROUND) {
      py.current = GROUND;
      vy.current = 0;
      grounded.current = true;
      if (jumpBufRef.current > 0 && !duck.current) {
        performJump();
      }
    }

    const px = 72;
    const sliding = duck.current && grounded.current;
    const ph = sliding ? 20 : 40;

    moveObstacles(obs.current, speed.current * dt);
    obs.current = obs.current.filter((o) => {
      if (overRef.current) return true;
      const oy = GROUND - o.h + o.yOffset;
      if (o.kind === "coin") {
        if (
          o.x < px + 34 &&
          o.x + o.w > px - 4 &&
          py.current - ph < oy + o.h + 6 &&
          py.current > oy - 6
        ) {
          coinStreakRef.current += 1;
          const pts = 25 + Math.min(coinStreakRef.current - 1, 5) * 5;
          scoreRef.current += pts;
          setScore(Math.floor(scoreRef.current));
          if (coinStreakRef.current >= 3) sounds.combo(coinStreakRef.current);
          else sounds.coin();
          fx.haptic("tick");
          const cx = o.x + o.w / 2;
          const cy = oy + o.h / 2;
          spawnBurst(particles.current, cx, cy, 10, ["#fde047", "#fff"]);
          fx.burst(cx, cy, "#fde047", 12);
          fx.popScore(cx, cy - 14, `+${pts}`);
          return false;
        }
      } else if (hitsObstacle(o, py.current, sliding)) {
        sounds.gameOver();
        fx.haptic("fail");
        fx.shakeScreen(10);
        fx.flashScreen(0.28);
        spawnBurst(particles.current, px, py.current - 20, 16, [
          "#ef4444",
          "#f97316",
        ]);
        finish("crash");
        return false;
      }
      if (o.kind === "coin" && o.x <= -38) coinStreakRef.current = 0;
      return o.x > -40;
    });

    scoreRef.current += dt;
    syncCd.current -= dt;
    if (syncCd.current <= 0) {
      syncCd.current = SCORE_SYNC_FRAMES;
      setScore(Math.floor(scoreRef.current));
      void scoreGame.checkMilestone(Math.floor(scoreRef.current));
    }

    updateParticles(particles.current, dt);

    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#7dd3fc");
    sky.addColorStop(0.6, "#bae6fd");
    sky.addColorStop(1, "#fef08a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Uzak tepeler ve bulutlar (derinlik hissi)
    ctx.globalAlpha = 0.45;
    ctx.font = "24px serif";
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 110 - frame.current * 0.35 + W * 20) % (W + 80)) - 40;
      ctx.fillText("☁️", cx, 44 + (i % 3) * 26);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#bef264";
    for (let hx = -((frame.current * speed.current * 0.18) % 140); hx < W + 140; hx += 140) {
      ctx.beginPath();
      ctx.ellipse(hx + 50, GROUND + 6, 76, 28, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#a3e635";
    ctx.fillRect(0, GROUND + 4, W, H - GROUND);
    ctx.fillStyle = "#65a30d";
    ctx.fillRect(0, GROUND + 4, W, 8);

    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 12]);
    ctx.lineDashOffset = -frame.current * speed.current * 0.5;
    ctx.beginPath();
    ctx.moveTo(0, GROUND + 20);
    ctx.lineTo(W, GROUND + 20);
    ctx.stroke();
    ctx.setLineDash([]);

    obs.current.forEach((o) => {
      const oy = GROUND - o.h + o.yOffset;
      if (o.kind === "coin") {
        const bob = Math.sin(frame.current * 0.14 + o.x * 0.05) * 3;
        ctx.font = "24px serif";
        ctx.textAlign = "center";
        ctx.fillText("🪙", o.x + o.w / 2, oy + o.h / 2 + 8 + bob);
      } else if (o.kind === "tunnel") {
        ctx.fillStyle = "#4d6260";
        ctx.fillRect(o.x, oy, o.w, o.h);
        ctx.fillStyle = "#819086";
        for (let row = 0; row < 4; row++)
          for (let col = 0; col < 3; col++)
            ctx.fillRect(o.x + col * 22 + 2, oy + row * 18 + 2, 19, 14);
        ctx.fillStyle = "#efc96a";
        ctx.fillRect(o.x, oy + o.h - 6, o.w, 6);
        ctx.fillStyle = "#f4efd3";
        ctx.font = canvasFont("bold 27px var(--font-nunito), sans-serif");
        ctx.textAlign = "center";
        ctx.fillText("↓", o.x + o.w / 2, oy + 46);
      } else if (o.kind === "bird") {
        const wing = Math.sin(frame.current * 0.25 + o.x * 0.03) * 3;
        ctx.font = "26px serif";
        ctx.textAlign = "center";
        ctx.fillText("🦅", o.x + o.w / 2, oy + o.h / 2 + 8 + wing);
      } else {
        ctx.font = "28px serif";
        ctx.textAlign = "center";
        ctx.fillText("🌵", o.x + o.w / 2, oy + o.h);
      }
    });

    drawParticles(ctx, particles.current);
    fx.update(dt);
    fx.draw(ctx, W, H);

    ctx.font = "34px serif";
    ctx.textAlign = "center";
    ctx.save();
    ctx.translate(px, py.current);
    if (sliding) {
      ctx.fillStyle = "#d58351";
      ctx.fillRect(-15, -3, 44, 4);
      ctx.scale(1.12, 0.55);
    }
    ctx.fillText(grounded.current ? "🏃" : "🏃‍♂️", 0, 0);
    ctx.restore();

    ctx.fillStyle = "#1e3a5f";
    ctx.font = canvasFont("bold 16px var(--font-nunito), sans-serif");
    ctx.textAlign = "left";
    ctx.fillText(`🏁 ${Math.floor(scoreRef.current)}`, 10, 24);
    ctx.fillText(`⏱ ${Math.ceil(timeLeftRef.current)}`, 10, 46);
    if (coinStreakRef.current >= 2) {
      ctx.fillStyle = "#b45309";
      ctx.textAlign = "right";
      ctx.fillText(`🪙 ×${coinStreakRef.current}`, W - 10, 24);
    }
  };

  useGameLoop(running && !done, step);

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
      </div>
      <ClassicField width={W} height={H}>
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="game-canvas touch-canvas"
        />
      </ClassicField>
      <GameTouchBar gameId="kosu-macera" />
      {done && (
        <div className="game-over">
          <p>
            {endReason === "crash" ? "💥 Takıldın! " : "🏆 Süre bitti! "}Skor:{" "}
            {score}
          </p>
          <button type="button" className="btn-primary" onClick={reset}>
            Tekrar oyna
          </button>
        </div>
      )}
    </div>
  );
}
