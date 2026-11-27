import { beam, box, polygon, rotated, type Mesh, type Point } from "./geometry";
import {
  GUARDIAN_RADIUS,
  MAX_HEALTH,
  SPRING_LUNGE,
  SPRING_REACH,
  TARGET_TIMES,
  type SkyTarget,
  type SkyWorld,
} from "./world";

const circle = Math.PI * 2;
const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));

function phaseProgress(t: SkyTarget) {
  if (t.kind === "crate") return 0;
  return clamp(1 - t.phaseTime / TARGET_TIMES[t.kind][t.phase], 0, 1);
}

// Ground cues stop at the edge of the target's bank. The outline always
// shows the full danger area, including during the wind-up.
function ground(t: SkyTarget, x: number, z: number, raise = 0): Point {
  const b = t.bank;
  return [
    clamp(x, b.x - b.w / 2, b.x + b.w / 2),
    b.y + 0.038 + raise,
    clamp(z, b.z - b.d / 2, b.z + b.d / 2),
  ];
}

function groundRing(
  mesh: Mesh,
  t: SkyTarget,
  x: number,
  z: number,
  r: number,
  w: number,
  color: string,
  broken = false,
) {
  const segments = 32;
  for (let i = 0; i < segments; i++) {
    if (broken && i % 4 === 3) continue;
    const a = (circle * i) / segments,
      b = (circle * (i + 1)) / segments;
    const point = (s: number, d: number) =>
      ground(t, x + Math.sin(s) * d, z + Math.cos(s) * d);
    polygon(
      mesh,
      [point(a, r - w), point(a, r), point(b, r), point(b, r - w)],
      color,
    );
  }
}

function springCharge(mesh: Mesh, t: SkyTarget, progress: number) {
  const b = t.bank,
    sx = t.warnX,
    sz = t.warnZ,
    alongX = Math.sin(t.heading),
    alongZ = Math.cos(t.heading);
  const track = (distance: number, side: number, raise = 0) => {
    const px = clamp(
      sx + alongX * distance,
      b.x - b.w / 2 + 0.45,
      b.x + b.w / 2 - 0.45,
    );
    const pz = clamp(
      sz + alongZ * distance,
      b.z - b.d / 2 + 0.45,
      b.z + b.d / 2 - 0.45,
    );
    return ground(t, px + alongZ * side, pz - alongX * side, raise);
  };
  const end = track(SPRING_LUNGE, 0);
  const tint = t.phase === "attack" ? "#f8885b" : "#edaa52";
  for (const side of [-1, 1]) {
    const outer = side * SPRING_REACH,
      inner = outer - side * 0.075;
    for (let i = 0; i < 5; i++) {
      const from = (SPRING_LUNGE * i) / 5,
        to = from + SPRING_LUNGE * 0.17;
      polygon(
        mesh,
        [
          track(from, outer),
          track(to, outer),
          track(to, inner),
          track(from, inner),
        ],
        tint,
      );
    }
  }
  groundRing(mesh, t, end[0], end[2], SPRING_REACH, 0.075, tint, true);
  for (let i = 1; i <= 2; i++) {
    const z = (SPRING_LUNGE * i) / 3;
    polygon(
      mesh,
      [
        track(z - 0.29, -0.3, 0.008),
        track(z, 0, 0.008),
        track(z - 0.29, 0.3, 0.008),
        track(z - 0.08, 0.3, 0.008),
        track(z + 0.21, 0, 0.008),
        track(z - 0.08, -0.3, 0.008),
      ],
      i / 2 <= progress ? "#fff0c4" : tint,
    );
  }
}

export function attackGround(mesh: Mesh, t: SkyTarget) {
  if (!t.alive || (t.phase !== "warn" && t.phase !== "attack")) return;
  const progress = phaseProgress(t);
  if (t.kind === "spring") {
    springCharge(mesh, t, progress);
    return;
  }
  if (t.kind !== "guardian") return;
  const attacking = t.phase === "attack",
    color = attacking ? "#c35349" : "#a85039";
  groundRing(
    mesh,
    t,
    t.x,
    t.z,
    GUARDIAN_RADIUS,
    attacking ? 0.18 : 0.13,
    color,
    !attacking,
  );
  const inner = attacking
    ? 0.65 + (GUARDIAN_RADIUS - 0.65) * progress
    : 0.72 + 1.35 * progress;
  groundRing(
    mesh,
    t,
    t.x,
    t.z,
    inner,
    attacking ? 0.22 : 0.07,
    attacking ? "#fff0c7" : "#ba7546",
    true,
  );
  for (let i = 0; i < 8; i++) {
    const a = (circle * i) / 8;
    const p = (d: number, s: number) =>
      ground(
        t,
        t.x + Math.sin(a) * d + Math.cos(a) * s,
        t.z + Math.cos(a) * d - Math.sin(a) * s,
        0.006,
      );
    polygon(
      mesh,
      [
        p(GUARDIAN_RADIUS - 0.17, -0.11),
        p(GUARDIAN_RADIUS - 0.47, 0),
        p(GUARDIAN_RADIUS - 0.17, 0.11),
      ],
      color,
    );
  }
}

