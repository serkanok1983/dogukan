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
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";
import { canvasFont } from "@/lib/canvasFont";
import { formation, FLEETS } from "./classics/flight";

const GAME_SLUG = "uzayli-istilasi";

type Alien = { x: number; y: number; alive: boolean; type: number };
type Bullet = { x: number; y: number; vy: number; fromPlayer?: boolean };
type Shield = { x: number; y: number; health: number };
type Ufo = { x: number; dir: 1 | -1 } | null;

const H = 500;
const ROWS = 3;

function createShields(): Shield[] {
  const shields: Shield[] = [];
  for (let i = 0; i < 3; i++) {
    shields.push({ x: 0.22 + i * 0.28, y: 0.7, health: 6 });
  }
  return shields;
}

export function AlienInvasion() {
  const active = useGameActive();
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const W = useClassicWidth(canvasRef, 340, H);
  const [score, setScore] = useState(0);
  const [, setLives] = useState(3);
  const [done, setDone] = useState(false);
  const scoreGame = useGameScore(GAME_SLUG);
  const submitted = useRef(false);

  const playerX = useRef(0.5);
  const aliens = useRef<Alien[]>([]);
  const bullets = useRef<Bullet[]>([]);
  const shields = useRef<Shield[]>([]);
  const ufoRef = useRef<Ufo>(null);
  const particles = useRef<Particle[]>([]);
  const juiceRef = useRef(createGameJuice());
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const frame = useRef(0);
  const invUntil = useRef(0);
  const interWaveRef = useRef(0);
  const alienShotAcc = useRef(0);
  const ufoAcc = useRef(0);
  const overRef = useRef(false);
  const alienDir = useRef(1);
  const alienSpeed = useRef(0.0028);
  const shootCooldown = useRef(0);
  const waveNumberRef = useRef(1);
  const fleet = useRef(0);

  const reset = useCallback(() => {
    playerX.current = 0.5;
    fleet.current = 0;
    waveNumberRef.current = 1;
    aliens.current = formation(0);
    bullets.current = [];
    shields.current = createShields();
    ufoRef.current = null;
    particles.current = [];
    scoreRef.current = 0;
    livesRef.current = 3;
    frame.current = 0;
    invUntil.current = 0;
    interWaveRef.current = 0;
    alienShotAcc.current = 0;
    ufoAcc.current = 0;
    overRef.current = false;
    alienDir.current = 1;
    alienSpeed.current = 0.0028;
    shootCooldown.current = 0;
    setScore(0);
    setLives(3);
    setDone(false);
    submitted.current = false;
    scoreGame.resetMilestones();
  }, [scoreGame]);

  useGameBoot(reset);

  useEffect(() => {
    if (done && !submitted.current) {
      submitted.current = true;
      void scoreGame.submitFinal(score, { level: waveNumberRef.current });
    }
  }, [done, score, scoreGame]);

  const shoot = useEffectEvent(() => {
    if (!running || overRef.current || done || interWaveRef.current > 0) return;
    if (shootCooldown.current > 0) return;
    sounds.shoot();
    bullets.current.push({
      x: playerX.current,
      y: 0.84,
      vy: -0.022,
      fromPlayer: true,
    });
    shootCooldown.current = 12;
  });

  const steeringRef = useRef<ReturnType<typeof classicSteering> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!running || !canvas || done) return;

    const setFromClientX = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      playerX.current = Math.max(0.04, Math.min(0.96, (clientX - rect.left) / Math.max(1, rect.width)));
    };
    const onPointerDown = (e: PointerEvent) => {
      e.preventDefault();
      setFromClientX(e.clientX);
      shoot();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!running || overRef.current || done) return;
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
  }, [running, done]);

  useGameLoop(running && !done, (dt) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx || overRef.current) return;
    const fx = juiceRef.current;

    if (steeringRef.current) {
      playerX.current = steeringRef.current.move(playerX.current, 0.04, dt);
    }
    frame.current += dt;
    if (shootCooldown.current > 0) shootCooldown.current = Math.max(0, shootCooldown.current - dt);

    if (interWaveRef.current > 0) {
      interWaveRef.current = Math.max(0, interWaveRef.current - dt);
      if (interWaveRef.current === 0) {
        const nextIdx = (fleet.current + 1) % FLEETS.length;
        fleet.current = nextIdx;
        waveNumberRef.current += 1;
        aliens.current = formation(nextIdx);
        bullets.current = [];
        alienDir.current = 1;
        alienSpeed.current = Math.min(0.0052, 0.0028 + (waveNumberRef.current - 1) * 0.00035);
        shields.current = createShields();
      }
    } else {
      // Bonus UFO
      ufoAcc.current += dt;
      if (!ufoRef.current && ufoAcc.current >= 460) {
        ufoAcc.current = 0;
        const dir: 1 | -1 = Math.random() > 0.5 ? 1 : -1;
        ufoRef.current = { x: dir === 1 ? -0.06 : 1.06, dir };
      }
      if (ufoRef.current) {
        ufoRef.current.x += ufoRef.current.dir * 0.0034 * dt;
        if (ufoRef.current.x < -0.1 || ufoRef.current.x > 1.1) ufoRef.current = null;
      }

      // Uzaylı hareketi
      const alive = aliens.current.filter((a) => a.alive);
      const paceBoost = 1 + (1 - alive.length / 21) * 0.65;
      let hitEdge = false;
      alive.forEach((a) => {
        a.x += alienDir.current * alienSpeed.current * paceBoost * dt;
        if (a.x > 0.92 || a.x < 0.04) hitEdge = true;
      });

      if (hitEdge) {
        alienDir.current *= -1;
        alienSpeed.current = Math.min(0.0065, alienSpeed.current + 0.0003);
        aliens.current.forEach((a) => {
          if (a.alive) {
            a.x = Math.max(0.04, Math.min(0.92, a.x));
            a.y += 0.026;
          }
          if (a.alive && a.y >= 0.78) {
            overRef.current = true;
            setDone(true);
            fx.haptic("fail");
            sounds.gameOver();
          }
        });
      }

      alienShotAcc.current += dt;
      if (alive.length > 0 && alienShotAcc.current >= 42) {
        alienShotAcc.current = 0;
        if (Math.random() < 0.36) {
          const shooter = alive[Math.floor(Math.random() * alive.length)];
          bullets.current.push({ x: shooter.x, y: shooter.y + 0.04, vy: 0.013 });
        }
      }

      bullets.current = bullets.current.filter((b) => {
        b.y += b.vy * dt;
        const bx = b.x * W;
        const by = b.y * H;

        if (b.fromPlayer) {
          if (ufoRef.current && Math.hypot(bx - ufoRef.current.x * W, by - 42) < 24) {
            const ux = ufoRef.current.x * W;
            ufoRef.current = null;
            sounds.star();
            fx.haptic("hit");
            fx.burst(ux, 42, "#fde047", 20);
            fx.popScore(ux, 34, "+60 BONUS!", "#fde047");
            scoreRef.current += 60;
            setScore(scoreRef.current);
            void scoreGame.checkMilestone(scoreRef.current);
            return false;
          }
          for (const a of aliens.current) {
            if (!a.alive) continue;
            const ax = a.x * W;
            const ay = a.y * H;
            if (Math.hypot(bx - ax, by - ay) < 25) {
              a.alive = false;
              sounds.explode();
              fx.haptic("tick");
              spawnBurst(particles.current, bx, by, 14, ["#a855f7", "#c084fc", "#fff"]);
              fx.burst(bx, by, "#a855f7", 16);
              const pts = 10 + (ROWS - a.type) * 5;
              scoreRef.current += pts;
              setScore(scoreRef.current);
              void scoreGame.checkMilestone(scoreRef.current);
              fx.popScore(bx, by - 16, `+${pts}`);
              if (aliens.current.every((aa) => !aa.alive)) {
                scoreRef.current += 100;
                setScore(scoreRef.current);
                scoreGame.reportLevel(waveNumberRef.current);
                sounds.levelUp();
                fx.haptic("win");
                fx.flashScreen(0.25);
                fx.popScore(W / 2, H / 2, "FİLO GEÇİLDİ! +100", "#fde047");
                interWaveRef.current = 70;
              }
              return false;
            }
          }
          for (const s of shields.current) {
            if (s.health <= 0) continue;
            if (Math.abs(bx - s.x * W) < 26 && Math.abs(by - s.y * H) < 14) {
              s.health -= 1;
              spawnBurst(particles.current, bx, by, 4, ["#93c5fd", "#fff"]);
              return false;
            }
          }
        } else {
          const px = playerX.current * W;
          const py = H * 0.86;
          if (frame.current >= invUntil.current && Math.hypot(bx - px, by - py) < 20) {
            livesRef.current = Math.max(0, livesRef.current - 1);
            invUntil.current = frame.current + 75;
            setLives(livesRef.current);
            fx.shakeScreen(10);
            fx.flashScreen(0.35);
            spawnBurst(particles.current, px, py, 16, ["#ef4444", "#f97316"]);
            sounds.explode();
            if (livesRef.current <= 0) {
              overRef.current = true;
              setDone(true);
              fx.haptic("fail");
              sounds.gameOver();
            } else {
              fx.haptic("hit");
            }
            return false;
          }
          for (const s of shields.current) {
            if (s.health <= 0) continue;
            if (Math.abs(bx - s.x * W) < 28 && Math.abs(by - s.y * H) < 12) {
              s.health -= 1;
              spawnBurst(particles.current, bx, by, 4, ["#60a5fa", "#fff"]);
              return false;
            }
          }
        }
        return b.y > -0.05 && b.y < 1.05;
      });

      shields.current = shields.current.filter((s) => s.health > 0);
    }

    updateParticles(particles.current, dt);

    // Sahne çizimi
    ctx.fillStyle = "#0a0a2e";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      const sx = (i * 137 + 50) % W;
      const sy = (i * 97 + frame.current * 0.35) % H;
      ctx.fillStyle = `rgba(255,255,255,${0.4 + (i % 3) * 0.2})`;
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }

    shields.current.forEach((s) => {
      const alpha = s.health / 6;
      ctx.fillStyle = `rgba(59,130,246,${0.3 + alpha * 0.42})`;
      ctx.fillRect(s.x * W - 24, s.y * H - 14, 48, 28);
      ctx.strokeStyle = "rgba(96,165,250,0.7)";
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x * W - 24, s.y * H - 14, 48, 28);
    });

    if (ufoRef.current) {
      ctx.font = "26px serif";
      ctx.textAlign = "center";
      ctx.fillText("🛸", ufoRef.current.x * W, 46);
    }

    const alienEmojis = ["👾", "👽", "🛸"];
    aliens.current.forEach((a) => {
      if (!a.alive) return;
      ctx.font = "26px serif";
      ctx.textAlign = "center";
      ctx.fillText(alienEmojis[a.type] ?? "👾", a.x * W, a.y * H);
    });

    // Roket (E2E fillText("🚀", x, y) konum ölçümü korunur)
    const blink = frame.current < invUntil.current && Math.floor(frame.current / 4) % 2 === 1;
    if (blink) ctx.globalAlpha = 0.45;
    ctx.font = "34px serif";
    ctx.textAlign = "center";
    ctx.fillText("🚀", playerX.current * W, H * 0.88);
    ctx.globalAlpha = 1;

    bullets.current.forEach((b) => {
      const bx = b.x * W;
      const by = b.y * H;
      ctx.fillStyle = b.fromPlayer ? "#4ade80" : "#f87171";
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b.fromPlayer ? "#bbf7d0" : "#fecaca";
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.globalAlpha = 0.4;
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    drawParticles(ctx, particles.current);
    fx.update(dt);
    fx.draw(ctx, W, H);

    ctx.fillStyle = "#fff";
    ctx.font = canvasFont("bold 15px var(--font-nunito), sans-serif");
    ctx.textAlign = "left";
    ctx.fillText(`🛸 ${scoreRef.current}`, 12, 28);
    ctx.font = canvasFont("bold 17px var(--font-nunito), sans-serif");
    ctx.fillText(`${waveNumberRef.current}. ${FLEETS[fleet.current]}`, 12, H - 9);
    ctx.textAlign = "right";
    ctx.fillText("❤️".repeat(Math.max(0, livesRef.current)), W - 12, 28);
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
        <p className="round-label">Uzaylıları vur! Roketini kaydır, ekrana dokun ateş et.</p>
        {!active && <p className="game-waiting">ℹ️ Başla{"'"}ya basınca oyun başlar</p>}
      </div>
      <ClassicField width={W} height={H}>
        <canvas ref={canvasRef} width={W} height={H} className="game-canvas touch-canvas" />
      </ClassicField>
      <GameTouchBar gameId="klasik-atis" />
      {done && (
        <div className="game-over">
          <p>🛸 Oyun bitti! Puan: {score}</p>
          <button type="button" className="btn-primary" onClick={reset}>
            Tekrar oyna
          </button>
        </div>
      )}
    </div>
  );
}
