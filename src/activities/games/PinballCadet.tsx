"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createGameJuice } from "@/lib/gameJuice";
import { useGameActive, useGameBoot } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { sounds } from "@/lib/sounds";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";
import { GameTouchBar } from "@/components/GameTouchBar";
import { playActionCue } from "./actionAudio";
import "./pinball/table.css";
import { launchShot, rideShooter, type Shot, newConstellation, strikeSatellite, targetStar, GUIDES, reflectGuide, tableArt, launcher, bumper, paddle, chromeBall } from "./pinball/table";

import { crossOrbit, newRescue, saveDrain, showOrbit } from "./pinball/rescue";

const GAME_SLUG = "pinball-space-cadet";
const W = 900;
const H = 560;
const GRAVITY = 980;
const LEFT_FLIPPER_X = 320;
const RIGHT_FLIPPER_X = 580;
const FLIPPER_Y = 500;

type Ball = { x: number; y: number; vx: number; vy: number; r: number; active: boolean };
type Bumper = { x: number; y: number; r: number; score: number; color: string };

const BUMPERS: Bumper[] = [
  { x: 270, y: 160, r: 36, score: 80, color: "#f59e0b" },
  { x: 470, y: 118, r: 30, score: 70, color: "#22d3ee" },
  { x: 650, y: 178, r: 34, score: 80, color: "#f472b6" },
  { x: 370, y: 264, r: 28, score: 60, color: "#4ade80" },
  { x: 555, y: 304, r: 28, score: 60, color: "#fb7185" },
];

