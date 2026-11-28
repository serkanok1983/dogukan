import {
  act,
  BUILD_HEIGHT,
  portal,
  SIZE,
  SUBDIVISIONS,
  type Blueprint,
  type Brick,
  type TrailPose,
  type Valley,
} from "./valley";

export const BLOCK = 0.8,
  TILE = SUBDIVISIONS * BLOCK,
  EYE = 1.32;
const RADIUS = 0.22,
  HEIGHT = 1.56;
export const cellAt = (x: number, z: number) =>
  x >= 0 && z >= 0 && x < SIZE * TILE && z < SIZE * TILE
    ? Math.floor(x / TILE) + SIZE * Math.floor(z / TILE)
    : -1;
export const tileCenter = (id: number) => ({
  x: ((id % SIZE) + 0.5) * TILE,
  z: (Math.floor(id / SIZE) + 0.5) * TILE,
});
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
export type Box = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
};
export type Solid = Box & {
  id: number;
  brick?: Brick;
  water?: boolean;
  object?: boolean;
  fixture?: boolean;
  foliage?: boolean;
};
export type TrailHit = {
  solid: Solid;
  point: [number, number, number];
  face: [number, number, number];
};
export type Scene = ReturnType<typeof trailScene>;

export function trailScene(world: Pick<Valley, "cells" | "bricks">) {
  const columns: Solid[][] = world.cells.map(() => []);
  function add(
    id: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    flags: Partial<Solid> = {},
  ) {
    const box = { id, x, y, z, w, h, d, ...flags };
    columns[id].push(box);
  }
  world.cells.forEach((c, id) => {
    const { x, z } = tileCenter(id),
      y = c.h * BLOCK;
    add(id, x - TILE / 2, -1, z - TILE / 2, TILE, c.h ? y + 1 : 0.94, TILE, {
      water: !c.h,
    });
    // Trunks and equipment have collision bodies. The player can move around them and under foliage.
    if (c.cap === "tree")
      add(id, x - 0.25, y, z - 0.25, 0.5, 2.1, 0.5, { object: true });
    if (c.cap === "tree")
      add(id, x - 0.65, y + 1.48, z - 0.7, 1.3, 1.48, 1.4, {
        object: true,
        foliage: true,
      });
    if (c.cap === "ore")
      add(id, x - 0.47, y, z - 0.43, 0.94, 1.03, 0.86, { object: true });
    if (c.cap === "workshop")
      add(id, x - 0.71, y, z - 0.58, 1.42, 1.36, 1.16, { object: true });
    if (c.cap === "crane")
      add(id, x - 0.29, y, z - 0.32, 0.58, 2.48, 0.64, { object: true });
    if (id === portal)
      add(id, x - 0.46, y, z - 0.48, 0.92, 3.9, 0.96, { object: true });
  });
  const dock = tileCenter(13);
  add(13, dock.x - 0.6, 0.56, dock.z - 0.84, 8.6, 0.24, 1.68, {
    fixture: true,
  });
  for (const b of world.bricks ?? []) {
    const x = b.x * BLOCK,
      z = b.z * BLOCK;
    add(
      cellAt(x + BLOCK * 0.5, z + BLOCK * 0.5),
      x,
      b.y * BLOCK,
      z,
      BLOCK,
      BLOCK,
      BLOCK,
      { brick: b },
    );
  }
  return { columns };
}

export function spawnWalker(world: Valley, scene: Scene) {
  const saved = world.explorer;
  const savedFloor = saved
    ? nearby(scene, saved.x, saved.z)
        .filter(
          (b) =>
            !b.object &&
            !b.foliage &&
            (saved.y === undefined || b.y + b.h <= saved.y + 0.06),
        )
        .reduce((floor, b) => Math.max(floor, b.y + b.h), -Infinity)
    : -Infinity;
  const valid = !!saved && Number.isFinite(savedFloor);
  const home = tileCenter(world.pilot),
    hasProp = scene.columns[world.pilot].some((b) => b.object);
  const x = valid
      ? saved.x
      : home.x + (hasProp ? 0.99 : world.pilot === 29 ? 0.12 : 0),
    z = valid ? saved.z : home.z + (hasProp ? 0.91 : 0);
  const floor = valid ? savedFloor : world.cells[world.pilot].h * BLOCK;
  return {
    x,
    z,
    y: floor,
    yaw: valid ? saved.yaw : Math.PI,
    pitch: valid ? clamp(saved.pitch, -0.92, 1.2) : 0.075,
    vx: 0,
    vz: 0,
    vy: 0,
    grounded: true,
    safe: { x, y: floor, z },
    bob: 0,
  };
}
export type Walker = ReturnType<typeof spawnWalker>;
export function poseOf(p: Walker): TrailPose {
  return { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch };
}
export function eye(p: Walker) {
  return p.y + EYE;
}
const touches = (b: Box, x: number, z: number, r: number) =>
  x + r > b.x && x - r < b.x + b.w && z + r > b.z && z - r < b.z + b.d;

