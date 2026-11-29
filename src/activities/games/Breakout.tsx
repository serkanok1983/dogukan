"use client";

import { useClassicWidth } from "./classics/useClassicField";
import { ClassicField } from "./classics/ClassicField";

import { useCallback, useEffect, useRef, useState } from "react";
import { matchGameKey } from "@/lib/gameKeys";
import { acelyaSounds } from "@/lib/acelyaSounds";
import { sounds } from "@/lib/sounds";
import { createGameJuice } from "@/lib/gameJuice";
import { useGameActive, useGameBoot } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { FRAME_MS, useGameLoop } from "@/hooks/useGameLoop";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";
import { GameTouchBar } from "@/components/GameTouchBar";
import { useCanvasFit } from "@/hooks/useCanvasFit";
import { canvasFont } from "@/lib/canvasFont";
import { playActionCue } from "./actionAudio";

import { brickRoom } from "./classics/brickRooms";

const GAME_SLUG = "tugla-kir";
const GAME_H = 560;
const BRICK_COLS = 10;
const BRICK_ROWS = 6;
const BRICK_GAP = 8;
const STARTING_LIVES = 3;

type Brick = { x: number; y: number; w: number; h: number; color: string; status: number };
type Ball = { x: number; y: number; dx: number; dy: number; r: number };
type CapsuleKind = "wide" | "shield" | "multi";
type Capsule = { x: number; y: number; kind: CapsuleKind };

function damageBrick(b: Brick): number {
  b.status -= 1;
  return b.status;
}

function scaleBreakoutWidth(
  balls: Ball[],
  caps: Capsule[],
  bricks: Brick[],
  ratio: number,
) {
  for (const ball of balls) ball.x *= ratio;
  for (const cap of caps) cap.x *= ratio;
  for (const brick of bricks) {
    brick.x *= ratio;
    brick.w *= ratio;
  }
}