export function PinballCadet() {
  const active = useGameActive();
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const juiceRef = useRef(createGameJuice());
  const scoreGame = useGameScore(GAME_SLUG);
  const { checkMilestone, resetMilestones, submitFinal } = scoreGame;
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [lit, setLit] = useState(0);
  const [orbitHud, setOrbitHud] = useState(newRescue);
  const [over, setOver] = useState(false);
  const submitted = useRef(false);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const overRef = useRef(false);
  const lastTs = useRef(0);
  const leftHeld = useRef(false);
  const rightHeld = useRef(false);
  const launchHeld = useRef(false);
  const launchPower = useRef(0);
  const shot = useRef<Shot | null>(null);
  const mission = useRef(newConstellation());
  const rescue = useRef(newRescue());
  const lamps = useRef(new Map<Bumper, number>());
  const trail = useRef<{ x: number; y: number }[]>([]);
  const ballRef = useRef<Ball>({
    x: W - 42,
    y: H - 54,
    vx: 0,
    vy: 0,
    r: 9,
    active: false,
  });

  const resetBall = () => {
    ballRef.current = { x: W - 42, y: H - 54, vx: 0, vy: 0, r: 9, active: false };
    launchPower.current = 0;
    trail.current = [];
    shot.current = null;
  };

  const reset = useCallback(() => {
    scoreRef.current = 0;
    livesRef.current = 3;
    setScore(0);
    setLives(3);
    overRef.current = false;
    setOver(false);
    submitted.current = false;
    mission.current = newConstellation();
    setLit(0);
    rescue.current = newRescue();
    setOrbitHud({ ...rescue.current });
    lamps.current.clear();
    resetBall();
    resetMilestones();
  }, [resetMilestones]);

  useGameBoot(reset);

  useEffect(() => {
    if (over && !submitted.current) {
      submitted.current = true;
      void submitFinal(score);
    }
  }, [over, score, submitFinal]);

  useEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent, down: boolean) => {
      if (e.code === "ArrowLeft" || e.code === "KeyZ") {
        if (down && !leftHeld.current && !overRef.current) playActionCue("flipper", .92);
        leftHeld.current = down;
      }
      if (e.code === "ArrowRight" || e.code === "KeyX") {
        if (down && !rightHeld.current && !overRef.current) playActionCue("flipper", 1.08);
        rightHeld.current = down;
      }
      const wasCharging = launchHeld.current;
      if (e.code === "Space") launchHeld.current = down;
      if (!down && wasCharging && e.code === "Space" && !ballRef.current.active && !overRef.current) {
        const power = launchPower.current;
        ballRef.current.active = true;
        shot.current = launchShot(power);
        playActionCue("launch", 0.97 + power * 0.35);
        juiceRef.current.shakeScreen(4);
        launchPower.current = 0;
      }
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      leftHeld.current = false; rightHeld.current = false; launchHeld.current = false;
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, [running]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const fx = juiceRef.current;
    const plate = tableArt(BUMPERS);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const addScore = (v: number, x: number, y: number) => {
      scoreRef.current += v;
      setScore(scoreRef.current);
      fx.popScore(x, y, `+${v}`);
      void checkMilestone(scoreRef.current);
    };

    let raf = 0;
    const loop = (ts: number) => {
      const dt = Math.min(0.024, lastTs.current ? (ts - lastTs.current) / 1000 : 1 / 60);
      lastTs.current = ts;
      if (running && !overRef.current) {
        const b = ballRef.current;
        if (!b.active) {
          b.x = W - 42;
          b.y = H - 54;
          if (launchHeld.current) launchPower.current = Math.min(1, launchPower.current + dt * 1.6);
          else launchPower.current = Math.max(0, launchPower.current - dt * 2.4);
        } else if (shot.current) {
          if (rideShooter(b, shot.current, dt)) {
            shot.current = null;
            playActionCue("rail", 1.25);
          }
        } else {
          const from = { x: b.x, y: b.y };
          b.vy += GRAVITY * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.vx *= 0.999;

          const bonus = crossOrbit(rescue.current, from, b, b.r);
          if (bonus) {
            setOrbitHud({ ...rescue.current });
            addScore(bonus, b.x, b.y - 16);
            playActionCue(bonus === 500 ? "jackpot" : "checkpoint");
            fx.burst(b.x, b.y, "#a2fff0", 14);
          }

          if (b.x < b.r) {
            b.x = b.r;
            b.vx = Math.abs(b.vx) * 0.98;
            playActionCue("rail");
          }
          if (b.x > W - 64 - b.r) {
            b.x = W - 64 - b.r;
            b.vx = -Math.abs(b.vx) * 0.98;
            playActionCue("rail");
          }
          if (b.y < b.r) {
            b.y = b.r;
            b.vy = Math.abs(b.vy) * 0.97;
            playActionCue("rail");
          }

          for (const guide of GUIDES) { if (reflectGuide(b, guide)) playActionCue("rail"); }
          for (const [i, bp] of BUMPERS.entries()) {
            const dx = b.x - bp.x;
            const dy = b.y - bp.y;
            const d = Math.hypot(dx, dy);
            if (d < b.r + bp.r) {
              const nx = dx / (d || 1);
              const ny = dy / (d || 1);
              const speed = Math.max(520, Math.hypot(b.vx, b.vy) * 1.04);
              b.x = bp.x + nx * (b.r + bp.r + 0.2);
              b.y = bp.y + ny * (b.r + bp.r + 0.2);
              b.vx = nx * speed + (Math.random() - 0.5) * 44;
              b.vy = ny * speed;
              const award = strikeSatellite(mission.current, i);
              if (award) setLit(mission.current.lit);
              addScore(bp.score + award, bp.x, bp.y - bp.r - 8);
              if (award === 360) {
                playActionCue("jackpot");
                fx.popScore(W / 2, H * .66, "TAKIMYILDIZ +360");
              }
              fx.burst(bp.x, bp.y, bp.color, 16);
              fx.flashScreen(0.08);
              playActionCue("bumper", [1,1.122,1.26,1.5,1.68][i]);
              lamps.current.set(bp,1);
            }
          }

          const leftPivot = { x: LEFT_FLIPPER_X, y: FLIPPER_Y };
          const rightPivot = { x: RIGHT_FLIPPER_X, y: FLIPPER_Y };
          const leftAngle = leftHeld.current ? -0.62 : -0.22;
          const rightAngle = rightHeld.current ? Math.PI + 0.62 : Math.PI + 0.22;
          const flipperHit = (pivot: { x: number; y: number }, angle: number) => {
            const tip = { x: pivot.x + Math.cos(angle) * 104, y: pivot.y + Math.sin(angle) * 104 };
            const lx = tip.x - pivot.x;
            const ly = tip.y - pivot.y;
            const t = Math.max(0, Math.min(1, ((b.x - pivot.x) * lx + (b.y - pivot.y) * ly) / (lx * lx + ly * ly)));
            const cx = pivot.x + lx * t;
            const cy = pivot.y + ly * t;
            const d = Math.hypot(b.x - cx, b.y - cy);
            if (d < b.r + 11) {
              const nx = (b.x - cx) / (d || 1);
              const ny = (b.y - cy) / (d || 1);
              const boost = (pivot === leftPivot ? leftHeld.current : rightHeld.current) ? 1.25 : 1;
              const speed = Math.max(520, Math.hypot(b.vx, b.vy) * boost);
              b.vx = nx * speed + Math.cos(angle) * 170;
              b.vy = ny * speed + Math.sin(angle) * 170 - 120;
              b.x = cx + nx * (b.r + 11.5);
              b.y = cy + ny * (b.r + 11.5);
              addScore(15, cx, cy - 8);
              fx.burst(cx, cy, "#fef08a", 8);
              playActionCue("rail");
            }
          };
          flipperHit(leftPivot, leftAngle);
          flipperHit(rightPivot, rightAngle);

          if (b.y > H + 32) {
            if (saveDrain(rescue.current)) {
              setOrbitHud({ ...rescue.current });
              fx.popScore(W / 2, H * 0.62, "TOP KURTULDU");
              playActionCue("checkpoint");
            } else {
              livesRef.current -= 1;
              sounds.gameOver();
            }
            setLives(livesRef.current);
            fx.shakeScreen(10);
            fx.flashScreen(0.25);
            if (livesRef.current <= 0) {
              overRef.current = true;
              setOver(true);
            } else {
              resetBall();
            }
          }
        }
      }

      ctx.drawImage(plate,0,0);
      launcher(ctx, launchPower.current);
      showOrbit(ctx, rescue.current);
      for (const [i, bp] of BUMPERS.entries()) {
        const heat = lamps.current.get(bp) ?? 0;
        bumper(ctx,bp,heat);
        if (mission.current.lamps & (1 << i)) targetStar(ctx, bp);
        if (heat && running) lamps.current.set(bp,Math.max(0,heat-dt*3));
      }
      paddle(ctx,LEFT_FLIPPER_X,FLIPPER_Y,leftHeld.current?-.62:-.22,"#e4a55b",leftHeld.current);
      paddle(ctx,RIGHT_FLIPPER_X,FLIPPER_Y,Math.PI+(rightHeld.current?.62:.22),"#5dbdbd",rightHeld.current);
      const ball=ballRef.current;
      if (ball.active && running && !reduced) {
        trail.current.push({x:ball.x,y:ball.y});
        if (trail.current.length>5) trail.current.shift();
      }
      if (ball.active && !reduced) for (const [i,pos] of trail.current.entries()) {
        ctx.fillStyle=`rgba(154,232,248,${.05+i*.049})`;
        ctx.beginPath();ctx.arc(pos.x,pos.y,2+i*.9,0,Math.PI*2);ctx.fill();
      }
      if (ball.active || !overRef.current) chromeBall(ctx,ball);
      if (running) fx.update(dt*60);
      fx.draw(ctx,W,H);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, checkMilestone]);

  return (
    <div className="game-panel canvas-game acelya-game fullscreen-game gf-cadet">
      <div className="acelya-hud">
        <ScoreHud
          score={score}
          selfHigh={scoreGame.selfHigh}
          rivalHigh={scoreGame.rivalHigh}
          rivalName={scoreGame.rivalName}
          playerName={scoreGame.playerName}
        />
        <div className="gf-cadet-dash">
          <p className="round-label">
            ♥ {lives} · ✦ {lit}/3
          </p>
          <span>
            {orbitHud.shield
              ? "🛡 Top koruması"
              : `Halkadan geç · ${orbitHud.index + 1}/3`}
          </span>
        </div>
        {!active && (
          <p className="game-waiting">
            ℹ️ Başla&apos;ya basınca masa aktif olur
          </p>
        )}
      </div>
      <div className="acelya-game-stage">
        <canvas ref={canvasRef} width={W} height={H} className="game-canvas touch-canvas" />
      </div>
      <GameTouchBar gameId="pinball" />
      {over && (
        <div className="game-over">
          <p>🛰️ Oyun bitti · Skor: {score}</p>
          <button type="button" className="btn-primary" onClick={reset}>
            Yeniden başla
          </button>
        </div>
      )}
    </div>
  );
}
