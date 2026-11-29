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
import { useGameLoop } from "@/hooks/useGameLoop";
import { sounds } from "@/lib/sounds";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";
import { randInt } from "@/lib/utils";
import { canvasFont } from "@/lib/canvasFont";
import "./touch-targets.css";

import { stepCrate, type Crate } from "./classics/supplies";

const H = 520;
const TANK_W = 36;
const TANK_H = 28;
const GAME_SLUG = "tank-savasi";

type Bullet = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  friendly: boolean;
};
type Enemy = {
  x: number;
  y: number;
  hp: number;
  cd: number;
  spd: number;
  courier: boolean;
};
type Block = { x: number; y: number; w: number; h: number; hp: number };

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function scaleTankArena(
  enemies: Enemy[],
  bullets: Bullet[],
  crates: Crate[],
  blocks: Block[],
  ratio: number,
) {
  for (const item of [...enemies, ...bullets, ...crates, ...blocks]) {
    item.x *= ratio;
  }
  for (const block of blocks) block.w *= ratio;
}

function advanceTankEnemies(enemies: Enemy[], bullets: Bullet[], dt: number) {
  for (const e of enemies) {
    e.y += e.spd * dt;
    e.cd -= dt;
    if (e.cd <= 0 && e.y > 40 && e.y < H - 120) {
      bullets.push({
        x: e.x + 16,
        y: e.y + 32,
        vx: 0,
        vy: 4.8,
        friendly: false,
      });
      e.cd = randInt(75, 140);
    }
  }
}