export function Breakout() {
  const active = useGameActive();
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const GAME_W = useClassicWidth(canvasRef, 900, GAME_H);
  const hudRef = useRef<HTMLDivElement>(null);
  useCanvasFit(canvasRef, GAME_W, GAME_H, { hudRef, minWidth: 300, dpr: "auto" });
  const juiceRef = useRef(createGameJuice());
  const keysRef = useRef({ left: false, right: false });
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(STARTING_LIVES);
  const [over, setOver] = useState(false);
  const [room, setRoom] = useState(1);
  const scoreGame = useGameScore(GAME_SLUG);
  const submitted = useRef(false);

  const paddleRef = useRef({
    x: GAME_W * 0.4275,
    y: GAME_H - 34,
    w: GAME_W * 0.145,
    h: 14,
    speed: 620,
  });
  const ballsRef = useRef<Ball[]>([
    { x: GAME_W / 2, y: GAME_H - 52, dx: 300, dy: -320, r: 9 },
  ]);
  const servingRef = useRef(0.95);
  const trailRef = useRef<{ x: number; y: number }[]>([]);
  const capsulesRef = useRef<Capsule[]>([]);
  const wideTimerRef = useRef(0);
  const floorShieldRef = useRef(false);
  const brokenCountRef = useRef(0);
  const bricksRef = useRef<Brick[]>([]);
  const scoreRef = useRef(0);
  const livesRef = useRef(STARTING_LIVES);
  const roomRef = useRef(1);
  const chain = useRef(0);
  const overRef = useRef(false);

  const basePaddleW = useCallback(
    (wide: boolean) => GAME_W * (wide ? 0.215 : 0.15),
    [GAME_W],
  );

  const previousWidth = useRef(GAME_W);
  useEffect(() => {
    const ratio = GAME_W / previousWidth.current;
    const paddle = paddleRef.current;
    paddle.x *= ratio;
    paddle.w = basePaddleW(wideTimerRef.current > 0);
    scaleBreakoutWidth(ballsRef.current, capsulesRef.current, bricksRef.current, ratio);
    previousWidth.current = GAME_W;
  }, [GAME_W, basePaddleW]);

  const createBricks = useCallback(
    (stage: number) => {
      const layout = brickRoom(stage);
      const bricks: Brick[] = [];
      const gap = Math.min(BRICK_GAP, GAME_W * 0.012);
      const totalGap = gap * (BRICK_COLS - 1);
      const brickW = Math.floor((GAME_W - 44 - totalGap) / BRICK_COLS);
      const brickH = 24;
      for (let r = 0; r < BRICK_ROWS; r++) {
        for (let c = 0; c < BRICK_COLS; c++) {
          const strength = Number(layout.rows[r][c]);
          if (!strength) continue;
          bricks.push({
            x: 22 + c * (brickW + gap),
            y: 44 + r * (brickH + BRICK_GAP),
            w: brickW,
            h: brickH,
            color: `hsl(${(r * 48 + c * 12) % 360} 90% 58%)`,
            status: strength,
          });
        }
      }
      bricksRef.current = bricks;
    },
    [GAME_W],
  );

  const parkBallOnPaddle = useCallback(() => {
    const p = paddleRef.current;
    const speed = Math.min(430, 305 + (roomRef.current - 1) * 18);
    ballsRef.current = [
      {
        x: p.x + p.w / 2,
        y: p.y - 10,
        dx: speed * 0.58 * (Math.random() > 0.5 ? 1 : -1),
        dy: -speed * 0.82,
        r: 9,
      },
    ];
    servingRef.current = 0.85;
    trailRef.current = [];
  }, []);

  const reset = useCallback(() => {
    roomRef.current = 1;
    setRoom(1);
    wideTimerRef.current = 0;
    floorShieldRef.current = false;
    brokenCountRef.current = 0;
    capsulesRef.current = [];
    const pw = basePaddleW(false);
    paddleRef.current = {
      x: (GAME_W - pw) / 2,
      y: GAME_H - 34,
      w: pw,
      h: 14,
      speed: 620,
    };
    scoreRef.current = 0;
    livesRef.current = STARTING_LIVES;
    chain.current = 0;
    overRef.current = false;
    submitted.current = false;
    createBricks(1);
    parkBallOnPaddle();
    setScore(0);
    setLives(STARTING_LIVES);
    setOver(false);
    scoreGame.resetMilestones();
  }, [GAME_W, basePaddleW, createBricks, parkBallOnPaddle, scoreGame]);

  useGameBoot(reset);

  useEffect(() => {
    if (over && !submitted.current) {
      submitted.current = true;
      void scoreGame.submitFinal(score, { level: room });
    }
  }, [over, room, score, scoreGame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!running) return;
      if (matchGameKey(e, "ArrowLeft") || e.key === "a") {
        keysRef.current.left = true;
        e.preventDefault();
      }
      if (matchGameKey(e, "ArrowRight") || e.key === "d") {
        keysRef.current.right = true;
        e.preventDefault();
      }
      if (matchGameKey(e, "Space") || matchGameKey(e, "ArrowUp")) {
        servingRef.current = 0;
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (matchGameKey(e, "ArrowLeft") || e.key === "a") keysRef.current.left = false;
      if (matchGameKey(e, "ArrowRight") || e.key === "d") keysRef.current.right = false;
    };
    const clearKeys = () => {
      keysRef.current.left = false;
      keysRef.current.right = false;
    };
    const cssToX = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      return ((clientX - rect.left) / Math.max(1, rect.width)) * GAME_W;
    };
    const onPointer = (e: PointerEvent) => {
      if (!running || overRef.current) return;
      const p = paddleRef.current;
      const x = cssToX(e.clientX);
      p.x = Math.max(0, Math.min(GAME_W - p.w, x - p.w / 2));
      if (e.type === "pointerdown" && servingRef.current > 0.15) {
        servingRef.current = 0.12;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearKeys);
    canvas.addEventListener("pointerdown", onPointer);
    canvas.addEventListener("pointermove", onPointer);
    return () => {
      clearKeys();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearKeys);
      canvas.removeEventListener("pointerdown", onPointer);
      canvas.removeEventListener("pointermove", onPointer);
    };
  }, [GAME_W, running]);

  const drawScene = useCallback(
    (dtUnits = 0) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!ctx) return;
      const fx = juiceRef.current;
      const bg = ctx.createLinearGradient(0, 0, 0, GAME_H);
      bg.addColorStop(0, "#1e1b4b");
      bg.addColorStop(1, "#0f172a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, GAME_W, GAME_H);

      ctx.save();
      fx.applyTransform(ctx);
      const paddle = paddleRef.current;
      if (floorShieldRef.current) {
        ctx.strokeStyle = "rgba(94, 234, 212, 0.78)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(8, GAME_H - 8);
        ctx.lineTo(GAME_W - 8, GAME_H - 8);
        ctx.stroke();
      }

      // Raket
      ctx.fillStyle = wideTimerRef.current > 0 ? "#38bdf8" : "#ef4444";
      ctx.beginPath();
      if (typeof ctx.roundRect === "function")
        ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 7);
      else ctx.rect(paddle.x, paddle.y, paddle.w, paddle.h);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.fillRect(paddle.x + 10, paddle.y + 2, Math.max(8, paddle.w - 20), 3);

      // Top izi
      for (const [i, pos] of trailRef.current.entries()) {
        ctx.fillStyle = `rgba(253, 224, 71, ${0.06 + i * 0.05})`;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 3 + i * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Toplar
      for (const ball of ballsRef.current) {
        ctx.beginPath();
        ctx.fillStyle = "#fff";
        ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Güç kapsülleri
      for (const cap of capsulesRef.current) {
        const badge =
          cap.kind === "wide"
            ? { bg: "#0284c7", icon: "↔" }
            : cap.kind === "shield"
              ? { bg: "#0d9488", icon: "🛡" }
              : { bg: "#d97706", icon: "✦" };
        ctx.fillStyle = badge.bg;
        ctx.beginPath();
        ctx.arc(cap.x, cap.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = canvasFont("bold 14px var(--font-nunito), sans-serif");
        ctx.textAlign = "center";
        ctx.fillText(badge.icon, cap.x, cap.y + 5);
      }

      // Tuğlalar
      for (const b of bricksRef.current) {
        if (!b.status) continue;
        ctx.fillStyle = "#070e26";
        ctx.fillRect(b.x + 2, b.y + 5, b.w, b.h);
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        if (b.status > 1) {
          ctx.strokeStyle = "#ffe3a1";
          ctx.lineWidth = 3;
          ctx.strokeRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6);
          ctx.fillStyle = "#fff3c8";
          ctx.fillRect(b.x + b.w / 2 - 7, b.y + 6, 3, b.h - 12);
          ctx.fillRect(b.x + b.w / 2 + 4, b.y + 6, 3, b.h - 12);
        }
        ctx.fillStyle = "rgba(16,19,56,0.28)";
        ctx.fillRect(b.x, b.y + b.h - 5, b.w, 5);
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.fillRect(b.x + 3, b.y + 3, b.w - 6, 4);
      }
      ctx.restore();

      if (dtUnits > 0) fx.update(dtUnits);
      fx.draw(ctx, GAME_W, GAME_H);
    },
    [GAME_W],
  );

  useEffect(() => {
    drawScene(0);
  }, [drawScene]);

  useGameLoop(running && !over, (dtUnits) => {
    const dt = (dtUnits * FRAME_MS) / 1000;
    const fx = juiceRef.current;
    const paddle = paddleRef.current;
    const keys = keysRef.current;

    if (wideTimerRef.current > 0) {
      wideTimerRef.current = Math.max(0, wideTimerRef.current - dt);
      const nextW = basePaddleW(wideTimerRef.current > 0);
      if (Math.abs(paddle.w - nextW) > 0.5) {
        const center = paddle.x + paddle.w / 2;
        paddle.w = nextW;
        paddle.x = Math.max(0, Math.min(GAME_W - paddle.w, center - paddle.w / 2));
      }
    }

    const move = paddle.speed * dt;
    if (keys.left) paddle.x = Math.max(0, paddle.x - move);
    if (keys.right) paddle.x = Math.min(GAME_W - paddle.w, paddle.x + move);

    if (servingRef.current > 0) {
      servingRef.current = Math.max(0, servingRef.current - dt);
      const main = ballsRef.current[0];
      if (main) {
        main.x = paddle.x + paddle.w / 2;
        main.y = paddle.y - main.r - 1;
      }
      if (servingRef.current === 0) playActionCue("launch", 1.1);
    } else {
      const lead = ballsRef.current[0];
      if (lead) {
        trailRef.current.push({ x: lead.x, y: lead.y });
        if (trailRef.current.length > 6) trailRef.current.shift();
      }

      for (let bi = ballsRef.current.length - 1; bi >= 0; bi--) {
        const ball = ballsRef.current[bi];
        ball.x += ball.dx * dt;
        ball.y += ball.dy * dt;

        if (ball.x < ball.r) {
          ball.x = ball.r;
          ball.dx = Math.abs(ball.dx);
          playActionCue("rail", 0.85);
        } else if (ball.x > GAME_W - ball.r) {
          ball.x = GAME_W - ball.r;
          ball.dx = -Math.abs(ball.dx);
          playActionCue("rail", 1.1);
        }
        if (ball.y < ball.r) {
          ball.y = ball.r;
          ball.dy = Math.abs(ball.dy);
          playActionCue("rail", 1.25);
        }

        // Yatay kilitlenmeyi önle
        if (Math.abs(ball.dy) < 145) {
          const spd = Math.hypot(ball.dx, ball.dy);
          ball.dy = (ball.dy < 0 ? -1 : 1) * 145;
          ball.dx = Math.sign(ball.dx || 1) * Math.sqrt(Math.max(100, spd * spd - 145 * 145));
        }

        if (
          ball.dy > 0 &&
          ball.y + ball.r >= paddle.y &&
          ball.y - ball.r <= paddle.y + paddle.h + 6 &&
          ball.x >= paddle.x - ball.r &&
          ball.x <= paddle.x + paddle.w + ball.r
        ) {
          const rel = Math.max(-0.95, Math.min(0.95, (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2)));
          const angle = rel * 1.04;
          const speed = Math.min(560, Math.hypot(ball.dx, ball.dy) * 1.015);
          ball.dx = Math.sin(angle) * speed;
          ball.dy = -Math.abs(Math.cos(angle) * speed);
          ball.y = paddle.y - ball.r - 1;
          chain.current = 0;
          playActionCue("paddle", 1 + 0.2 * Math.abs(rel));
          fx.haptic("tick");
          fx.burst(ball.x, paddle.y, "#fca5a5", 8);
        }

        for (const b of bricksRef.current) {
          if (!b.status) continue;
          if (
            ball.x + ball.r > b.x &&
            ball.x - ball.r < b.x + b.w &&
            ball.y + ball.r > b.y &&
            ball.y - ball.r < b.y + b.h
          ) {
            const fromLeft = Math.abs(ball.x + ball.r - b.x);
            const fromRight = Math.abs(b.x + b.w - (ball.x - ball.r));
            const fromTop = Math.abs(ball.y + ball.r - b.y);
            const fromBottom = Math.abs(b.y + b.h - (ball.y - ball.r));
            const m = Math.min(fromLeft, fromRight, fromTop, fromBottom);
            if (m === fromLeft || m === fromRight) {
              ball.dx *= -1;
              ball.x = m === fromLeft ? b.x - ball.r : b.x + b.w + ball.r;
            } else {
              ball.dy *= -1;
              ball.y = m === fromTop ? b.y - ball.r : b.y + b.h + ball.r;
            }
            const remaining = damageBrick(b);
            chain.current += 1;
            const multiple = Math.min(chain.current, 5);
            const points = remaining ? 5 : 10 * multiple;
            playActionCue("glassBrick", [1, 1.125, 1.25, 1.5, 1.875][multiple - 1]);
            fx.burst(b.x + b.w / 2, b.y + b.h / 2, b.color, 16);
            fx.popScore(
              b.x + b.w / 2,
              b.y + b.h / 2,
              multiple > 1 && !remaining ? `×${multiple} +${points}` : `+${points}`,
            );
            if (!remaining) {
              brokenCountRef.current += 1;
              if (brokenCountRef.current % 7 === 0 && capsulesRef.current.length < 2) {
                const kinds: CapsuleKind[] = ["wide", "shield", "multi"];
                capsulesRef.current.push({
                  x: b.x + b.w / 2,
                  y: b.y + b.h / 2,
                  kind: kinds[(brokenCountRef.current / 7) % kinds.length]!,
                });
              }
            }
            const previous = scoreRef.current;
            scoreRef.current += points;
            setScore(scoreRef.current);
            if (Math.floor(previous / 100) < Math.floor(scoreRef.current / 100)) {
              void scoreGame.checkMilestone(scoreRef.current);
            }
            break;
          }
        }

        if (ball.y + ball.r >= GAME_H - 8 && floorShieldRef.current && ball.dy > 0) {
          floorShieldRef.current = false;
          ball.dy = -Math.abs(ball.dy);
          ball.y = GAME_H - 10 - ball.r;
          playActionCue("barrier");
          fx.burst(ball.x, GAME_H - 10, "#5eead4", 14);
          fx.popScore(ball.x, GAME_H - 32, "Kalkan!", "#5eead4");
        } else if (ball.y - ball.r > GAME_H) {
          ballsRef.current.splice(bi, 1);
        }
      }

      if (ballsRef.current.length === 0) {
        livesRef.current -= 1;
        setLives(livesRef.current);
        chain.current = 0;
        fx.shakeScreen(10);
        fx.flashScreen(0.24);
        if (livesRef.current <= 0) {
          overRef.current = true;
          setOver(true);
          fx.haptic("fail");
          acelyaSounds.explode();
        } else {
          fx.haptic("hit");
          sounds.softWrong();
          parkBallOnPaddle();
        }
      }
    }

    capsulesRef.current = capsulesRef.current.filter((cap) => {
      cap.y += 175 * dt;
      if (
        cap.y + 13 >= paddle.y &&
        cap.y - 13 <= paddle.y + paddle.h &&
        cap.x >= paddle.x - 14 &&
        cap.x <= paddle.x + paddle.w + 14
      ) {
        sounds.star();
        fx.haptic("tick");
        if (cap.kind === "wide") {
          wideTimerRef.current = 12;
          const nextW = basePaddleW(true);
          const center = paddle.x + paddle.w / 2;
          paddle.w = nextW;
          paddle.x = Math.max(0, Math.min(GAME_W - nextW, center - nextW / 2));
          fx.popScore(cap.x, paddle.y - 18, "Geniş raket!", "#38bdf8");
        } else if (cap.kind === "shield") {
          floorShieldRef.current = true;
          fx.popScore(cap.x, paddle.y - 18, "Alt kalkan!", "#5eead4");
        } else if (ballsRef.current.length < 3) {
          const src = ballsRef.current[0];
          if (src) {
            ballsRef.current.push({
              x: src.x,
              y: src.y,
              dx: -src.dx || 240,
              dy: -Math.abs(src.dy),
              r: src.r,
            });
            servingRef.current = 0;
            fx.popScore(cap.x, paddle.y - 18, "Çift top!", "#fde047");
          }
        }
        return false;
      }
      return cap.y < GAME_H + 20;
    });

    if (!overRef.current && bricksRef.current.length > 0 && bricksRef.current.every((b) => b.status === 0)) {
      const clearedRoom = roomRef.current;
      scoreGame.reportLevel(clearedRoom);
      scoreRef.current += 150;
      setScore(scoreRef.current);
      if (livesRef.current < STARTING_LIVES) {
        livesRef.current += 1;
        setLives(livesRef.current);
      }
      roomRef.current = clearedRoom + 1;
      setRoom(roomRef.current);
      capsulesRef.current = [];
      createBricks(roomRef.current);
      parkBallOnPaddle();
      sounds.levelUp();
      fx.haptic("win");
      fx.flashScreen(0.28);
      fx.popScore(GAME_W / 2, GAME_H / 2, `${clearedRoom}. Salon Tamam! +150`, "#fde047");
    }

    drawScene(dtUnits);
  });

  return (
    <div className="game-panel canvas-game acelya-game fullscreen-game">
      <div ref={hudRef} className="gf-classic-hud acelya-hud">
        <ScoreHud
          score={score}
          selfHigh={scoreGame.selfHigh}
          rivalHigh={scoreGame.rivalHigh}
          rivalName={scoreGame.rivalName}
          playerName={scoreGame.playerName}
        />
        <p className="round-label">
          ♥ {lives} · {room}. salon · {brickRoom(room).name}
        </p>
        {!active && <p className="game-waiting">ℹ️ Başla&apos;ya basınca oyun başlar</p>}
      </div>
      <ClassicField width={GAME_W} height={GAME_H}>
        <canvas ref={canvasRef} width={GAME_W} height={GAME_H} className="game-canvas touch-canvas breakout-canvas" />
      </ClassicField>
      <GameTouchBar gameId="breakout" />
      {over && (
        <div className="game-over">
          <p>💥 Top düştü! Skor: {score}</p>
          <button type="button" className="btn-primary" onClick={reset}>
            Tekrar oyna
          </button>
        </div>
      )}
    </div>
  );
}
