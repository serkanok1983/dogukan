import type { Point } from "../../sky/geometry";
import {
  canBuildAt,
  FIXTURES,
  gridAt,
  groundAt,
  partVolumes,
  RESOURCE_NODES,
  SPAWN,
  WATER_Y,
  WORLD_LIMIT,
  type Part,
  type ResourceNode,
  type Volume,
} from "./terrain";

export const EYE_HEIGHT = 1.52;
const BODY_HEIGHT = 1.72,
  RADIUS = 0.27,
  STEP = 0.28,
  REACH = 5.6;
const clamp = (n: number, low: number, high: number) =>
  Math.max(low, Math.min(high, n));
export type Pose = {
  x: number;
  y?: number;
  z: number;
  yaw: number;
  pitch: number;
};
type Source =
  | { kind: "resource"; node: ResourceNode; id: string }
  | { kind: "part"; part: Part }
  | { kind: "fixture" };
type Collider = Volume & { source: Source };
export type Hit = (
  | { kind: "ground"; gx: number; gz: number }
  | Exclude<Source, { kind: "fixture" }>
) & { point: Point; face: Point; distance: number };
export function resourceVolume(node: ResourceNode): Volume {
  const tree = node.kind === "tree",
    s = node.size;
  return {
    x: node.x,
    z: node.z,
    y: groundAt(node.x, node.z),
    w: (tree ? 0.72 : 1.43) * s,
    d: (tree ? 0.72 : 1.32) * s,
    h: (tree ? 3.27 : 1.35) * s,
  };
}
export function createScene(
  depleted: ReadonlySet<string>,
  parts: readonly Part[],
) {
  const solids: Collider[] = FIXTURES.map((v) => ({
    ...v,
    source: { kind: "fixture" },
  }));
  for (const node of RESOURCE_NODES) {
    if (!depleted.has(node.id))
      solids.push({
        ...resourceVolume(node),
        source: { kind: "resource", id: node.id, node },
      });
  }
  for (const part of parts) {
    for (const extent of partVolumes(part))
      solids.push({ ...extent, source: { kind: "part", part } });
  }
  // Index by exposed area. Placed neighbourhoods can contain hundreds of small frames.
  const bins = new Map<number, Collider[]>();
  for (const b of solids) {
    for (
      let x = bucket(b.x - b.w / 2 - RADIUS);
      x <= bucket(b.x + b.w / 2 + RADIUS);
      x++
    )
      for (
        let z = bucket(b.z - b.d / 2 - RADIUS);
        z <= bucket(b.z + b.d / 2 + RADIUS);
        z++
      ) {
        const k = key(x, z),
          list = bins.get(k);
        if (list) list.push(b);
        else bins.set(k, [b]);
      }
  }
  return { depleted, parts, solids, bins };
}
export type Scene = ReturnType<typeof createScene>;
const bucket = (n: number) => Math.floor(n / 6);
const key = (x: number, z: number) => (x + 40) * 256 + z + 40;
const touches = (v: Volume, x: number, z: number) =>
  Math.abs(x - v.x) < v.w / 2 + RADIUS && Math.abs(z - v.z) < v.d / 2 + RADIUS;
const local = (scene: Scene, x: number, z: number) =>
  scene.bins.get(key(bucket(x), bucket(z))) ?? [];
