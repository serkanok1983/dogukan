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
import { decay, useGameLoop } from "@/hooks/useGameLoop";
import { useActivityStats } from "@/hooks/useProgress";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";
import { GameTouchBar } from "@/components/GameTouchBar";
import { useCanvasFit } from "@/hooks/useCanvasFit";
import { canvasFont } from "@/lib/canvasFont";
import { speak } from "@/lib/speech";

import { racketReturn } from "./classics/racket";

const GAME_SLUG = "pong";
const GAME_H = 400;
const MAX_SCORE = 20;
const PADDLE_H = 84;
const PADDLE_W = 12;

/** Maç sonu satırı: kazanınca kutlar, aksi halde nötr (korkutucu imge yok). */
function endLine(playerScore: number): string {
  return playerScore >= MAX_SCORE ? "Kazandın!" : `Maç bitti! ${playerScore} sayı aldın.`;
}

export function Pong() {
  const active = useGameActive();
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const GAME_W = useClassicWidth(canvasRef, 800, GAME_H);
  const starsRef = useRef<HTMLCanvasElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const juiceRef = useRef(createGameJuice());
  useCanvasFit(canvasRef, GAME_W, GAME_H, { hudRef, minWidth: 280, dpr: "auto" });
  const [playerScore, setPlayerScore] = useState(0);
  const [computerScore, setComputerScore] = useState(0);
  const [ballSpeed, setBallSpeed] = useState(3.4);
  const [ended, setEnded] = useState(false);
  const scoreGame = useGameScore(GAME_SLUG);
  const ease = useActivityStats(GAME_SLUG)?.ease ?? 0.7;
  const submitted = useRef(false);

  const state = useRef({
    playerY: GAME_H / 2 - PADDLE_H / 2,
    computerY: GAME_H / 2 - PADDLE_H / 2,
    ballX: GAME_W / 2,
    ballY: GAME_H / 2,
    ballDX: 3.4,
    ballDY: 2.1,
    ballSpeed: 3.4,
    playerScore: 0,
    computerScore: 0,
    rally: 0,
    up: false,
    down: false,
    prevTotal: 0,
    prevPaddle: GAME_H / 2 - PADDLE_H / 2,
    spin: 0,
    spinGlow: 0,
    trail: [] as { x: number; y: number }[],
    ended: false,
  });

  const previousWidth = useRef(GAME_W);
  useEffect(() => {
    state.current.ballX *= GAME_W / previousWidth.current;
    previousWidth.current = GAME_W;
  }, [GAME_W]);

  const resetBall = useCallback(
    (towardsPlayer = false) => {
      const s = state.current;
      s.prevPaddle = s.playerY;
      s.spin = 0;
      s.spinGlow = 0;
      s.rally = 0;
      s.trail = [];
      s.ballX = GAME_W / 2;
      s.ballY = GAME_H / 2;
      const dir = towardsPlayer ? -1 : 1;
      s.ballDX = s.ballSpeed * dir;
      s.ballDY = s.ballSpeed * (0.45 + Math.random() * 0.35) * (Math.random() > 0.5 ? 1 : -1);
    },
    [GAME_W],
  );

  const drawCourt = useCallback(
    (dt = 0) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!ctx) return;
      const s = state.current;
      const fx = juiceRef.current;

      ctx.clearRect(0, 0, GAME_W, GAME_H);
      const court = ctx.createLinearGradient(0, 0, GAME_W, GAME_H);
      court.addColorStop(0, "rgba(15, 23, 42, 0.78)");
      court.addColorStop(0.5, "rgba(30, 41, 59, 0.68)");
      court.addColorStop(1, "rgba(15, 23, 42, 0.78)");
      ctx.fillStyle = court;
      ctx.fillRect(0, 0, GAME_W, GAME_H);

      // Orta çizgi ve daire
      ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(GAME_W / 2, 12);
      ctx.lineTo(GAME_W / 2, GAME_H - 12);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(GAME_W / 2, GAME_H / 2, 46, 0, Math.PI * 2);
      ctx.stroke();

      // Saha skor göstergesi
      ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
      ctx.font = canvasFont("bold 64px var(--font-nunito), sans-serif");
      ctx.textAlign = "center";
      ctx.fillText(String(s.playerScore), GAME_W * 0.34, 82);
      ctx.fillText(String(s.computerScore), GAME_W * 0.66, 82);

      ctx.save();
      fx.applyTransform(ctx);

      // Oyuncu ve rakip raketleri
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(6, s.playerY, PADDLE_W, PADDLE_H);
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(9, s.playerY + 6, 3, PADDLE_H - 12);

      ctx.fillStyle = "#a78bfa";
      ctx.fillRect(GAME_W - PADDLE_W - 6, s.computerY, PADDLE_W, PADDLE_H);
      ctx.fillStyle = "#ede9fe";
      ctx.fillRect(GAME_W - 12, s.computerY + 6, 3, PADDLE_H - 12);

      // Top izi
      for (const [i, tr] of s.trail.entries()) {
        ctx.fillStyle = s.spinGlow
          ? `rgba(116, 237, 202, ${0.06 + i * 0.05})`
          : `rgba(255, 255, 255, ${0.05 + i * 0.045})`;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 3 + i * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.beginPath();
      ctx.fillStyle = s.spinGlow ? "#74edca" : "#ffffff";
      ctx.arc(s.ballX, s.ballY, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (dt > 0) fx.update(dt);
      fx.draw(ctx, GAME_W, GAME_H);
    },
    [GAME_W],
  );

  const reset = useCallback(() => {
    const s = state.current;
    s.playerY = GAME_H / 2 - PADDLE_H / 2;
    s.computerY = GAME_H / 2 - PADDLE_H / 2;
    s.ballSpeed = 3.4;
    s.prevTotal = 0;
    s.ended = false;
    submitted.current = false;
    resetBall(false);
    s.playerScore = 0;
    s.computerScore = 0;
    setPlayerScore(0);
    setComputerScore(0);
    setBallSpeed(3.4);
    setEnded(false);
    scoreGame.resetMilestones();
    drawCourt(0);
  }, [drawCourt, resetBall, scoreGame]);

  useGameBoot(reset);

  useEffect(() => {
    const stars = starsRef.current;
    if (!stars || !running) return;
    const ctx = stars.getContext("2d");
    if (!ctx) return;
    const sync = () => {
      stars.width = window.innerWidth;
      stars.height = window.innerHeight;
    };
    sync();
    const dots = Array.from({ length: 70 }, () => ({
      x: Math.random() * stars.width,
      y: Math.random() * stars.height,
      s: Math.random() * 1.5 + 0.3,
      sp: Math.random() + 0.4,
    }));
    let raf = 0;
    const anim = () => {
      ctx.clearRect(0, 0, stars.width, stars.height);
      ctx.fillStyle = "#fff";
      for (const d of dots) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.s, 0, Math.PI * 2);
        ctx.fill();
        d.y += d.sp;
        if (d.y > stars.height) d.y = 0;
      }
      raf = requestAnimationFrame(anim);
    };
    anim();
    window.addEventListener("resize", sync);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", sync);
    };
  }, [running]);

  useEffect(() => {
    if (ended && !submitted.current) {
      submitted.current = true;
      void scoreGame.submitFinal(playerScore);
      speak(endLine(playerScore));
    }
  }, [ended, playerScore, scoreGame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (matchGameKey(e, "ArrowUp") || e.key === "w") {
        state.current.up = true;
        e.preventDefault();
      }
      if (matchGameKey(e, "ArrowDown") || e.key === "s") {
        state.current.down = true;
        e.preventDefault();
      }
      if (matchGameKey(e, "Space")) {
        e.preventDefault();
        const s = state.current;
        if (!s.ended && s.ballSpeed < 9.5) {
          const next = Math.min(s.ballSpeed * 1.08, 9.5);
          const ratio = next / s.ballSpeed;
          s.ballSpeed = next;
          s.ballDX *= ratio;
          s.ballDY *= ratio;
          setBallSpeed(next);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (matchGameKey(e, "ArrowUp") || e.key === "w") state.current.up = false;
      if (matchGameKey(e, "ArrowDown") || e.key === "s") state.current.down = false;
    };
    const clearKeys = () => {
      state.current.up = false;
      state.current.down = false;
    };

    const cssToY = (clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return ((clientY - rect.top) / Math.max(1, rect.height)) * GAME_H;
    };
    const onPointer = (e: PointerEvent) => {
      if (!running || state.current.ended) return;
      const y = cssToY(e.clientY);
      state.current.playerY = Math.max(0, Math.min(GAME_H - PADDLE_H, y - PADDLE_H / 2));
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearKeys);
    canvas.addEventListener("pointerdown", onPointer);
    canvas.addEventListener("pointermove", onPointer);
    return () => {
      clearKeys();
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearKeys);
      canvas.removeEventListener("pointerdown", onPointer);
      canvas.removeEventListener("pointermove", onPointer);
    };
  }, [running]);

  useEffect(() => {
    drawCourt(0);
  }, [drawCourt]);

  useGameLoop(running && !ended, (dt) => {
    const s = state.current;
    if (s.ended) return;
    const fx = juiceRef.current;

    if (s.up && s.playerY > 0) s.playerY = Math.max(0, s.playerY - 7.8 * dt);
    if (s.down && s.playerY < GAME_H - PADDLE_H)
      s.playerY = Math.min(GAME_H - PADDLE_H, s.playerY + 7.8 * dt);

    // Uyarlanabilir rakip hızı: top yaklaşırken takip eder, çocuk şut açısıyla geçebilir.
    const cpuSpeed = (3.4 + ease * 2.1) * dt;
    const targetY = s.ballDX > 0 ? s.ballY : GAME_H / 2;
    if (s.computerY + PADDLE_H / 2 < targetY - 18) s.computerY += cpuSpeed;
    else if (s.computerY + PADDLE_H / 2 > targetY + 18) s.computerY -= cpuSpeed;
    s.computerY = Math.max(0, Math.min(GAME_H - PADDLE_H, s.computerY));

    const prevDelta = (s.playerY - s.prevPaddle) / Math.max(0.25, dt);
    s.spin = s.spin * decay(0.72, dt) + prevDelta * 0.28;
    s.prevPaddle = s.playerY;
    s.spinGlow = Math.max(0, s.spinGlow - dt);

    s.trail.push({ x: s.ballX, y: s.ballY });
    if (s.trail.length > 7) s.trail.shift();

    s.ballX += s.ballDX * Math.min(1.45, GAME_W / 800) * dt;
    s.ballY += s.ballDY * dt;
    if (s.ballY < 8) {
      s.ballY = 8;
      s.ballDY = Math.abs(s.ballDY);
    } else if (s.ballY > GAME_H - 8) {
      s.ballY = GAME_H - 8;
      s.ballDY = -Math.abs(s.ballDY);
    }

    const pRight = 6 + PADDLE_W;
    if (
      s.ballDX < 0 &&
      s.ballX - 8 <= pRight &&
      s.ballX >= 2 &&
      s.ballY >= s.playerY - 6 &&
      s.ballY <= s.playerY + PADDLE_H + 6
    ) {
      const hit = racketReturn(
        s.ballY,
        s.playerY,
        PADDLE_H,
        s.spin,
        Math.min(9.5, Math.hypot(s.ballDX, s.ballDY) * 1.02),
      );
      s.ballDX = hit.dx;
      s.ballDY = hit.dy;
      s.ballX = pRight + 8;
      s.rally += 1;
      if (Math.abs(hit.spin) > 0.4) {
        s.spinGlow = 24;
        fx.popScore(72, s.ballY, "Falso!", "#5eead4");
      } else if (s.rally >= 4 && s.rally % 4 === 0) {
        fx.popScore(72, s.ballY - 12, `Seri ×${s.rally}`, "#fde047");
      }
      acelyaSounds.hit();
      fx.haptic("tick");
      fx.burst(s.ballX, s.ballY, "#5eead4", 10);
      fx.shakeScreen(2.5);
    }

    const cLeft = GAME_W - PADDLE_W - 6;
    if (
      s.ballDX > 0 &&
      s.ballX + 8 >= cLeft &&
      s.ballX <= GAME_W - 2 &&
      s.ballY >= s.computerY - 6 &&
      s.ballY <= s.computerY + PADDLE_H + 6
    ) {
      const rel = (s.ballY - (s.computerY + PADDLE_H / 2)) / (PADDLE_H / 2);
      const speed = Math.hypot(s.ballDX, s.ballDY);
      const ang = rel * 0.72;
      s.ballDX = -Math.abs(Math.cos(ang) * speed);
      s.ballDY = Math.sin(ang) * speed;
      s.ballX = cLeft - 8;
      acelyaSounds.hit();
      fx.burst(s.ballX, s.ballY, "#a78bfa", 8);
    }

    if (s.ballX < -10) {
      s.computerScore++;
      setComputerScore(s.computerScore);
      sounds.softWrong();
      resetBall(false);
    }
    if (s.ballX > GAME_W + 10) {
      s.playerScore++;
      setPlayerScore(s.playerScore);
      sounds.coin();
      fx.haptic("hit");
      fx.popScore(GAME_W - 90, GAME_H / 2, "+1 Sayı!", "#fde047");
      resetBall(true);
    }

    const total = s.playerScore + s.computerScore;
    if (total > s.prevTotal) {
      s.prevTotal = total;
      if (total > 0 && total % 5 === 0 && s.ballSpeed < 9.5) {
        const next = Math.min(s.ballSpeed * 1.08, 9.5);
        const ratio = next / s.ballSpeed;
        s.ballSpeed = next;
        s.ballDX *= ratio;
        s.ballDY *= ratio;
        setBallSpeed(next);
      }
      void scoreGame.checkMilestone(s.playerScore);
    }

    if (s.playerScore >= MAX_SCORE || s.computerScore >= MAX_SCORE) {
      s.ended = true;
      if (s.playerScore >= MAX_SCORE) {
        sounds.win();
        fx.haptic("win");
      }
      fx.shakeScreen(10);
      fx.flashScreen(0.22);
      setEnded(true);
      void scoreGame.submitFinal(s.playerScore);
    }

    drawCourt(dt);
  });

  return (
    <div className="game-panel canvas-game acelya-game pong-game fullscreen-game">
      <canvas ref={starsRef} className="pong-stars" aria-hidden />
      <div ref={hudRef} className="gf-classic-hud acelya-hud">
        <ScoreHud
          score={playerScore}
          selfHigh={scoreGame.selfHigh}
          rivalHigh={scoreGame.rivalHigh}
          rivalName={scoreGame.rivalName}
          playerName={scoreGame.playerName}
        />
        <p className="round-label">
          Sen: {playerScore} | Bilgisayar: {computerScore} · Hız: {ballSpeed.toFixed(2)}x
        </p>
        {!active && <p className="game-waiting">ℹ️ Başla&apos;ya basınca maç başlar</p>}
      </div>
      <ClassicField width={GAME_W} height={GAME_H}>
        <canvas ref={canvasRef} width={GAME_W} height={GAME_H} className="game-canvas touch-canvas pong-canvas" />
      </ClassicField>
      <GameTouchBar gameId="pong" />
      {ended && (
        <div className="game-over">
          <p>
            {playerScore >= MAX_SCORE ? "🎉" : "🏓"} {endLine(playerScore)}
          </p>
          <button type="button" className="btn-primary" onClick={reset}>
            Tekrar oyna
          </button>
        </div>
      )}
    </div>
  );
}