function nearby(scene: Scene, x: number, z: number) {
  const startX = clamp(Math.floor((x - RADIUS) / TILE), 0, SIZE - 1),
    endX = clamp(Math.floor((x + RADIUS) / TILE), 0, SIZE - 1);
  const startZ = clamp(Math.floor((z - RADIUS) / TILE), 0, SIZE - 1),
    endZ = clamp(Math.floor((z + RADIUS) / TILE), 0, SIZE - 1);
  const local: Solid[] = [];
  for (let col = startX; col <= endX; col++)
    for (let row = startZ; row <= endZ; row++)
      for (const b of scene.columns[col + row * SIZE])
        if (!b.water && !b.foliage && touches(b, x, z, RADIUS)) local.push(b);
  return local;
}
export function jump(p: Walker) {
  if (!p.grounded) return false;
  p.vy = 5.85;
  p.grounded = false;
  return true;
}
export function stepWalker(
  world: Valley,
  scene: Scene,
  p: Walker,
  side: number,
  ahead: number,
  dt: number,
) {
  const mag = Math.max(1, Math.hypot(side, ahead));
  const speed = 4.55,
    blend = 1 - Math.exp(-dt * (p.grounded ? 14 : 7));
  const dx = ((side * Math.cos(p.yaw) + ahead * Math.sin(p.yaw)) * speed) / mag;
  const dz = ((ahead * Math.cos(p.yaw) - side * Math.sin(p.yaw)) * speed) / mag;
  p.vx += (dx - p.vx) * blend;
  p.vz += (dz - p.vz) * blend;
  function move(x: number, z: number) {
    const local = nearby(scene, x, z);
    const stairs = world.cells[cellAt(p.x, p.z)]?.cap === "stairs";
    let step = p.y;
    for (const b of local) {
      const top = b.y + b.h;
      if (b.y >= p.y + HEIGHT - 0.015 || top <= p.y + 0.035) continue;
      // Natural terraces can be stepped up. A hand-laid block needs a jump.
      const allowed =
        p.grounded && !b.brick && !b.object
          ? (stairs ? 3 * BLOCK : BLOCK) + 0.04
          : 0.04;
      if (top - p.y > allowed) return;
      step = Math.max(step, top);
    }
    if (
      step > p.y &&
      local.some((b) => b.y >= p.y + HEIGHT - 0.015 && b.y < step + HEIGHT)
    )
      return;
    p.x = x;
    p.z = z;
    p.y = step;
  }
  move(p.x + p.vx * dt, p.z);
  move(p.x, p.z + p.vz * dt);
  const local = nearby(scene, p.x, p.z),
    oldY = p.y;
  p.vy -= 15 * dt;
  p.y += p.vy * dt;
  p.grounded = false;
  let floor = -12;
  for (const b of local) {
    const top = b.y + b.h;
    if (top <= oldY + 0.04) floor = Math.max(floor, top);
    if (p.vy > 0 && b.y >= oldY + HEIGHT - 0.025 && b.y < p.y + HEIGHT) {
      p.y = b.y - HEIGHT;
      p.vy = 0;
    }
  }
  if (p.vy <= 0 && p.y <= floor) {
    p.y = floor;
    p.vy = 0;
    p.grounded = true;
  }
  const id = cellAt(p.x, p.z);
  if (p.grounded) {
    p.bob += Math.hypot(p.vx, p.vz) * dt;
    if (
      id >= 0 &&
      world.cells[id].h > 0 &&
      touches(
        {
          x: (id % SIZE) * TILE + 0.34,
          z: Math.floor(id / SIZE) * TILE + 0.34,
          y: 0,
          w: TILE - 0.68,
          d: TILE - 0.68,
          h: 0,
        },
        p.x,
        p.z,
        0,
      )
    )
      p.safe = { x: p.x, y: p.y, z: p.z };
  }
  if (p.y < -0.72) {
    Object.assign(p, p.safe, { vx: 0, vz: 0, vy: 0, grounded: true });
    return "splash";
  }
  return "";
}

