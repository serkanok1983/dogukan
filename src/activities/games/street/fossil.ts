export const DISTRICTS = [
  "Fosil İskelesi",
  "Kehribar Hangarı",
  "Volkan Garajı",
  "Kristal Serası",
] as const;
export const ZONE_LENGTH = 740;
export type Dino = {
  x: number;
  y: number;
  health: number;
  maxHealth: number;
  kind: number;
  windup: number;
  recovery: number;
  action: number;
  stun: number;
  id: number;
  direction: number;
};
export type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
};
export type StreetEvent =
  | "rescue"
  | "pulse"
  | "counter"
  | "jab"
  | "strike"
  | "kick"
  | "jump"
  | "hit"
  | "fall"
  | "hurt"
  | "district"
  | "gate"
  | "win"
  | "out";
export type Street = ReturnType<typeof newStreet>;

function spawnPack(zone: number): Dino[] {
  return Array.from({ length: zone + 2 }, (_, i) => {
    const kind = (zone + i) % 3;
    const health = 2 + (kind === 2 ? 1 : 0) + (zone === 2 && i === 0 ? 2 : 0);
    return {
      x: zone * ZONE_LENGTH + 350 + 72 * i,
      y: 0.29 + (i % 3) * 0.22,
      health,
      maxHealth: health,
      kind,
      windup: 0,
      recovery: 0.9 + i * 0.45,
      action: 0,
      stun: 0,
      id: zone * 7 + i,
      direction: -1,
    };
  });
}

export function newStreet() {
  return {
    x: 105,
    y: 0.55,
    face: 1,
    time: 0,
    health: 6,
    score: 0,
    zone: 0,
    defeated: 0,
    companion: false,
    pulseCooldown: 0,
    pulseFlash: 0,
    camera: 0,
    zoom: 1,
    stride: 0,
    combo: 0,
    chain: 0,
    attack: 0,
    counterFlash: 0,
    jump: 0,
    move: "jab" as "jab" | "strike" | "kick",
    grace: 0,
    shake: 0,
    clear: false,
    done: false,
    enemies: spawnPack(0),
    sparks: [] as Spark[],
    gates: 0,
  };
}

export function jumpHeight(s: Street) {
  return s.jump > 0 ? Math.sin((Math.PI * s.jump) / 0.8) * 90 : 0;
}

export function streetJump(s: Street): StreetEvent[] {
  if (s.done || s.jump > 0) return [];
  s.jump = 0.8;
  return ["jump"];
}

function sparks(s: Street, x: number, y: number, color: string) {
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4 + s.time,
      speed = 36 + i * 11;
    s.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 45,
      life: 0.22 + i * 0.022,
      color,
    });
  }
}

// The amber pod appears beside the entrance of each later yard until rescued.
export function podAt(s: Street) {
  return s.zone > 0 && !s.companion
    ? { x: s.zone * ZONE_LENGTH + 122, y: 0.55 }
    : null;
}

export function streetPunch(s: Street): StreetEvent[] {
  if (s.done || s.attack > 0) return [];
  s.combo = s.chain > 0 ? (s.combo % 3) + 1 : 1;
  s.chain = 0.78;
  s.move = s.jump > 0 ? "kick" : s.combo === 3 ? "strike" : "jab";
  const heavy = s.move !== "jab";
  s.attack = heavy ? 0.34 : 0.2;
  const reach = heavy ? 110 : 85;
  const near = s.enemies.filter(
    (e) =>
      e.health > 0 &&
      Math.abs(e.y - s.y) <= 0.27 &&
      Math.abs(e.x - s.x) <= reach,
  );
  if (near.length)
    s.face =
      Math.sign(
        near.reduce((a, b) =>
          Math.abs(a.x - s.x) < Math.abs(b.x - s.x) ? a : b,
        ).x - s.x,
      ) || s.face;
  const events: StreetEvent[] = [s.move];
  const pod = podAt(s);
  if (pod && Math.abs(pod.x - s.x) < reach && Math.abs(pod.y - s.y) < 0.29) {
    s.companion = true;
    s.score += 120;
    s.health = Math.min(6, s.health + 1);
    sparks(s, pod.x, 239 + pod.y * 127 - 32, "#9fffea");
    events.push("rescue");
  }
  if (s.companion && s.move === "kick" && s.pulseCooldown <= 0 && near.length) {
    s.pulseCooldown = 3.4;
    s.pulseFlash = 0.42;
    events.push("pulse");
  }
  for (const e of near) {
    if ((e.x - s.x) * s.face < -16) continue;
    const counter = e.windup > 0 && e.windup <= 0.32;
    if (counter) {
      s.score += 45;
      s.counterFlash = 1;
      if (!events.includes("counter")) events.push("counter");
    }
    e.health = Math.max(0, e.health - (heavy ? 2 : 1) - Number(counter));
    e.stun = events.includes("pulse")
      ? 1.65
      : counter
        ? 0.8
        : heavy
          ? 0.56
          : 0.28;
    e.windup = 0;
    e.recovery = 0.46;
    e.x += s.face * (heavy ? 21 : 9);
    s.shake = heavy ? 0.2 : 0.1;
    s.score += heavy ? 24 : 12;
    sparks(s, e.x, 239 + e.y * 127 - 40, heavy ? "#ffdb75" : "#a0ffe8");
    events.push("hit");
    if (!e.health) {
      s.defeated++;
      s.score += 65;
      events.push("fall");
    }
  }
  return events;
}