export function createWalker(pose?: Pose | null, scene?: Scene) {
  const valid =
    pose &&
    [pose.x, pose.z, pose.yaw, pose.pitch].every(Number.isFinite) &&
    Math.max(Math.abs(pose.x), Math.abs(pose.z)) < WORLD_LIMIT;
  const start = valid ? pose : SPAWN;
  let { x, z } = start;
  let y = groundAt(x, z);
  if (scene && valid) {
    const savedY = Number.isFinite(pose.y) ? pose.y! : y;
    for (const b of local(scene, x, z))
      if (touches(b, x, z) && b.y + b.h <= savedY + STEP)
        y = Math.max(y, b.y + b.h);
    if (
      local(scene, x, z).some(
        (b) =>
          touches(b, x, z) && b.y < y + BODY_HEIGHT && b.y + b.h > y + 0.03,
      )
    ) {
      x = SPAWN.x;
      z = SPAWN.z;
      y = groundAt(x, z);
    }
  }
  return {
    x,
    y,
    z,
    yaw: start.yaw,
    pitch: clamp(start.pitch, -1.22, 1.29),
    vx: 0,
    vz: 0,
    vy: 0,
    grounded: true,
    bob: 0,
    coyote: 0.09,
    jumpBuffer: 0,
  };
}
export type Walker = ReturnType<typeof createWalker>;
export const eye = (p: Walker) => p.y + EYE_HEIGHT;
export const poseOf = (p: Walker) => ({
  x: p.x,
  y: p.y,
  z: p.z,
  yaw: p.yaw,
  pitch: p.pitch,
});
export function playerIntersects(p: Walker, part: Part) {
  return partVolumes(part).some(
    (b) =>
      touches(b, p.x, p.z) && b.y < p.y + BODY_HEIGHT && b.y + b.h > p.y + STEP,
  );
}
export function jumpWalker(p: Walker) {
  p.jumpBuffer = 0.12;
  if (p.coyote <= 0 && !p.grounded) return false;
  p.vy = 6;
  p.grounded = false;
  p.jumpBuffer = 0;
  p.coyote = 0;
  return true;
}
export function updateWalker(
  p: Walker,
  input: { forward: number; strafe: number },
  dt: number,
  scene: Scene,
) {
  const time = clamp(dt, 0, 0.1);
  const steps = Math.ceil(time / 0.025);
  for (let i = 0; i < steps; i++) step(p, input, time / steps, scene);
}
function step(
  p: Walker,
  { forward, strafe }: { forward: number; strafe: number },
  dt: number,
  scene: Scene,
) {
  const speed = p.y < WATER_Y + 0.03 ? 3.2 : 5.5;
  const norm = Math.max(1, Math.hypot(forward, strafe));
  const ease = 1 - Math.exp(-dt * (p.grounded ? 15 : 7));
  p.vx +=
    (((Math.sin(p.yaw) * forward + Math.cos(p.yaw) * strafe) * speed) / norm -
      p.vx) *
    ease;
  p.vz +=
    (((Math.cos(p.yaw) * forward - Math.sin(p.yaw) * strafe) * speed) / norm -
      p.vz) *
    ease;
  function move(nextX: number, nextZ: number) {
    const x = clamp(nextX, -WORLD_LIMIT + RADIUS, WORLD_LIMIT - RADIUS);
    const z = clamp(nextZ, -WORLD_LIMIT + RADIUS, WORLD_LIMIT - RADIUS);
    const boxes = local(scene, x, z);
    let level = Math.max(p.y, groundAt(x, z));
    for (const b of boxes) {
      if (
        !touches(b, x, z) ||
        b.y >= p.y + BODY_HEIGHT - 0.005 ||
        b.y + b.h <= p.y + 0.01
      )
        continue;
      if (b.y + b.h - p.y > STEP || !p.grounded) return;
      level = Math.max(level, b.y + b.h);
    }
    if (
      level > p.y + STEP ||
      (level > p.y &&
        boxes.some(
          (b) =>
            touches(b, x, z) &&
            b.y >= p.y + BODY_HEIGHT - 0.005 &&
            b.y < level + BODY_HEIGHT,
        ))
    )
      return;
    p.x = x;
    p.z = z;
    p.y = level;
  }
  move(p.x + p.vx * dt, p.z);
  move(p.x, p.z + p.vz * dt);
  const boxes = local(scene, p.x, p.z),
    before = p.y;
  p.vy -= 16 * dt;
  p.y += p.vy * dt;
  let floor = groundAt(p.x, p.z);
  for (const b of boxes) {
    if (!touches(b, p.x, p.z)) continue;
    if (b.y + b.h <= before + 0.015) floor = Math.max(floor, b.y + b.h);
    if (
      p.vy > 0 &&
      b.y >= before + BODY_HEIGHT - 0.01 &&
      p.y + BODY_HEIGHT > b.y
    ) {
      p.y = b.y - BODY_HEIGHT;
      p.vy = 0;
    }
  }
  p.grounded = p.y <= floor + 0.008 && p.vy <= 0;
  if (p.grounded) {
    p.y = floor;
    p.vy = 0;
    p.coyote = 0.09;
    p.bob += Math.hypot(p.vx, p.vz) * dt;
  } else p.coyote = Math.max(0, p.coyote - dt);
  if (p.jumpBuffer > 0) {
    p.jumpBuffer -= dt;
    if (p.grounded) jumpWalker(p);
  }
}
function rayBox(origin: Point, dir: Point, b: Volume, max: number) {
  const lower = [b.x - b.w / 2, b.y, b.z - b.d / 2],
    upper = [b.x + b.w / 2, b.y + b.h, b.z + b.d / 2];
  let near = 0,
    far = max,
    axis = 0;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(dir[i]) < 0.00001) {
      if (origin[i] < lower[i] || origin[i] > upper[i]) return null;
    } else {
      const a = (lower[i] - origin[i]) / dir[i],
        c = (upper[i] - origin[i]) / dir[i];
      const entry = Math.min(a, c);
      if (entry > near) {
        near = entry;
        axis = i;
      }
      far = Math.min(far, Math.max(a, c));
      if (near > far) return null;
    }
  }
  if (near < 0.015) return null;
  const face: Point = [0, 0, 0];
  face[axis] = -Math.sign(dir[axis]);
  return { distance: near, face };
}
function trace(
  origin: Point,
  dir: Point,
  scene: Scene,
  limit: number,
): Hit | null {
  let distance = limit,
    closest: Collider | undefined,
    face: Point = [0, 1, 0];
  for (const b of scene.solids) {
    if (
      Math.abs(b.x - origin[0]) > limit + b.w / 2 ||
      Math.abs(b.z - origin[2]) > limit + b.d / 2
    )
      continue;
    const hit = rayBox(origin, dir, b, distance);
    if (hit && hit.distance < distance) {
      closest = b;
      distance = hit.distance;
      face = hit.face;
    }
  }
  const at = (t: number): Point => [
    origin[0] + dir[0] * t,
    origin[1] + dir[1] * t,
    origin[2] + dir[2] * t,
  ];
  for (let last = 0; last < distance; last += 0.25) {
    let t = Math.min(distance, last + 0.25);
    const pos = at(t);
    if (pos[1] > groundAt(pos[0], pos[2])) continue;
    let lo = last;
    for (let n = 0; n < 8; n++) {
      const mid = (lo + t) / 2,
        p = at(mid);
      if (p[1] > groundAt(p[0], p[2])) lo = mid;
      else t = mid;
    }
    const point = at(t);
    return {
      kind: "ground",
      point,
      face: [0, 1, 0],
      distance: t,
      ...gridAt(point[0], point[2]),
    };
  }
  if (!closest || closest.source.kind === "fixture") return null;
  return { ...closest.source, point: at(distance), distance, face };
}
export function aimAt(p: Walker, scene: Scene): Hit | null {
  const c = Math.cos(p.pitch);
  return trace(
    [p.x, eye(p), p.z],
    [Math.sin(p.yaw) * c, -Math.sin(p.pitch), Math.cos(p.yaw) * c],
    scene,
    REACH,
  );
}
// Thumbstick-friendly assist only considers nearby resources inside a narrow
// aiming cone; a wall or hillside between the player and the object wins the ray.
export function nearbyResource(p: Walker, scene: Scene): Hit | null {
  const origin: Point = [p.x, eye(p), p.z],
    c = Math.cos(p.pitch);
  const forward: Point = [
    Math.sin(p.yaw) * c,
    -Math.sin(p.pitch),
    Math.cos(p.yaw) * c,
  ];
  let best: Hit | null = null,
    score = 0;
  for (const b of scene.solids) {
    if (b.source.kind !== "resource") continue;
    const dx = b.x - p.x,
      dz = b.z - p.z,
      dy = clamp(eye(p), b.y + 0.3, b.y + b.h - 0.1) - eye(p);
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.01 || len > 4.3) continue;
    const dir: Point = [dx / len, dy / len, dz / len],
      dot = dir[0] * forward[0] + dir[1] * forward[1] + dir[2] * forward[2];
    const weight = dot - len * 0.02;
    if (dot < 0.9 || weight <= score) continue;
    const hit = trace(origin, dir, scene, len + 0.2);
    if (hit?.kind === "resource" && hit.id === b.source.id) {
      best = hit;
      score = weight;
    }
  }
  return best;
}
export function buildCell(p: Walker, scene: Scene) {
  const hit = aimAt(p, scene);
  if (hit?.kind === "part") return { gx: hit.part.gx, gz: hit.part.gz };
  if (hit?.kind === "ground")
    return canBuildAt(hit.gx, hit.gz) ? { gx: hit.gx, gz: hit.gz } : null;
  if (hit) return null;
  const cell = gridAt(p.x + Math.sin(p.yaw) * 2.5, p.z + Math.cos(p.yaw) * 2.5);
  return canBuildAt(cell.gx, cell.gz) ? cell : null;
}