function advanceTankBullets(bullets: Bullet[], dt: number) {
  for (const b of bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  return bullets.filter((b) => b.y > -20 && b.y < H + 20);
}

function consumeBullet(b: Bullet) {
  b.y = -999;
}

function damageEnemy(e: Enemy): number {
  e.hp -= 1;
  return e.hp;
}

function damageBlock(bl: Block): number {
  bl.hp -= 1;
  return bl.hp;
}

export function TankBattle() {
  const active = useGameActive();
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const W = useClassicWidth(canvasRef, 360, H);
  const [score, setScore] = useState(0);
  const [, setLives] = useState(3);
  const [over, setOver] = useState(false);
  const scoreGame = useGameScore(GAME_SLUG);

  const px = useRef(W / 2 - 18);
  const py = useRef(H - 70);
  const bullets = useRef<Bullet[]>([]);
  const enemies = useRef<Enemy[]>([]);
  const blocks = useRef<Block[]>([]);
  const particles = useRef<Particle[]>([]);
  const juiceRef = useRef(createGameJuice());
  const frame = useRef(0);
  const spawnAcc = useRef(0);
  const shootCd = useRef(0);
  const invUntil = useRef(0);
  const muzzleRef = useRef(0);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const overRef = useRef(false);
  const moveDir = useRef(0);
  const heldRef = useRef(new Set<string>());
  const crates = useRef<Crate[]>([]);
  const armour = useRef(false);
  const spawnCount = useRef(0);
  const submitted = useRef(false);

  const previousWidth = useRef(W);
  useEffect(() => {
    const ratio = W / previousWidth.current;
    px.current = Math.max(0, Math.min(W - 32, px.current * ratio));
    scaleTankArena(enemies.current, bullets.current, crates.current, blocks.current, ratio);
    previousWidth.current = W;
  }, [W]);

  const buildBlocks = useCallback(() => {
    const b: Block[] = [];
    const cols = 5;
    const rows = 3;
    const bw = Math.min(44, W * 0.11);
    const bh = 22;
    const gap = Math.max(6, Math.min(80, W * 0.08));
    const totalW = cols * bw + (cols - 1) * gap;
    const startX = (W - totalW) / 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r === 1 && (c === 0 || c === 4)) continue;
        b.push({
          x: startX + c * (bw + gap),
          y: 180 + r * (bh + gap),
          w: bw,
          h: bh,
          hp: 2 + (r === 0 ? 1 : 0),
        });
      }
    }
    return b;
  }, [W]);

  const drawBattle = useCallback(
    (dt = 0) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!ctx) return;
      const fx = juiceRef.current;

      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#1e293b");
      g.addColorStop(1, "#0f172a");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = "#334155";
      for (let y = 0; y < H; y += 40) ctx.fillRect(0, y, W, 2);

      for (const bl of blocks.current) {
        if (bl.hp <= 0) continue;
        const shades = ["#b45309", "#d97706", "#f59e0b"];
        ctx.fillStyle = shades[Math.min(bl.hp - 1, 2)] ?? "#78716c";
        ctx.fillRect(bl.x, bl.y, bl.w, bl.h);
        ctx.strokeStyle = "#78350f";
        ctx.lineWidth = 2;
        ctx.strokeRect(bl.x, bl.y, bl.w, bl.h);
      }

      for (const e of enemies.current) {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(e.x - 3, e.y + 2, 5, 28);
        ctx.fillRect(e.x + 30, e.y + 2, 5, 28);
        ctx.fillStyle = e.courier ? "#32887a" : "#dc2626";
        ctx.fillRect(e.x, e.y, 32, 32);
        ctx.fillStyle = "#1f2937";
        ctx.fillRect(e.x + 12, e.y + 20, 8, 16);
      }

      // Oyuncu tankı (E2E piksel kontrolü için #22c55e gövde ve #fde047 mermi korunur)
      ctx.fillStyle = "#14532d";
      ctx.fillRect(px.current - 3, py.current + 2, 5, TANK_H - 4);
      ctx.fillRect(px.current + TANK_W - 2, py.current + 2, 5, TANK_H - 4);
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(px.current, py.current, TANK_W, TANK_H);
      ctx.fillStyle = "#14532d";
      ctx.fillRect(px.current + TANK_W / 2 - 4, py.current - 14, 8, 16);

      if (muzzleRef.current > 0) {
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(px.current + TANK_W / 2, py.current - 16, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const crate of crates.current) {
        ctx.fillStyle = "#234f55";
        ctx.fillRect(crate.x - 10, crate.y - 9, 20, 18);
        ctx.strokeStyle = "#85f5ca";
        ctx.lineWidth = 2;
        ctx.strokeRect(crate.x - 10, crate.y - 9, 20, 18);
        ctx.fillStyle = "#b6ffda";
        ctx.fillRect(crate.x - 2, crate.y - 6, 4, 12);
        ctx.fillRect(crate.x - 6, crate.y - 2, 12, 4);
      }
      if (armour.current || frame.current < invUntil.current) {
        ctx.strokeStyle = armour.current ? "#74e3cf" : "rgba(253, 224, 71, 0.55)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(
          px.current + TANK_W / 2,
          py.current + TANK_H / 2,
          26,
          24,
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
      for (const b of bullets.current) {
        ctx.fillStyle = b.friendly ? "#fde047" : "#f87171";
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      drawParticles(ctx, particles.current);
      if (dt > 0) fx.update(dt);
      fx.draw(ctx, W, H);

      ctx.fillStyle = "#fff";
      ctx.font = canvasFont("bold 14px var(--font-nunito), sans-serif");
      ctx.textAlign = "left";
      ctx.fillText(`💥 ${scoreRef.current}`, 10, 22);
      ctx.textAlign = "right";
      ctx.fillText(`❤️ ${livesRef.current}`, W - 12, 22);
    },
    [W],
  );

  const reset = useCallback(() => {
    scoreRef.current = 0;
    crates.current = [];
    armour.current = false;
    spawnCount.current = 0;
    livesRef.current = 3;
    overRef.current = false;
    submitted.current = false;
    bullets.current = [];
    enemies.current = [];
    blocks.current = buildBlocks();
    particles.current = [];
    px.current = W / 2 - 18;
    py.current = H - 70;
    moveDir.current = 0;
    heldRef.current.clear();
    shootCd.current = 0;
    invUntil.current = 0;
    muzzleRef.current = 0;
    spawnAcc.current = 0;
    frame.current = 0;
    setScore(0);
    setLives(3);
    setOver(false);
    scoreGame.resetMilestones();
    drawBattle(0);
  }, [W, buildBlocks, drawBattle, scoreGame]);

  useGameBoot(reset);

  useEffect(() => {
    if (over && !submitted.current) {
      submitted.current = true;
      void scoreGame.submitFinal(score);
    }
  }, [over, score, scoreGame]);

  const fire = useCallback(() => {
    if (shootCd.current > 0 || overRef.current || !running) return;
    bullets.current.push({
      x: px.current + TANK_W / 2,
      y: py.current - 6,
      vx: 0,
      vy: -7.2,
      friendly: true,
    });
    sounds.shoot();
    shootCd.current = 13;
    muzzleRef.current = 4;
  }, [running]);

  useEffect(() => {
    drawBattle(0);
  }, [drawBattle]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const held = heldRef.current;

    const onKey = (e: KeyboardEvent) => {
      const key =
        e.key === "a" || e.code === "KeyA"
          ? "ArrowLeft"
          : e.key === "d" || e.code === "KeyD"
            ? "ArrowRight"
            : ["ArrowLeft", "ArrowRight", "Space", "ArrowUp"].find((k) => matchGameKey(e, k));
      if (!key) return;
      e.preventDefault();
      if (e.type === "keyup") held.delete(key);
      else {
        held.add(key);
        if (key === "Space" || key === "ArrowUp") fire();
      }
    };
    const release = () => {
      held.clear();
      moveDir.current = 0;
    };

    const setMoveFromX = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / Math.max(1, rect.width)) * W;
      moveDir.current = x < W / 2 ? -1 : 1;
    };

    const onMove = (e: MouseEvent | TouchEvent) => {
      const t = "touches" in e ? e.touches[0] : e;
      if (t) setMoveFromX(t.clientX);
    };
    const onEnd = () => {
      moveDir.current = 0;
    };
    const fireBtn = (e: Event) => {
      e.preventDefault();
      fire();
    };

    canvas.addEventListener("mousemove", onMove);
    canvas.addEventListener("touchmove", onMove, { passive: true });
    canvas.addEventListener("mouseup", onEnd);
    canvas.addEventListener("touchend", onEnd);
    canvas.addEventListener("touchstart", fireBtn);
    canvas.addEventListener("touchcancel", onEnd);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("blur", release);

    return () => {
      canvas.removeEventListener("mousemove", onMove);
      canvas.removeEventListener("touchmove", onMove);
      canvas.removeEventListener("mouseup", onEnd);
      canvas.removeEventListener("touchend", onEnd);
      canvas.removeEventListener("touchstart", fireBtn);
      canvas.removeEventListener("touchcancel", onEnd);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", release);
      release();
    };
  }, [W, fire]);

  useGameLoop(running && !over, (dt) => {
    if (overRef.current) return;
    const fx = juiceRef.current;
    const held = heldRef.current;
    frame.current += dt;
    if (shootCd.current > 0) shootCd.current = Math.max(0, shootCd.current - dt);
    if (muzzleRef.current > 0) muzzleRef.current = Math.max(0, muzzleRef.current - dt);

    const explode = (x: number, y: number, big = false) => {
      spawnBurst(particles.current, x, y, big ? 28 : 14, [
        "#f97316",
        "#fde047",
        "#ef4444",
        "#94a3b8",
        "#fff",
      ]);
      sounds.pop();
    };

    const takeHit = () => {
      if (frame.current < invUntil.current) return;
      if (armour.current) {
        armour.current = false;
        invUntil.current = frame.current + 35;
        fx.burst(px.current + TANK_W / 2, py.current, "#71ecd3", 16);
        fx.haptic("tick");
        sounds.pop();
        return;
      }
      invUntil.current = frame.current + 75;
      livesRef.current--;
      setLives(livesRef.current);
      explode(px.current + TANK_W / 2, py.current + TANK_H / 2, true);
      fx.shakeScreen(8);
      fx.flashScreen(0.28);
      sounds.wrong();
      if (livesRef.current <= 0) {
        overRef.current = true;
        setOver(true);
        fx.haptic("fail");
        sounds.gameOver();
      } else {
        fx.haptic("hit");
      }
    };

    if (held.has("Space") || held.has("ArrowUp")) fire();
    const direction =
      held.has("ArrowLeft") || held.has("ArrowRight")
        ? Number(held.has("ArrowRight")) - Number(held.has("ArrowLeft"))
        : moveDir.current;
    px.current += direction * 4.2 * dt;
    px.current = Math.max(8, Math.min(W - TANK_W - 8, px.current));

    const spawnEvery = Math.max(55, 90 - Math.floor(scoreRef.current / 80));
    spawnAcc.current += dt;
    if (spawnAcc.current >= spawnEvery) {
      spawnAcc.current -= spawnEvery;
      const courier = spawnCount.current++ % 4 === 1;
      enemies.current.push({
        courier,
        x: randInt(40, Math.max(41, W - 76)),
        y: -30,
        hp: 1 + Math.floor(scoreRef.current / 450),
        cd: randInt(45, 100),
        spd: 0.6 + Math.min(1.15, scoreRef.current * 0.0007),
      });
    }

    crates.current = crates.current.filter((b) => {
      if (stepCrate(b, px.current + TANK_W / 2, py.current + TANK_H / 2)) {
        armour.current = true;
        sounds.coin();
        fx.haptic("tick");
        fx.popScore(b.x, b.y - 12, "Kalkan");
        return false;
      }
      return b.y < H + 20;
    });

    advanceTankEnemies(enemies.current, bullets.current, dt);
    bullets.current = advanceTankBullets(bullets.current, dt);

    for (const b of bullets.current) {
      if (b.friendly) {
        for (let i = enemies.current.length - 1; i >= 0; i--) {
          const e = enemies.current[i];
          if (rectsOverlap(b.x - 4, b.y - 4, 8, 8, e.x, e.y, 32, 32)) {
            const hpLeft = damageEnemy(e);
            consumeBullet(b);
            if (hpLeft <= 0) {
              const ex = e.x + 16;
              const ey = e.y + 16;
              if (e.courier) crates.current.push({ x: ex, y: ey });
              explode(ex, ey, true);
              fx.burst(ex, ey, "#f97316", 20);
              fx.popScore(ex, ey - 14, "+80");
              fx.shakeScreen(5);
              fx.haptic("hit");
              enemies.current.splice(i, 1);
              scoreRef.current += 80;
              setScore(scoreRef.current);
              void scoreGame.checkMilestone(scoreRef.current);
              sounds.success();
            } else {
              explode(e.x + 16, e.y + 16);
              fx.haptic("tick");
            }
            break;
          }
        }
        for (const bl of blocks.current) {
          if (bl.hp > 0 && rectsOverlap(b.x - 4, b.y - 4, 8, 8, bl.x, bl.y, bl.w, bl.h)) {
            const hpLeft = damageBlock(bl);
            consumeBullet(b);
            const bx = bl.x + bl.w / 2;
            const by = bl.y + bl.h / 2;
            explode(bx, by);
            if (hpLeft <= 0) {
              scoreRef.current += 15;
              setScore(scoreRef.current);
              fx.popScore(bx, by - 10, "+15");
            }
            break;
          }
        }
      } else {
        if (
          rectsOverlap(b.x - 4, b.y - 4, 8, 8, px.current, py.current, TANK_W, TANK_H) &&
          !overRef.current
        ) {
          consumeBullet(b);
          takeHit();
        }
        for (const bl of blocks.current) {
          if (bl.hp > 0 && rectsOverlap(b.x - 4, b.y - 4, 8, 8, bl.x, bl.y, bl.w, bl.h)) {
            damageBlock(bl);
            consumeBullet(b);
            explode(bl.x + bl.w / 2, bl.y + bl.h / 2);
            break;
          }
        }
      }
    }

    for (let i = enemies.current.length - 1; i >= 0; i--) {
      const e = enemies.current[i];
      if (e.y > H + 40) enemies.current.splice(i, 1);
      else if (
        rectsOverlap(px.current, py.current, TANK_W, TANK_H, e.x, e.y, 32, 32) &&
        !overRef.current
      ) {
        enemies.current.splice(i, 1);
        takeHit();
      }
    }

    updateParticles(particles.current, dt);
    drawBattle(dt);
  });

  return (
    <div className="game-panel canvas-game tank-game">
      <div className="gf-classic-hud">
        <ScoreHud
          score={score}
          selfHigh={scoreGame.selfHigh}
          rivalHigh={scoreGame.rivalHigh}
          rivalName={scoreGame.rivalName}
          playerName={scoreGame.playerName}
        />
        <p className="round-label">Sol/sağ kaydır · Dokun = ateş · Tuğlaları kır, düşmanları vur!</p>
        {!active && <p className="game-waiting">ℹ️ Başla&apos;ya basınca savaş başlar</p>}
      </div>
      <ClassicField width={W} height={H}>
        <canvas ref={canvasRef} width={W} height={H} className="game-canvas touch-canvas tank-canvas" />
      </ClassicField>
      <GameTouchBar gameId="klasik-atis" />
      {over && (
        <div className="game-over">
          <p>💥 Tank savaşı bitti! Puan: {score}</p>
          <button type="button" className="btn-primary" onClick={reset}>
            Tekrar oyna
          </button>
        </div>
      )}
    </div>
  );
}
