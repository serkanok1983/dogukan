import type { Platform, SkyEvent, SkyWorld, Stage, Vec3 } from "./world";

export const ACTION_DURATION = {
  punch1: 0.24, punch2: 0.27, punch3: 0.36, dash: 0.30, uppercut: 0.40, dive: 1.3,
} as const;
export type SkyAction = keyof typeof ACTION_DURATION | "idle" | "climb" | "fly";
export const TARGET_TIMES = {
  spring: { wait: 1.35, warn: 0.76, attack: 0.36, rest: 1.2 },
  guardian: { wait: 1.35, warn: 0.95, attack: 0.24, rest: 1.55 },
} as const;
export const SPRING_LUNGE = 2.45;
export const SPRING_REACH = 0.9;
export const GUARDIAN_RADIUS = 2.55;
export const TARGET_HEALTH = { spring: 3, crate: 1, guardian: 4 } as const;
type EnemyPhase = keyof typeof TARGET_TIMES.spring;
export type SkyTarget = Vec3 & {
  kind: "spring" | "crate" | "guardian";
  anchor: Vec3;
  bank: Platform;
  phase: EnemyPhase;
  phaseTime: number;
  heading: number;
  warnX: number;
  warnZ: number;
  alive: boolean;
  health: number;
  hitTime: number;
  kickX: number;
  kickZ: number;
  lift: number;
  lastStrike: number;
};

function target(kind: SkyTarget["kind"], x: number, y: number, z: number, bank: Platform): SkyTarget {
  return {
    x, y, z, anchor: { x, y, z }, bank, kind, phase: "wait", phaseTime: 1.35,
    heading: 0, warnX: x, warnZ: z, alive: true, health: TARGET_HEALTH[kind],
    hitTime: 0, kickX: 0, kickZ: 0, lift: 0, lastStrike: -1,
  };
}

export function createTargets(stage: Stage): SkyTarget[] {
  const middle = stage.platforms[1];
  const crystal = stage.crystals[stage.crystals.length - 1];
  const targets = [
    target("spring", 1.6, 0, 3.5, stage.platforms[0]),
    target("spring", middle.x + 1.4, middle.y, middle.z, middle),
    target("crate", crystal.x, crystal.y - 0.95, crystal.z, middle),
  ];
  const bank = stage.platforms[2];
  if (bank.kind === "island") {
    targets.push(target("guardian", bank.x + 1.8, bank.y, bank.z - 0.8, bank));
  }
  return targets;
}

function setPhase(t: SkyTarget, phase: EnemyPhase) {
  if (t.kind === "crate") return;
  t.phase = phase;
  t.phaseTime = TARGET_TIMES[t.kind][phase];
}

function onBank(value: number, centre: number, width: number) {
  return Math.min(centre + width / 2 - 0.45, Math.max(centre - width / 2 + 0.45, value));
}

export function advanceTargets(world: SkyWorld, dt: number) {
  world.clock += dt;
  for (const [index, t] of world.targets.entries()) {
    t.hitTime = Math.max(0, t.hitTime - dt);
    if (!t.alive || t.kind === "crate") continue;
    const p = world.player;
    t.phaseTime = Math.max(0, t.phaseTime - dt);
    if (t.phaseTime <= 0) {
      if (t.phase === "wait") {
        if (world.invulnerableTime <= 0 && Math.abs(p.y - t.anchor.y) < 2.1
          && Math.hypot(p.x - t.x, p.z - t.z) < (t.kind === "spring" ? 3.25 : GUARDIAN_RADIUS + 0.65)) {
          setPhase(t, "warn");
          t.warnX = t.x;
          t.warnZ = t.z;
          t.heading = Math.atan2(p.x - t.x, p.z - t.z);
        }
      } else {
        setPhase(t, t.phase === "warn" ? "attack" : t.phase === "attack" ? "rest" : "wait");
      }
    }
    const cycle = world.clock * 2.25 + index * 1.7;
    const settle = Math.exp(-3 * dt);
    t.kickX *= settle;
    t.kickZ *= settle;
    t.lift *= settle;
    if (t.phase === "warn" || t.phase === "attack") {
      const lunge = t.phase === "attack" && t.kind === "spring"
        ? SPRING_LUNGE * (1 - t.phaseTime / TARGET_TIMES.spring.attack) : 0;
      t.x = onBank(t.warnX + Math.sin(t.heading) * lunge, t.bank.x, t.bank.w);
      t.z = onBank(t.warnZ + Math.cos(t.heading) * lunge, t.bank.z, t.bank.d);
      t.y = t.anchor.y + (t.kind === "guardian" && t.phase === "warn"
        ? Math.sin(Math.PI * (1 - t.phaseTime / TARGET_TIMES.guardian.warn)) * 0.88 : 0);
    } else {
      const pace = t.kind === "spring";
      const x = t.anchor.x + (pace ? Math.sin(cycle * 0.7) * 0.78 : 0) + t.kickX;
      const z = t.anchor.z + (pace ? Math.cos(cycle * 0.55) * 0.35 : 0) + t.kickZ;
      const ease = t.phase === "rest" ? 1 - Math.exp(-8 * dt) : 1;
      t.x += (onBank(x, t.bank.x, t.bank.w) - t.x) * ease;
      t.z += (onBank(z, t.bank.z, t.bank.d) - t.z) * ease;
      t.y = t.anchor.y + (pace ? Math.abs(Math.sin(cycle * 1.6)) * 0.4 : 0) + t.lift;
    }
  }
}

