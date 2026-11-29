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

import { ORBIT, crossOrbit, newRescue, saveDrain, showOrbit } from "./pinball/rescue";

const GAME_SLUG = "pinball-space-cadet";
const GRAVITY = 980;

type Ball = { x: number; y: number; vx: number; vy: number; r: number; active: boolean };
type Bumper = { x: number; y: number; r: number; score: number; color: string };

const BUMPERS: Bumper[] = [
  { x: 270, y: 160, r: 36, score: 80, color: "#f59e0b" },
  { x: 470, y: 118, r: 30, score: 70, color: "#22d3ee" },
  { x: 650, y: 178, r: 34, score: 80, color: "#f472b6" },
  { x: 370, y: 264, r: 28, score: 60, color: "#4ade80" },
  { x: 555, y: 304, r: 28, score: 60, color: "#fb7185" },
];

function tableLayout(width: number, height: number) {
  const playWidth = width - 64;
  const right = playWidth * .695, left = playWidth * .382;
  const length = (right - left) * .4;
  const flipperY = height - 60;
  const bumpers = BUMPERS.map(b => ({
    ...b, x: b.x / 836 * playWidth, y: b.y / 560 * height,
    r: b.r * Math.min(1, Math.max(.68, playWidth / 665)),
  }));
  const guides = GUIDES.map((g, i) => ({
    ax: i ? width - 69 : 7, ay: height * g.ay / 560,
    bx: i ? right + 17 : left - 17, by: flipperY - 6,
  }));
  const gates = ORBIT.map(g => ({ ...g, x: g.x / 836 * playWidth, y: g.y / 560 * height, r: g.r * Math.min(1, playWidth / 680) }));
  return { width, height, left, right, length, flipperY, bumpers, guides, gates };
}

const INITIAL_TABLE = tableLayout(900, 560);

function restingBall({ width, height }: Pick<typeof INITIAL_TABLE, "width" | "height">): Ball {
  return { x: width - 42, y: height - 54, vx: 0, vy: 0, r: 9, active: false };
}

// The solenoid pulls faster than the return spring.
function flipperLift(position: number, pressed: boolean, dt: number) {
  return pressed ? Math.min(1, position + dt * 23) : Math.max(0, position - dt * 12);
}