export function guardian(mesh: Mesh, t: SkyTarget, heading: number) {
  const { x, y, z, phase } = t,
    progress = phaseProgress(t);
  const low =
    phase === "attack" ? 0.26 : phase === "rest" ? 0.11 * (1 - progress) : 0;
  const raised =
    phase === "warn"
      ? 0.34 + 0.9 * progress
      : phase === "attack"
        ? 0
        : phase === "rest"
          ? 0.12 * progress
          : 0.12;
  const at = (dx: number, dy: number, dz: number) =>
    rotated(x, y, z, dx, dy, dz, heading);
  const brick = (
    dx: number,
    dy: number,
    dz: number,
    w: number,
    h: number,
    d: number,
    side: string,
    top = side,
  ) => {
    const c = at(dx, dy, dz);
    box(mesh, c[0], c[1], c[2], w, h, d, side, heading, top);
  };
  const granite = t.hitTime > 0.15 ? "#c2bd9c" : "#8a9da0",
    slate = "#586f76",
    moss = "#95ae87";
  const eye = phase === "warn" || phase === "attack" ? "#ffcd70" : "#87e4da";
  brick(0, 0.45 - low, 0, 0.89, 0.7, 0.61, granite);
  for (const side of [-1, 1]) {
    brick(side * 0.27, 0.1, 0.04, 0.39, 0.32, 0.46, slate);
    brick(side * 0.27, 0.01, 0.1, 0.46, 0.17, 0.56, granite);
    const shoulder = at(side * 0.39, 1.04 - low, 0),
      elbow = at(side * 0.68, 0.78 + raised * 0.3 - low, 0);
    const fist = at(side * (0.71 + raised * 0.07), 0.36 + raised - low, 0.16);
    beam(mesh, shoulder, elbow, 0.25, slate);
    beam(mesh, elbow, fist, 0.23, "#697d7d");
    brick(
      side * (0.71 + raised * 0.07),
      0.26 + raised - low,
      0.16,
      0.46,
      0.4,
      0.5,
      granite,
    );
    brick(
      side * (0.71 + raised * 0.07),
      0.54 + raised - low,
      0.16,
      0.48,
      0.1,
      0.52,
      "#c79b64",
    );
  }
  brick(0, 1.13 - low, 0, 0.83, 0.47, 0.72, granite, moss);
  brick(0, 1.49 - low, -0.025, 0.93, 0.14, 0.77, "#627c75", moss);
  brick(0, 1.26 - low, 0.366, 0.64, 0.16, 0.045, slate);
  for (const side of [-1, 1])
    brick(
      side * 0.17,
      1.29 - low,
      0.395,
      0.11,
      phase === "rest" ? 0.045 : 0.08,
      0.022,
      eye,
    );
  brick(0, 0.78 - low, 0.325, 0.5, 0.13, 0.06, "#6a7977");
  brick(0, 0.82 - low, 0.365, 0.32, 0.04, 0.018, eye);
}

// A quiet open shield: the bear stays fully visible throughout immunity.
export function protectiveShield(mesh: Mesh, world: SkyWorld, yaw: number) {
  if (world.invulnerableTime <= 0 || world.gameOver) return;
  const p = world.player,
    r = 0.67,
    fade = Math.min(1, world.invulnerableTime * 3);
  for (const side of [-1, 1]) {
    for (let n = 0; n < 8; n++) {
      const point = (step: number, inset: number): Point => {
        const angle = (-0.39 + step * 0.098) * Math.PI;
        return rotated(
          p.x,
          p.y,
          p.z,
          side * Math.cos(angle) * (r - inset),
          0.82 + Math.sin(angle) * (0.96 - inset),
          -0.1,
          yaw,
        );
      };
      polygon(
        mesh,
        [
          point(n, 0),
          point(n + 1, 0),
          point(n + 1, 0.055 * fade),
          point(n, 0.055 * fade),
        ],
        "#a9f1e4",
      );
    }
  }
}

const heartOutline = [
  [0, 0.19],
  [-0.17, 0.35],
  [-0.32, 0.33],
  [-0.43, 0.21],
  [-0.43, 0.04],
  [-0.34, -0.11],
  [0, -0.42],
  [0.34, -0.11],
  [0.43, 0.04],
  [0.43, 0.21],
  [0.32, 0.33],
  [0.17, 0.35],
];
export function healingHeart(
  mesh: Mesh,
  world: SkyWorld,
  time: number,
  yaw: number,
) {
  if (world.heartTaken) return;
  const { x, y, z } = world.stage.heart;
  const available = world.health < MAX_HEALTH;
  const cy = y + 0.045 * Math.sin(time * 2);
  const point = (dx: number, dy: number, dz: number) =>
    rotated(x, cy, z, dx, dy, dz, yaw);
  const rim = heartOutline.map(([dx, dy]) => point(dx, dy, 0));
  const middle = point(0, -0.02, -0.13),
    back = point(0, -0.02, 0.12);
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length;
    polygon(
      mesh,
      [middle, rim[i], rim[j]],
      available
        ? i < 6
          ? "#fb8b99"
          : "#e96986"
        : i < 6
          ? "#d893a3"
          : "#bf7e93",
    );
    polygon(mesh, [back, rim[j], rim[i]], "#ab627c");
  }
  const ink = available ? "#fff6d9" : "#eed4ce";
  const cross = (dx: number, dy: number, w: number, h: number) =>
    polygon(
      mesh,
      [
        point(dx - w / 2, dy - h / 2, -0.14),
        point(dx + w / 2, dy - h / 2, -0.14),
        point(dx + w / 2, dy + h / 2, -0.14),
        point(dx - w / 2, dy + h / 2, -0.14),
      ],
      ink,
    );
  cross(0, 0, 0.27, 0.09);
  cross(0, 0, 0.09, 0.28);
}