function trackStreetCamera(s: Street, dt: number, width: number) {
  let left = s.x,
    right = s.x;
  for (const enemy of s.enemies) {
    if (enemy.health <= 0) continue;
    left = Math.min(left, enemy.x);
    right = Math.max(right, enemy.x);
  }
  const margin = Math.min(64, width * 0.22);
  const damping = 1 - Math.exp(-8 * dt);
  // Zoom only as far as the current encounter needs. Both silhouettes and
  // their health bars keep a screen-space margin at either street boundary.
  const targetZoom = Math.min(
    1,
    (width - 2 * margin) / Math.max(1, right - left),
  );
  s.zoom += (targetZoom - s.zoom) * damping;
  const view = width / s.zoom,
    inset = margin / s.zoom;
  const anchor = Math.min(214, view * 0.42);
  const target = Math.max(
    -inset,
    right + inset - view,
    Math.min(s.x - anchor, left - inset),
  );
  const followed = s.camera + (target - s.camera) * damping;
  const lead = Math.min(56, margin) / s.zoom;
  s.camera = Math.max(s.x - view + lead, Math.min(s.x - lead, followed));
}

export function stepStreet(
  s: Street,
  dt: number,
  dx: number,
  dy: number,
  viewportWidth = 640,
): StreetEvent[] {
  const events: StreetEvent[] = [];
  if (s.done) return events;
  s.time += dt;
  s.pulseCooldown = Math.max(0, s.pulseCooldown - dt);
  s.pulseFlash = Math.max(0, s.pulseFlash - dt);
  s.attack = Math.max(0, s.attack - dt);
  s.chain = Math.max(0, s.chain - dt);
  s.jump = Math.max(0, s.jump - dt);
  s.grace = Math.max(0, s.grace - dt);
  s.shake = Math.max(0, s.shake - dt);
  s.counterFlash = Math.max(0, s.counterFlash - dt);
  const norm = Math.max(1, Math.hypot(dx, dy));
  if (dx && !s.attack) s.face = Math.sign(dx);
  const speed = s.attack && !s.jump ? 95 : 175;
  s.x = Math.max(
    s.zone * ZONE_LENGTH + 20,
    Math.min(
      (s.zone + 1) * ZONE_LENGTH - (s.clear ? 0 : 70),
      s.x + (dx / norm) * speed * dt,
    ),
  );
  s.y = Math.min(0.97, Math.max(0.04, s.y + (dy / norm) * 0.92 * dt));
  s.stride += (Math.abs(dx) + Math.abs(dy)) * dt * 12;
  trackStreetCamera(s, dt, viewportWidth);
  for (const e of s.enemies) {
    e.stun = Math.max(0, e.stun - dt);
    e.action = Math.max(0, e.action - dt);
    if (!e.health || e.stun > 0) continue;
    const ex = s.x - e.x,
      ey = s.y - e.y;
    if (e.windup > 0) {
      e.windup = Math.max(0, e.windup - dt);
      if (!e.windup) {
        e.action = 0.24;
        e.recovery = 1.1 + (e.id % 3) * 0.16;
        if (
          Math.abs(ex) < 78 &&
          Math.abs(ey) < 0.2 &&
          jumpHeight(s) < 28 &&
          !s.grace
        ) {
          s.health--;
          s.grace = 1.45;
          s.shake = 0.24;
          sparks(s, s.x, 239 + s.y * 127 - 44, "#ff886d");
          events.push("hurt");
        }
      }
      continue;
    }
    e.direction = Math.sign(ex) || e.direction;
    e.recovery = Math.max(0, e.recovery - dt);
    const closing = Math.max(0, Math.abs(ex) - 48);
    const chase = (e.kind === 1 ? 85 : 59) + s.zone * 6;
    e.x += e.direction * Math.min(closing, dt * chase);
    e.y += Math.sign(ey) * Math.min(Math.abs(ey), dt * 0.27);
    if (closing < 18 && Math.abs(ey) < 0.18 && !e.recovery) e.windup = 0.66;
  }
  for (const p of s.sparks) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += dt * 210;
    p.life -= dt;
  }
  s.sparks = s.sparks.filter((p) => p.life > 0);
  s.enemies = s.enemies.filter((e) => e.health > 0 || e.stun > 0);
  if (!s.clear && !s.enemies.length) {
    s.clear = true;
    s.gates++;
    events.push("gate");
  }
  if (s.health <= 0) {
    s.done = true;
    events.push("out");
  } else if (s.clear && s.x >= (s.zone + 1) * ZONE_LENGTH) {
    s.score += 100;
    if (s.zone === DISTRICTS.length - 1) {
      s.done = true;
      events.push("win");
    } else {
      s.zone++;
      s.clear = false;
      s.health = Math.min(6, s.health + 2);
      s.enemies = spawnPack(s.zone);
      events.push("district");
    }
  }
  return events;
}
