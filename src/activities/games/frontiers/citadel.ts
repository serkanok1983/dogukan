type Point = { x: number; y: number };
export type PrismPulse = {
  origin: Point;
  hit: Point;
  yaw: number;
  near: number;
  normal: Point;
  kind: "wall" | "wisp" | "crystal";
  fired: number;
  flight: number;
  expires: number;
};
export type Wisp = Point & { home: Point; phase: number; stunned: number };
export const REALMS = [
  {
    name: "Bakır İstasyonu",
    bright: "#70fff0",
    light: "#668c9b",
    dark: "#27364c",
    sky: "#12233d",
    stone: "#ac7052",
    glow: "#ffc36f",
    rows: [
      "###########",
      "#S..*..#.G#",
      "#..##..#..#",
      "#...w.....#",
      "#.###.##..#",
      "#.*...w.*.#",
      "###########",
    ],
  },
  {
    name: "Menekşe Mahzeni",
    bright: "#e2acff",
    light: "#786186",
    dark: "#302a4a",
    sky: "#241c42",
    stone: "#836a9c",
    glow: "#8affe2",
    rows: [
      "###########",
      "#S.*.#...G#",
      "#....#.##.#",
      "###..w.*..#",
      "#..w###...#",
      "#*........#",
      "###########",
    ],
  },
  {
    name: "Kehribar Hisarı",
    bright: "#ffd785",
    light: "#99806a",
    dark: "#453440",
    sky: "#422941",
    stone: "#b48768",
    glow: "#86fff3",
    rows: [
      "###########",
      "#S..*#.*.G#",
      "#.#..w.#..#",
      "#.#.##.#..#",
      "#...#..w..#",
      "#*........#",
      "###########",
    ],
  },
  {
    name: "Gelgit Arşivi",
    bright: "#8af9d9", light: "#629caa", dark: "#193b4a",
    sky: "#12364b", stone: "#588a8c", glow: "#ffd995",
    rows: [
      "###########",
      "#S..#..*.G#",
      "#.#.#.###.#",
      "#*#.w...#.#",
      "#.###.#w..#",
      "#.....#.*.#",
      "###########",
    ],
  },
  {
    name: "Güneş Dökümhanesi",
    bright: "#ffdd75", light: "#a6776c", dark: "#432d42",
    sky: "#382638", stone: "#a65c49", glow: "#86f4ff",
    rows: [
      "###########",
      "#S..#.*..G#",
      "#.#.#.###.#",
      "#.#..w..#*#",
      "#.####w...#",
      "#*.....#..#",
      "###########",
    ],
  },
] as const;

export function makeCitadel(level = 0, score = 0, health = 4) {
  const realm = REALMS[level % REALMS.length];
  const player = { x: 1.5, y: 1.5, angle: 0 };
  const crystals: Point[] = [];
  const wisps: Wisp[] = [];
  const exit = { x: 0, y: 0 };
  realm.rows.forEach((row, y) =>
    Array.from(row).forEach((cell, x) => {
      const p = { x: x + 0.5, y: y + 0.5 };
      if (cell === "*") crystals.push(p);
      if (cell === "w")
        wisps.push({ ...p, home: p, stunned: 0, phase: x * 0.8 });
      if (cell === "G") Object.assign(exit, p);
    }),
  );
  return {
    realm,
    player,
    crystals,
    wisps,
    exit,
    level,
    score,
    health,
    time: 0,
    stride: 0,
    pulse: 0,
    shots: [] as PrismPulse[],
    ward: false,
    wardFlash: 0,
    cooldown: 0,
    invulnerable: 1.2,
    flash: 0,
    done: false,
  };
}
export type Citadel = ReturnType<typeof makeCitadel>;
export type PrismInput = { forward: number; turn: number; fire: boolean };
export type PrismEvent =
  "pulse" | "dispel" | "resonate" | "gem" | "ward" | "hurt" | "gate" | "finish";
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);

export function wallAt(world: Citadel, x: number, y: number) {
  return (world.realm.rows[Math.floor(y)]?.[Math.floor(x)] ?? "#") === "#";
}

/** Grid traversal. The parameter is perpendicular camera depth for an unnormalised camera ray. */
export function trace(
  world: Citadel,
  x: number,
  y: number,
  dx: number,
  dy: number,
) {
  let gx = Math.floor(x),
    gy = Math.floor(y);
  const deltaX = Math.abs(1 / (dx || 1e-9));
  const deltaY = Math.abs(1 / (dy || 1e-9));
  const sx = dx < 0 ? -1 : 1,
    sy = dy < 0 ? -1 : 1;
  let tx = (dx < 0 ? x - gx : gx + 1 - x) * deltaX;
  let ty = (dy < 0 ? y - gy : gy + 1 - y) * deltaY;
  let side = false,
    depth = 0;
  for (let n = 0; n < 48; n++) {
    side = ty < tx;
    if (side) {
      gy += sy;
      depth = ty;
      ty += deltaY;
    } else {
      gx += sx;
      depth = tx;
      tx += deltaX;
    }
    if (wallAt(world, gx, gy)) break;
  }
  const hit = side ? x + dx * depth : y + dy * depth;
  return {
    depth: Math.max(0.03, depth),
    side,
    face: hit - Math.floor(hit),
    gx,
    gy,
  };
}
function move(world: Citadel, point: Point, dx: number, dy: number) {
  const r = 0.19;
  const clear = (x: number, y: number) =>
    !wallAt(world, x - r, y - r) &&
    !wallAt(world, x + r, y + r) &&
    !wallAt(world, x + r, y - r) &&
    !wallAt(world, x - r, y + r);
  if (clear(point.x + dx, point.y)) point.x += dx;
  if (clear(point.x, point.y + dy)) point.y += dy;
}