export function enemyTouchesPlayer(w: SkyWorld) {
  const p = w.player;
  return w.targets.some(t => {
    if (!t.alive || t.phase !== "attack" || t.kind === "crate") return false;
    const distance = Math.hypot(p.x - t.x, p.z - t.z);
    return t.kind === "guardian"
      ? p.grounded && Math.abs(p.y - t.anchor.y) < 0.22 && distance <= GUARDIAN_RADIUS
      : p.y < t.y + 0.87 && p.y + 1.45 > t.y && distance <= SPRING_REACH;
  });
}

/** A strike belongs to one press, even if contact lasts many simulation steps. */
export function strike(world: SkyWorld, move: keyof typeof ACTION_DURATION | "slam", events: SkyEvent[]) {
  if (move === "dive") return; // contact comes from hitting the floor
  const p = world.player;
  const radial = move === "slam" || move === "punch3";
  const reach = move === "slam" ? 3.0 : move === "punch3" ? 2.0 : move === "dash" ? 1.65 : 1.5;
  const force = move === "slam" ? 3 : move === "punch1" || move === "punch2" ? 1 : 2;
  const fx = Math.sin(p.heading);
  const fz = Math.cos(p.heading);
  for (const t of world.targets) {
    if (!t.alive || t.lastStrike === world.attackId) continue;
    const dx = t.x - p.x, dz = t.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d > reach || Math.abs(t.y + 0.6 - (p.y + 0.75)) > (move === "uppercut" ? 2.15 : 1.35)) continue;
    if (!radial && d > 0.75 && dx * fx + dz * fz < d * 0.20) continue;
    t.lastStrike = world.attackId;
    t.hitTime = 0.32;
    t.health = Math.max(0, t.health - force);
    t.alive = t.health > 0;
    setPhase(t, "rest");
    const push = move === "dash" ? 1.4 : move === "punch2" ? 0.75 : 0.42;
    t.kickX += (d ? dx / d : fx) * push;
    t.kickZ += (d ? dz / d : fz) * push;
    t.lift = move === "uppercut" ? 1.35 : 0.2;
    events.push("hit");
    if (t.kind === "guardian") events.push("stoneHit");
    if (t.kind === "crate" && !t.alive) events.push("release");
    if (t.kind !== "crate" && !t.alive) events.push("defeat");
  }
}

export function performAttack(world: SkyWorld, move: keyof typeof ACTION_DURATION, events: SkyEvent[]) {
  const p = world.player;
  // Hikâye işareti dışında yakın bir yaratık veya sandık varsa ayı vuruş yönünü ona çevirir.
  if (
    (move === "punch1" || move === "punch2" || move === "uppercut") &&
    world.storyContact < 0 &&
    world.storyFootContact < 0
  ) {
    let nearest: SkyTarget | undefined;
    let bestDist = 1.55;
    for (const t of world.targets) {
      if (!t.alive || Math.abs(t.y - p.y) > 1.25) continue;
      const d = Math.hypot(t.x - p.x, t.z - p.z);
      if (d < bestDist && d > 0.05) {
        bestDist = d;
        nearest = t;
      }
    }
    if (nearest) {
      p.heading = Math.atan2(nearest.x - p.x, nearest.z - p.z);
    }
  }
  world.attackId++;
  p.action = move;
  p.actionTime = ACTION_DURATION[move];
  p.gliding = p.flying = p.climbing = false;
  world.jumpBuffer = 0;
  if (move === "dive") {
    p.vy = -14;
    p.vx *= 0.3;
    p.vz *= 0.3;
    events.push("dive");
  } else if (move === "uppercut") {
    p.vy = 10.2;
    p.grounded = false;
    world.coyoteTime = world.uppercutTime = 0;
    events.push("uppercut");
  } else if (move === "dash") {
    events.push("dash");
  } else {
    world.uppercutTime = 0.34;
    events.push("punch");
  }
}

/** A tap stays a jump. Holding A beyond the first part of the arc engages the wings. */
export function updateFlight(world: SkyWorld, held: boolean, dt: number, events: SkyEvent[]) {
  const p = world.player;
  const eligible = held && !p.grounded && !p.climbing && p.action !== "dive"
    && p.action !== "uppercut" && p.fuel > 0;
  world.holdTime = eligible ? world.holdTime + dt : 0;
  if (world.holdTime > 0.27) {
    if (!p.flying) events.push("fly");
    p.gliding = false;
    p.flying = true;
    p.action = "fly";
    p.fuel = Math.max(0, p.fuel - dt / 1.08);
    p.actionTime = p.fuel * 1.08;
    p.vy = Math.min(4.35, p.vy + 39 * dt);
  } else if (p.flying) {
    p.flying = false;
    p.action = "idle";
    p.actionTime = 0;
  }
}