export function PinballCadet() {
  const active = useGameActive();
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layout = useRef(INITIAL_TABLE);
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
  const canvasTouches = useRef(new Map<number, "left" | "right" | "launch">());
  const launchPower = useRef(0);
  const shot = useRef<Shot | null>(null);
  const mission = useRef(newConstellation());
  const rescue = useRef(newRescue());
  const lamps = useRef(new Map<number, number>());
  const trail = useRef<{ x: number; y: number }[]>([]);
  const ballRef = useRef(restingBall(INITIAL_TABLE));

  const resetBall = () => {
    ballRef.current = restingBall(layout.current);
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
    let plate: HTMLCanvasElement;
    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (width < 1 || height < 1) return;
      // The playfield follows the glass. Hardware retains its shape in both orientations.
      const units = Math.max(480 / width, 490 / height);
      const W = Math.round(width * units), H = Math.round(height * units);
      const previous = layout.current;
      const next = tableLayout(W, H);
      const ball = ballRef.current;
      if (previous.width !== W || previous.height !== H) {
        ball.x *= W / previous.width;
        ball.y *= H / previous.height;
        ball.vx *= W / previous.width;
        ball.vy *= H / previous.height;
        if (shot.current) shot.current.distance *= (H - 148) / (previous.height - 148);
        trail.current = [];
      }
      layout.current = next;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2, 1800 / Math.max(width, height));
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      plate = tableArt(next.bumpers, W, H, next.guides);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const addScore = (v: number, x: number, y: number) => {
      scoreRef.current += v;
      setScore(scoreRef.current);
      fx.popScore(x, y, `+${v}`);
      void checkMilestone(scoreRef.current);
    };

    let leftLift = 0;
    let rightLift = 0;
    let raf = 0;
    const loop = (ts: number) => {
      const { width: W, height: H, left, right, flipperY, length, bumpers, guides, gates } = layout.current;
      const dt = Math.min(0.024, running && lastTs.current ? (ts - lastTs.current) / 1000 : 1 / 60);
      lastTs.current = running ? ts : 0;
      const touchZones = new Set(canvasTouches.current.values());
      const leftDown = leftHeld.current || touchZones.has("left");
      const rightDown = rightHeld.current || touchZones.has("right");
      const launchDown = launchHeld.current || touchZones.has("launch");
      const previousLeft = leftLift, previousRight = rightLift;
      if (running) {
        leftLift = flipperLift(leftLift, leftDown, dt);
        rightLift = flipperLift(rightLift, rightDown, dt);
      }
      const leftAngle = -.22 - .40 * leftLift;
      const rightAngle = Math.PI + .22 + .40 * rightLift;
      if (running && !overRef.current) {
        const b = ballRef.current;
        if (!b.active) {
          b.x = W - 42;
          b.y = H - 54;
          if (launchDown) launchPower.current = Math.min(1, launchPower.current + dt * 1.6);
          else launchPower.current = Math.max(0, launchPower.current - dt * 2.4);
        } else if (shot.current) {
          if (rideShooter(b, shot.current, dt, W, H)) {
            shot.current = null;
            playActionCue("rail", 1.25);
          }
        } else {
          const from = { x: b.x, y: b.y };
          b.vy += GRAVITY * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.vx *= 0.999;

          const bonus = crossOrbit(rescue.current, from, b, b.r, gates);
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

          for (const guide of guides) { if (reflectGuide(b, guide)) playActionCue("rail"); }
          for (const [i, bp] of bumpers.entries()) {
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
                fx.haptic("win");
                fx.popScore(W / 2, H * .66, "TAKIMYILDIZ +360");
              } else {
                fx.haptic("tick");
              }
              fx.burst(bp.x, bp.y, bp.color, 16);
              fx.flashScreen(0.08);
              playActionCue("bumper", [1,1.122,1.26,1.5,1.68][i]);
              lamps.current.set(i,1);
            }
          }

          const leftPivot = { x: left, y: flipperY };
          const rightPivot = { x: right, y: flipperY };
          const flipperHit = (pivot: { x: number; y: number }, angle: number, rising: boolean) => {
            const tip = { x: pivot.x + Math.cos(angle) * length, y: pivot.y + Math.sin(angle) * length };
            const lx = tip.x - pivot.x;
            const ly = tip.y - pivot.y;
            const t = Math.max(0, Math.min(1, ((b.x - pivot.x) * lx + (b.y - pivot.y) * ly) / (lx * lx + ly * ly)));
            const cx = pivot.x + lx * t;
            const cy = pivot.y + ly * t;
            const d = Math.hypot(b.x - cx, b.y - cy);
            if (d < b.r + 11) {
              const nx = (b.x - cx) / (d || 1);
              const ny = (b.y - cy) / (d || 1);
              const boost = rising ? 1 + .38 * t : 1;
              const speed = Math.max(520, Math.hypot(b.vx, b.vy) * boost);
              b.vx = nx * speed + Math.cos(angle) * 170;
              b.vy = ny * speed + Math.sin(angle) * 170 - 120;
              b.x = cx + nx * (b.r + 11.5);
              b.y = cy + ny * (b.r + 11.5);
              addScore(15, cx, cy - 8);
              fx.haptic("tick");
              fx.burst(cx, cy, "#fef08a", 8);
              playActionCue("rail");
            }
          };
          flipperHit(leftPivot, leftAngle, leftLift > previousLeft);
          flipperHit(rightPivot, rightAngle, rightLift > previousRight);

          if (b.y > H + 32) {
            if (saveDrain(rescue.current)) {
              setOrbitHud({ ...rescue.current });
              fx.popScore(W / 2, H * 0.62, "TOP KURTULDU");
              fx.haptic("win");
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
              fx.haptic("fail");
            } else {
              resetBall();
            }
          }
        }
      }

      if (plate) ctx.drawImage(plate,0,0);
      launcher(ctx, launchPower.current, W, H);
      showOrbit(ctx, rescue.current, gates);
      for (const [i, bp] of bumpers.entries()) {
        const heat = lamps.current.get(i) ?? 0;
        bumper(ctx,bp,heat);
        if (mission.current.lamps & (1 << i)) targetStar(ctx, bp);
        if (heat && running) lamps.current.set(i,Math.max(0,heat-dt*3));
      }
      paddle(ctx,left,flipperY,leftAngle,"#e4a55b",leftDown,length);
      paddle(ctx,right,flipperY,rightAngle,"#5dbdbd",rightDown,length);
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
    return () => { observer.disconnect(); cancelAnimationFrame(raf); };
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
        <canvas
          ref={canvasRef}
          width={900}
          height={560}
          aria-label="Uzay pinbol masası"
          className="game-canvas touch-canvas"
          onPointerDown={(e) => {
            if (!running || overRef.current) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
            if (!ballRef.current.active && relX > 0.82) {
              canvasTouches.current.set(e.pointerId, "launch");
            } else if (relX < 0.5) {
              playActionCue("flipper", 0.92);
              canvasTouches.current.set(e.pointerId, "left");
            } else {
              playActionCue("flipper", 1.08);
              canvasTouches.current.set(e.pointerId, "right");
            }
          }}
          onPointerUp={(e) => {
            const zone = canvasTouches.current.get(e.pointerId);
            canvasTouches.current.delete(e.pointerId);
            if (zone === "launch" && !ballRef.current.active && !overRef.current) {
              const power = Math.max(0.45, launchPower.current);
              ballRef.current.active = true;
              shot.current = launchShot(power);
              playActionCue("launch", 0.97 + power * 0.35);
              juiceRef.current.shakeScreen(4);
              launchPower.current = 0;
            }
          }}
          onPointerCancel={(e) => {
            canvasTouches.current.delete(e.pointerId);
          }}
        />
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