function castPulse(world: Citadel, events: PrismEvent[]) {
  const p = world.player, dx = Math.cos(p.angle), dy = Math.sin(p.angle);
  const wall = trace(world, p.x, p.y, dx, dy);
  let range = wall.depth;
  let kind: PrismPulse["kind"] = "wall";
  let hit = { x: p.x + dx * range, y: p.y + dy * range };
  let wisp: Wisp | undefined;
  function inSight(point: Point, radius: number) {
    const x = point.x - p.x, y = point.y - p.y;
    const along = x * dx + y * dy, across = Math.abs(x * dy - y * dx);
    if (along <= 0 || along >= range || across > radius) return false;
    const distance = Math.hypot(x, y);
    return trace(world, p.x, p.y, x / distance, y / distance).depth >= distance;
  }
  for (const w of world.wisps) {
    const distance = Math.hypot(w.x - p.x, w.y - p.y);
    if (w.stunned > 0 || distance >= 5.5 || !inSight(w, 0.26 + 0.055 * distance)) continue;
    range = (w.x - p.x) * dx + (w.y - p.y) * dy;
    kind = "wisp";
    hit = { x: w.x, y: w.y };
    wisp = w;
  }
  for (const gem of world.crystals) {
    if (!inSight(gem, 0.16)) continue;
    range = (gem.x - p.x) * dx + (gem.y - p.y) * dy;
    kind = "crystal";
    hit = { ...gem };
  }
  if (kind === "wisp" && wisp) {
    wisp.stunned = 4.5;
    Object.assign(wisp, wisp.home);
    world.score += 12;
    events.push("dispel");
  } else if (kind === "crystal") events.push("resonate");
  // Launch from the near plane. Even against a close wall the light starts in free space.
  const near = Math.min(0.36, range * 0.55);
  const flight = Math.min(0.16, range / 30);
  world.shots.push({
    origin: { x: p.x + dx * near, y: p.y + dy * near },
    yaw: p.angle, near,
    hit, kind, fired: world.time, flight,
    expires: world.time + flight + (kind === "wall" ? 1.7 : 0.55),
    normal: kind === "wall"
      ? { x: wall.side ? 0 : -Math.sign(dx), y: wall.side ? -Math.sign(dy) : 0 }
      : { x: -dx, y: -dy },
  });
}

export function stepCitadel(
  world: Citadel,
  input: PrismInput,
  dt: number,
): PrismEvent[] {
  const events: PrismEvent[] = [];
  if (world.done) return events;
  world.time += dt;
  for (let i = world.shots.length - 1; i >= 0; i--) {
    if (world.shots[i].expires <= world.time) world.shots.splice(i, 1);
  }
  world.wardFlash = Math.max(0, world.wardFlash - dt);
  world.pulse = Math.max(0, world.pulse - dt);
  world.cooldown = Math.max(0, world.cooldown - dt);
  world.invulnerable = Math.max(0, world.invulnerable - dt);
  world.flash = Math.max(0, world.flash - dt);
  const p = world.player;
  p.angle += input.turn * 2.25 * dt;
  world.stride += Math.abs(input.forward) * dt * 9;
  move(
    world,
    p,
    Math.cos(p.angle) * input.forward * 2.25 * dt,
    Math.sin(p.angle) * input.forward * 2.25 * dt,
  );
  const fire = input.fire && !world.cooldown;
  if (fire) {
    world.pulse = 0.19;
    world.cooldown = 0.4;
    events.push("pulse");
    castPulse(world, events);
  }
  for (const w of world.wisps) {
    w.stunned = Math.max(0, w.stunned - dt);
    if (w.stunned) continue;
    const dx = p.x - w.x,
      dy = p.y - w.y,
      d = Math.max(0.01, Math.hypot(dx, dy));
    const visible = d < trace(world, w.x, w.y, dx / d, dy / d).depth + 0.01;
    if (visible && d < 3.9 && d > 0.42)
      move(world, w, (dx / d) * dt * 0.48, (dy / d) * dt * 0.48);
    if (visible && d < 0.62 && !world.invulnerable) {
      if (world.ward) {
        world.ward = false;
        world.wardFlash = 0.5;
        events.push("ward");
      } else {
        world.health--;
        world.flash = 0.32;
        events.push("hurt");
      }
      world.invulnerable = 2.4;
      w.stunned = 3.5;
      Object.assign(w, w.home);
      if (world.health <= 0) {
        world.done = true;
        events.push("finish");
        return events;
      }
    }
  }
  const index = world.crystals.findIndex((c) => distance(c, p) < 0.5);
  if (index >= 0) {
    world.crystals.splice(index, 1);
    world.score += 35;
    world.ward = true;
    events.push("gem");
  }
  if (!world.crystals.length && distance(p, world.exit) < 0.53) {
    world.done = true;
    world.score += 100;
    events.push("gate");
  }
  return events;
}