export function sight(world: Valley, scene: Scene, p: Walker): TrailHit | null {
  const cp = Math.cos(p.pitch),
    dir = [Math.sin(p.yaw) * cp, -Math.sin(p.pitch), Math.cos(p.yaw) * cp];
  const origin = [p.x, eye(p), p.z];
  let closest = world.cells[cellAt(p.x, p.z)]?.cap === "crane" ? 11.0 : 6.6;
  let hit: TrailHit | null = null;
  // A six-metre ray only crosses a few columns, even in a densely built village.
  const endX = p.x + dir[0] * closest,
    endZ = p.z + dir[2] * closest;
  const col = (x: number) => clamp(Math.floor(x / TILE), 0, SIZE - 1);
  const minX = col(Math.min(p.x, endX)),
    maxX = col(Math.max(p.x, endX));
  const minZ = col(Math.min(p.z, endZ)),
    maxZ = col(Math.max(p.z, endZ));
  for (let cx = minX; cx <= maxX; cx++)
    for (let cz = minZ; cz <= maxZ; cz++)
      for (const s of scene.columns[cx + cz * SIZE]) {
        const lo = [s.x, s.y, s.z],
          hi = [s.x + s.w, s.y + s.h, s.z + s.d];
        let near = -Infinity,
          far = Infinity,
          axis = 0;
        for (let k = 0; k < 3; k++) {
          if (Math.abs(dir[k]) < 1e-7) {
            if (origin[k] < lo[k] || origin[k] > hi[k]) far = -Infinity;
            continue;
          }
          const a = (lo[k] - origin[k]) / dir[k],
            b = (hi[k] - origin[k]) / dir[k];
          const entry = Math.min(a, b);
          if (entry > near) {
            near = entry;
            axis = k;
          }
          far = Math.min(far, Math.max(a, b));
        }
        if (near < 0.12 || near > far || near >= closest) continue;
        closest = near;
        const face: [number, number, number] = [0, 0, 0];
        face[axis] = dir[axis] > 0 ? -1 : 1;
        hit = {
          solid: s,
          face,
          point: [
            p.x + near * dir[0],
            eye(p) + near * dir[1],
            p.z + near * dir[2],
          ],
        };
      }
  return hit;
}
export function adjacentBrick(hit: TrailHit): Brick {
  const c = hit.point.map((v, i) =>
    Math.floor((v + hit.face[i] * 0.015) / BLOCK),
  );
  return { x: c[0], y: c[1], z: c[2] };
}
export function workAtSight(
  world: Valley,
  scene: Scene,
  p: Walker,
  hit: TrailHit | null,
  tool: "dig" | "build",
  plan: Blueprint,
) {
  const same = (say: string) => ({ world, say });
  if (world.won && !world.freeBuild) return same("");
  if (!hit) return same("Yaklaş ve nişangâhı bloğa çevir.");
  const { solid } = hit;
  if (solid.fixture) return same("İskele burada. Yapını kıyıya kur.");
  if (tool === "dig" && solid.brick) {
    return {
      world: {
        ...world,
        bricks: world.bricks?.filter((b) => b !== solid.brick),
        pack: world.pack + Number(!world.freeBuild),
        moves: world.moves + 1,
      },
      say: "Blok çantanda.",
    };
  }
  if (tool === "build" && plan === "block") {
    if (!world.freeBuild && world.pack < 1)
      return same("Önce kazıp bir blok topla.");
    if (solid.water) return same("Suya geçmek için köprü seç.");
    const brick = adjacentBrick(hit),
      x = brick.x * BLOCK,
      z = brick.z * BLOCK,
      y = brick.y * BLOCK,
      id = cellAt(x + BLOCK / 2, z + BLOCK / 2);
    if (id < 0 || brick.y < 0 || brick.y >= BUILD_HEIGHT || id === portal)
      return same("Adanın üzerinde bir yer seç.");
    const dest: Box = { x, y, z, w: BLOCK, h: BLOCK, d: BLOCK };
    if (
      touches(dest, p.x, p.z, RADIUS) &&
      y < p.y + HEIGHT &&
      y + BLOCK > p.y + 0.01
    )
      return same("Bir adım geri çekil, sonra kur.");
    if (
      scene.columns[id].some(
        (b) =>
          !b.water &&
          b.y + b.h > y + 0.02 &&
          b.y < y + BLOCK - 0.02 &&
          touches(b, x + BLOCK / 2, z + BLOCK / 2, BLOCK * 0.49),
      )
    )
      return same("Burada zaten bir blok var.");
    return {
      world: {
        ...world,
        bricks: [...(world.bricks ?? []), brick],
        pack: world.pack - Number(!world.freeBuild),
        moves: world.moves + 1,
      },
      say: "Blok yerinde.",
    };
  }
  if (solid.brick) return same("Bu plan için zemine bak.");
  return act(world, tool, solid.id, plan, true);
}
