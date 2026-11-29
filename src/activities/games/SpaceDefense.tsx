"use client";

import { useClassicWidth } from "./classics/useClassicField";
import { classicSteering } from "./classics/classicSteering";
import { GameTouchBar } from "@/components/GameTouchBar";
import { ClassicField } from "./classics/ClassicField";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { drawParticles, spawnBurst, updateParticles, type Particle } from "@/lib/particles";
import { createGameJuice } from "@/lib/gameJuice";
import { useGameActive, useGameBoot } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameLoop } from "@/hooks/useGameLoop";
import { sounds } from "@/lib/sounds";
import { randInt } from "@/lib/utils";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";
import { canvasFont } from "@/lib/canvasFont";

import { cometX } from "./classics/flight";

const GAME_SLUG = "uzay-savunma";

type Bullet = { x: number; y: number };
type Rock = {
  x: number;
  y: number;
  r: number;
  vy: number;
  hp: number;
  origin: number;
  kind: "normal" | "fast" | "big" | "comet";
};
type PowerUp = { x: number; y: number; kind: "life" | "rapid" | "shield" };

const H = 480;

export function SpaceDefense() {
  const active = useGameActive();
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const W = useClassicWidth(canvasRef, 320, H);
  const [score, setScore] = useState(0);
  const [, setLives] = useState(3);
  const [wave, setWave] = useState(1);
  const [over, setOver] = useState(false);
  const scoreGame = useGameScore(GAME_SLUG);
  const submitted = useRef(false);

  const shipX = useRef(0.5);
  const bullets = useRef<Bullet[]>([]);
  const rocks = useRef<Rock[]>([]);
  const powerUps = useRef<PowerUp[]>([]);
  const particles = useRef<Particle[]>([]);
  const juiceRef = useRef(createGameJuice());
  const stars = useRef<{ x: number; y: number; s: number }[]>([]);
  const frame = useRef(0);
  const spawnAcc = useRef(0);
  const waveAcc = useRef(0);
  const shootCd = useRef(0);
  const rapidUntil = useRef(0);
  const invUntil = useRef(0);
  const shieldActive = useRef(false);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const waveRef = useRef(1);
  const killsRef = useRef(0);
  const overRef = useRef(false);

  const reset = useCallback(() => {
    shipX.current = 0.5;
    scoreRef.current = 0;
    livesRef.current = 3;
    waveRef.current = 1;
    killsRef.current = 0;
    overRef.current = false;
    frame.current = 0;
    spawnAcc.current = 0;
    waveAcc.current = 0;
    shootCd.current = 0;
    invUntil.current = 0;
    shieldActive.current = false;
    bullets.current = [];
    rocks.current = [];
    powerUps.current = [];
    particles.current = [];
    rapidUntil.current = 0;
    stars.current = Array.from({ length: 50 }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: 0.4 + Math.random() * 2,
    }));
    setScore(0);
    setLives(3);
    setWave(1);
    setOver(false);
    submitted.current = false;
    scoreGame.resetMilestones();
  }, [scoreGame]);

  useGameBoot(reset);

  useEffect(() => {
    if (over && !submitted.current) {
      submitted.current = true;
      void scoreGame.submitFinal(score, { level: wave });
    }
  }, [over, score, wave, scoreGame]);

  const shoot = useEffectEvent(() => {
    if (!running || overRef.current) return;
    const cd = frame.current < rapidUntil.current ? 6 : 11;
    if (shootCd.current > 0) return;
    bullets.current.push({ x: shipX.current, y: 0.88 });
    bullets.current.push({ x: shipX.current - 0.04, y: 0.86 });
    bullets.current.push({ x: shipX.current + 0.04, y: 0.86 });
    sounds.shoot();
    shootCd.current = cd;
  });

  const steeringRef = useRef<ReturnType<typeof classicSteering> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!running || !canvas || over) return;

    const setFromClientX = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      shipX.current = Math.max(0.1, Math.min(0.9, (clientX - rect.left) / Math.max(1, rect.width)));
    };
    const onPointerDown = (e: PointerEvent) => {
      e.preventDefault();
      setFromClientX(e.clientX);
      shoot();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.buttons === 0) {
        setFromClientX(e.clientX);
        return;
      }
      if (e.buttons > 0 || e.pointerType !== "mouse") setFromClientX(e.clientX);
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    const controls = classicSteering(shoot);
    steeringRef.current = controls;

    return () => {
      controls.dispose();
      steeringRef.current = null;
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
    };
  }, [running, over]);

  useGameLoop(running && !over, (dt) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx || overRef.current) return;
    const fx = juiceRef.current;

    if (steeringRef.current) {
      shipX.current = steeringRef.current.move(shipX.current, 0.1, dt);
    }
    frame.current += dt;
    if (shootCd.current > 0) shootCd.current = Math.max(0, shootCd.current - dt);

    const spawnRate = Math.max(22, 50 - waveRef.current * 3);
    spawnAcc.current += dt;
    if (spawnAcc.current >= spawnRate) {
      spawnAcc.current -= spawnRate;
      const roll = Math.random();
      const kind: Rock["kind"] =
        waveRef.current >= 2 && killsRef.current % 5 === 4 && roll > 0.55
          ? "comet"
          : roll > 0.9
            ? "big"
            : roll > 0.7
              ? "fast"
              : "normal";
      const x = 0.1 + Math.random() * 0.8;
      rocks.current.push({
        x,
        origin: x,
        y: -0.05,
        r: kind === "big" ? 22 : kind === "fast" ? 12 : 14 + randInt(0, 6),
        vy: (kind === "fast" ? 0.0068 : 0.0048) + waveRef.current * 0.00035,
        hp: kind === "big" ? 3 : 1,
        kind,
      });
    }

    waveAcc.current += dt;
    if (waveAcc.current >= 400) {
      waveAcc.current -= 400;
      waveRef.current += 1;
      setWave(waveRef.current);
      scoreGame.reportLevel(waveRef.current);
      sounds.levelUp();
      fx.popScore(W / 2, H * 0.35, `Dalga ${waveRef.current}!`, "#67e8f9");
    }

    stars.current.forEach((st) => {
      st.y += 0.0015 * st.s * dt;
      if (st.y > 1) st.y = 0;
    });

    bullets.current = bullets.current
      .map((b) => ({ ...b, y: b.y - 0.028 * dt }))
      .filter((b) => b.y > -0.05);

    rocks.current = rocks.current.filter((rock) => {
      rock.y += rock.vy * dt;
      if (rock.kind === "comet") rock.x = cometX(rock.origin, rock.y);
      let destroyed = false;
      bullets.current = bullets.current.filter((b) => {
        const dx = (b.x - rock.x) * W;
        const dy = (b.y - rock.y) * H;
        if (Math.hypot(dx, dy) < rock.r + 7) {
          rock.hp -= 1;
          if (rock.hp <= 0) destroyed = true;
          return false;
        }
        return true;
      });
      if (destroyed) {
        const rx = rock.x * W;
        const ry = rock.y * H;
        spawnBurst(particles.current, rx, ry, rock.kind === "big" ? 20 : 10, [
          "#f97316",
          "#fde047",
          "#fff",
        ]);
        const pts = rock.kind === "big" ? 40 : rock.kind === "comet" ? 30 : rock.kind === "fast" ? 20 : 15;
        fx.burst(rx, ry, "#f97316", rock.kind === "big" ? 22 : 14);
        fx.popScore(rx, ry - 12, `+${pts}`);
        if (rock.kind === "big") fx.shakeScreen(4);
        fx.haptic("tick");
        sounds.explode();
        scoreRef.current += pts;
        killsRef.current += 1;
        setScore(scoreRef.current);
        void scoreGame.checkMilestone(scoreRef.current);
        if (rock.kind === "comet" || killsRef.current % 10 === 0) {
          const roll = Math.random();
          powerUps.current.push({
            x: rock.x,
            y: rock.y,
            kind:
              rock.kind === "comet"
                ? "rapid"
                : roll > 0.65
                  ? "shield"
                  : roll > 0.3
                    ? "rapid"
                    : "life",
          });
        }
        return false;
      }

      const sx = shipX.current * W;
      const sy = H - 48;
      if (frame.current >= invUntil.current && Math.hypot(sx - rock.x * W, sy - rock.y * H) < rock.r + 18) {
        if (shieldActive.current) {
          shieldActive.current = false;
          invUntil.current = frame.current + 35;
          sounds.pop();
          fx.haptic("tick");
          fx.burst(sx, sy, "#67e8f9", 16);
          return false;
        }
        invUntil.current = frame.current + 70;
        sounds.wrong();
        fx.shakeScreen(8);
        fx.flashScreen(0.28);
        spawnBurst(particles.current, sx, sy, 12, ["#ef4444", "#fca5a5"]);
        livesRef.current -= 1;
        setLives(livesRef.current);
        if (livesRef.current <= 0) {
          overRef.current = true;
          setOver(true);
          fx.haptic("fail");
          sounds.gameOver();
        } else {
          fx.haptic("hit");
        }
        return false;
      }
      return rock.y < 1.15;
    });

    powerUps.current = powerUps.current.filter((pu) => {
      pu.y += 0.0042 * dt;
      if (Math.hypot(shipX.current - pu.x, 0.88 - pu.y) < 0.09) {
        fx.haptic("tick");
        if (pu.kind === "life") {
          livesRef.current = Math.min(5, livesRef.current + 1);
          setLives(livesRef.current);
          sounds.star();
          fx.popScore(pu.x * W, pu.y * H, "💖 +1 Can", "#fb7185");
        } else if (pu.kind === "shield") {
          shieldActive.current = true;
          sounds.star();
          fx.popScore(pu.x * W, pu.y * H, "🛡️ Kalkan", "#67e8f9");
        } else {
          rapidUntil.current = frame.current + 210;
          sounds.boost();
          fx.popScore(pu.x * W, pu.y * H, "⚡ Hızlı Ateş!", "#fde047");
        }
        return false;
      }
      return pu.y < 1.02;
    });

    updateParticles(particles.current, dt);

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#030712");
    grad.addColorStop(0.4, "#1e1b4b");
    grad.addColorStop(1, "#312e81");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#fff";
    stars.current.forEach((st) => {
      ctx.globalAlpha = 0.3 + st.s * 0.25;
      ctx.beginPath();
      ctx.arc(st.x * W, st.y * H, st.s, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    rocks.current.forEach((rock) => {
      const rx = rock.x * W;
      const ry = rock.y * H;
      if (rock.kind === "comet") {
        ctx.fillStyle = "#7be5f4aa";
        ctx.beginPath();
        ctx.moveTo(rx - rock.r, ry);
        ctx.lineTo(cometX(rock.origin, rock.y - 0.08) * W, ry - 33);
        ctx.lineTo(rx + rock.r, ry);
        ctx.fill();
      }
      ctx.fillStyle =
        rock.kind === "comet"
          ? "#b9f4f1"
          : rock.kind === "big"
            ? "#dc2626"
            : rock.kind === "fast"
              ? "#a855f7"
              : "#f97316";
      ctx.beginPath();
      ctx.arc(rx, ry, rock.r, 0, Math.PI * 2);
      ctx.fill();
      if (rock.hp > 1) {
        ctx.fillStyle = "#fff";
        ctx.font = canvasFont("bold 12px var(--font-nunito), sans-serif");
        ctx.textAlign = "center";
        ctx.fillText(String(rock.hp), rx, ry + 4);
      }
    });

    powerUps.current.forEach((pu) => {
      ctx.font = "22px serif";
      ctx.textAlign = "center";
      ctx.fillText(pu.kind === "life" ? "💖" : pu.kind === "shield" ? "🛡️" : "⚡", pu.x * W, pu.y * H);
    });

    drawParticles(ctx, particles.current);
    fx.update(dt);
    fx.draw(ctx, W, H);

    ctx.fillStyle = "#fde047";
    bullets.current.forEach((b) => {
      ctx.beginPath();
      ctx.ellipse(b.x * W, b.y * H, 3, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    const sx = shipX.current * W;
    if (shieldActive.current) {
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, H - 42, 24, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (frame.current < rapidUntil.current) {
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, H - 42, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
    // E2E fillText("🚀", x, y) konum ölçümü korunur.
    ctx.font = "34px serif";
    ctx.textAlign = "center";
    ctx.fillText("🚀", sx, H - 32);

    ctx.fillStyle = "#e0e7ff";
    ctx.font = canvasFont("bold 13px var(--font-nunito), sans-serif");
    ctx.textAlign = "left";
    ctx.fillText(`⭐ ${scoreRef.current}`, 10, 20);
    ctx.fillText(`Dalga ${waveRef.current}`, 10, 38);
    ctx.fillText("❤️".repeat(Math.max(0, livesRef.current)), 10, 56);
    if (frame.current < rapidUntil.current) {
      ctx.fillStyle = "#fde047";
      ctx.textAlign = "right";
      ctx.fillText("⚡ Hızlı ateş!", W - 10, 20);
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
        <p className="round-label">Kaydır + dokun · Dalga dalga meteor · ⚡💗 güç topla!</p>
        {!active && <p className="game-waiting">ℹ️ Başla&apos;ya basınca savaş başlar</p>}
      </div>
      <ClassicField width={W} height={H}>
        <canvas ref={canvasRef} width={W} height={H} className="game-canvas touch-canvas space-canvas" />
      </ClassicField>
      <GameTouchBar gameId="klasik-atis" />
      {over && (
        <div className="game-over">
          <p>🌟 Dalga {wave} · Puan: {score}</p>
          <button type="button" className="btn-primary" onClick={reset}>
            Tekrar oyna
          </button>
        </div>
      )}
    </div>
  );
}
