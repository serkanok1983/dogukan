import {
  beam,
  box,
  disk,
  loft,
  oval,
  polygon,
  prism,
  ring,
  type Face,
  type Mesh,
  type Point,
} from "./geometry";
import { routeActionAt, type RouteAction, type StoryMark } from "./story";
import type { SkyWorld, Stage, Vec3 } from "./world";

const tau = Math.PI * 2;
const ink = "#233644";
const moon = "#f9eac1";
const mint = "#89efd1";
const amber = "#ffda85";

export function firefly(mesh: Mesh, time: number) {
  const bob = 0.06 * Math.sin(time * 1.9),
    stroke = 0.1 * Math.sin(time * 5.2);
  // The lantern extends to the side, in view even as Kıvıl turns to greet the bear.
  oval(mesh, -0.23, 0.85 + bob, -0.26, 0.26, 0.21, 0.36, "#98985a");
  oval(mesh, -0.4, 0.76 + bob, -0.42, 0.29, 0.22, 0.31, "#f3cd70");
  oval(mesh, -0.48, 0.72 + bob, -0.54, 0.22, 0.16, 0.2, "#fff2a5");
  for (const s of [-1, 1]) {
    const tip: Point = [s * (0.65 + stroke), 1.27 + bob, -0.27];
    loft(
      mesh,
      ring(tip[0], tip[1], tip[2], 0.08, 0.07, 6),
      ring(s * 0.22, 1.08 + bob, -0.03, 0.15, 0.29, 6),
      "#8fbcb3",
      "#bed9c0",
    );
    for (const z of [-0.17, 0.08])
      beam(
        mesh,
        [s * 0.16, 0.98 + bob, z],
        [s * 0.36, 0.75 + bob, z + 0.08],
        0.042,
        "#57594b",
      );
  }
  oval(mesh, 0, 1.07 + bob, 0.02, 0.26, 0.21, 0.26, "#6a7962");
  oval(mesh, 0, 1.29 + bob, 0.15, 0.29, 0.24, 0.27, "#99795c");
  for (const s of [-1, 1]) {
    oval(mesh, s * 0.14, 1.32 + bob, 0.345, 0.073, 0.086, 0.052, moon);
    oval(mesh, s * 0.145, 1.33 + bob, 0.397, 0.043, 0.057, 0.028, ink);
    beam(
      mesh,
      [s * 0.1, 1.48 + bob, 0.16],
      [s * 0.25, 1.68 + bob, 0.2],
      0.038,
      "#4c544c",
    );
    oval(mesh, s * 0.26, 1.68 + bob, 0.21, 0.041, 0.041, 0.04, "#e5ce7b");
  }
}

export function treeFrog(mesh: Mesh, time: number) {
  const breath = 0.025 * Math.sin(time * 2);
  for (const s of [-1, 1]) {
    oval(mesh, s * 0.38, 0.34, -0.12, 0.27, 0.23, 0.3, "#639774");
    beam(mesh, [s * 0.4, 0.34, -0.14], [s * 0.55, 0.13, 0.14], 0.14, "#86ae7c");
    beam(mesh, [s * 0.3, 0.66, 0.16], [s * 0.41, 0.13, 0.27], 0.13, "#8cbd83");
    for (let k = -1; k <= 1; k++) {
      const toe: Point = [
        s * (0.46 + k * 0.12),
        0.085,
        0.46 + 0.034 * (1 - Math.abs(k)),
      ];
      beam(mesh, [s * 0.42, 0.13, 0.26], toe, 0.055, "#a5c48b");
      oval(mesh, ...toe, 0.07, 0.036, 0.074, "#e8c386");
    }
  }
  oval(mesh, 0, 0.58 + breath, 0, 0.4, 0.34, 0.32, "#8bb476");
  oval(mesh, 0, 0.58 + breath, 0.2, 0.28, 0.24, 0.15, "#d7d49a");
  oval(mesh, 0, 0.99 + breath, 0.09, 0.51, 0.31, 0.34, "#92c180");
  for (const s of [-1, 1]) {
    oval(mesh, s * 0.28, 1.22 + breath, 0.13, 0.18, 0.18, 0.18, "#7bad77");
    oval(mesh, s * 0.28, 1.25 + breath, 0.26, 0.108, 0.115, 0.085, "#e7cc89");
    box(mesh, s * 0.28, 1.23 + breath, 0.339, 0.136, 0.042, 0.028, ink);
    beam(
      mesh,
      [s * 0.37, 0.97 + breath, 0.292],
      [s * 0.16, 0.93 + breath, 0.397],
      0.034,
      "#537759",
    );
  }
  beam(
    mesh,
    [-0.16, 0.93 + breath, 0.398],
    [0.16, 0.93 + breath, 0.398],
    0.031,
    "#537759",
  );
}

export function bat(mesh: Mesh, time: number) {
  const flap = 0.13 * Math.sin(time * 3.0),
    bob = 0.052 * Math.sin(time * 2.1);
  for (const s of [-1, 1]) {
    const root: Point = [s * 0.2, 0.98 + bob, -0.04],
      wrist: Point = [s * 0.6, 1.28 + flap + bob, -0.08];
    const tip: Point = [s * 0.99, 1.1 + flap + bob, -0.17],
      first: Point = [s * 0.78, 0.97 + flap + bob, -0.12];
    const second: Point = [s * 0.68, 0.73 + flap + bob, -0.11],
      third: Point = [s * 0.47, 0.87 + bob, -0.06],
      heel: Point = [s * 0.28, 0.63 + bob, -0.04];
    polygon(mesh, [wrist, tip, first], "#917fa1");
    polygon(mesh, [wrist, first, second], "#8c789b");
    polygon(mesh, [wrist, second, third], "#a08bad");
    polygon(mesh, [wrist, third, heel], "#8c789b");
    polygon(mesh, [root, wrist, heel], "#746783");
    beam(mesh, root, wrist, 0.042, "#5e566e");
    beam(mesh, wrist, tip, 0.037, "#5e566e");
  }
  oval(mesh, 0, 0.92 + bob, 0, 0.28, 0.3, 0.24, "#827889");
  oval(mesh, 0, 0.87 + bob, 0.17, 0.15, 0.18, 0.09, "#cdbba9");
  oval(mesh, 0, 1.28 + bob, 0.04, 0.34, 0.25, 0.26, "#918290");
  for (const s of [-1, 1]) {
    const outer: Point = [s * 0.34, 1.37 + bob, 0.13],
      apex: Point = [s * 0.28, 1.78 + bob, 0.06],
      inner: Point = [s * 0.11, 1.47 + bob, 0.16];
    polygon(mesh, [outer, apex, inner], "#a99aab");
    polygon(
      mesh,
      [
        [s * 0.29, 1.43 + bob, 0.139],
        [s * 0.265, 1.65 + bob, 0.101],
        [s * 0.18, 1.47 + bob, 0.154],
      ],
      "#726276",
    );
    oval(mesh, s * 0.16, 1.31 + bob, 0.261, 0.068, 0.071, 0.039, ink);
  }
  oval(mesh, 0, 1.2 + bob, 0.268, 0.13, 0.088, 0.077, "#c6aaa8");
  oval(mesh, 0, 1.23 + bob, 0.341, 0.065, 0.041, 0.025, "#534e60");
}

export function isNightVoyage(biome: Stage["biome"]) {
  return biome === "glade" || biome === "dew" || biome === "orrery";
}

function cue(mesh: Mesh, face: Face, action: RouteAction, color: string) {
  if (action === "step") {
    const toe: Face = (x, y) => face(x * 0.56 + 0.11, y * 0.74 + 0.22),
      heel: Face = (x, y) => face(x * 0.45 - 0.08, y * 0.33 - 0.52);
    disk(mesh, toe, 0.72, color, 8);
    disk(mesh, heel, 0.64, color, 7);
  } else {
    polygon(
      mesh,
      [
        face(-0.45, -0.26),
        face(0.46, -0.26),
        face(0.49, 0.28),
        face(-0.42, 0.28),
      ],
      color,
    );
    for (let i = 0; i < 3; i++) {
      const x = -0.42 + i * 0.32;
      polygon(
        mesh,
        [
          face(x, 0.19),
          face(x + 0.26, 0.19),
          face(x + 0.26, 0.54),
          face(x, 0.54),
        ],
        color,
      );
    }
    polygon(
      mesh,
      [
        face(-0.68, 0.2),
        face(-0.4, 0.12),
        face(-0.28, -0.16),
        face(-0.53, -0.24),
      ],
      color,
    );
    polygon(
      mesh,
      [
        face(-0.3, -0.43),
        face(0.35, -0.43),
        face(0.35, -0.27),
        face(-0.3, -0.27),
      ],
      color,
    );
  }
}

function arrow(mesh: Mesh, face: Face, direction: number, hex: string) {
  const p = (u: number, v: number) => face(u * direction, v);
  polygon(
    mesh,
    [p(-0.42, -0.07), p(0.09, -0.07), p(0.09, 0.07), p(-0.42, 0.07)],
    hex,
  );
  polygon(mesh, [p(0.045, -0.19), p(0.42, 0), p(0.045, 0.19)], hex);
}

function inset(face: Face, x: number, y: number, scale: number): Face {
  return (u, v) => face(x + u * scale, y + v * scale);
}

function stationPlate(
  mesh: Mesh,
  face: Face,
  mark: StoryMark,
  filled: number,
  done: boolean,
) {
  const route = mark.route!;
  const active = filled > 0 && !done;
  arrow(
    mesh,
    inset(face, 0, 0.2, 1.1),
    mark.symbol === "left" ? -1 : 1,
    done ? mint : moon,
  );
  for (let i = 0; i < route.count; i++) {
    const x = (i - (route.count - 1) / 2) * 0.35;
    const token = inset(face, x, -0.2, 1);
    // One token per action, read from left to right. The current token only lights after a first input.
    const action = routeActionAt(route, i);
    const lit = i < filled || done;
    const border = lit ? mint : active && i === filled ? amber : "#b6bbad";
    disk(mesh, token, 0.157, border, action === "step" ? 12 : 8);
    const middle: Face = (a, b) => {
      const p = token(a, b);
      return [p[0], p[1] + 0.004, p[2] - 0.008];
    };
    disk(
      mesh,
      middle,
      0.122,
      lit ? "#438978" : "#455366",
      action === "step" ? 12 : 8,
    );
    const imprint: Face = (a, b) => {
      const p = middle(a * 0.136, b * 0.136);
      return [p[0], p[1] + 0.003, p[2] - 0.008];
    };
    cue(mesh, imprint, action, lit ? "#c3fae3" : moon);
  }
}

export function nightStation(
  mesh: Mesh,
  mark: StoryMark,
  biome: Stage["biome"],
  filled: number,
  done: boolean,
  time: number,
) {
  const route = mark.route;
  if (!route) return;
  const sequence = route.pattern ?? [route.action];
  const hasPad = sequence.includes("step"),
    hasBell = sequence.includes("punch");
  const current = routeActionAt(route, Math.min(filled, route.count - 1));
  const highlight = (action: RouteAction) =>
    done ? mint : action === current ? amber : "#8496a2";
  const { x, y, z } = mark;
  if (hasPad) {
    const slide = filled > 0 ? 0.035 : 0;
    const plate =
      (lift: number): Face =>
      (u, v) => [
        x + u,
        y + 0.28 - slide + lift + v * 0.34,
        z + v * 0.92 - (hasBell ? 0.12 : 0),
      ];
    const r = 0.89;
    disk(mesh, plate(0), r, highlight("step"), 12);
    disk(mesh, plate(0.018), r - 0.09, done ? "#3a6c61" : "#374e59", 12);
    if (hasBell) {
      cue(mesh, inset(plate(0.038), 0, -0.08, 0.57), "step", highlight("step"));
    } else {
      stationPlate(mesh, plate(0.043), mark, filled, done);
      // An instep in the front edge identifies the action before the token row is close enough to read.
      cue(mesh, inset(plate(0.042), 0, -0.54, 0.17), "step", highlight("step"));
    }
  }
  if (hasBell) {
    const raisedZ = z + (hasPad ? 0.47 : 0.1);
    const height = hasPad ? 1.2 : 1.13;
    const p =
      (d: number): Face =>
      (u, v) => [x + u, y + height + v, raisedZ + d + 0.19 * v];
    const back =
      biome === "orrery" ? "#74717e" : biome === "dew" ? "#709898" : "#776957";
    for (const s of [-1, 1])
      beam(
        mesh,
        [x + s * 0.51, y + 0.13, raisedZ + 0.17],
        [x + s * 0.39, y + height + 0.09, raisedZ + 0.16],
        0.15,
        back,
      );
    const rim = highlight("punch");
    const outline = (face: Face): Point[] =>
      [
        [-0.76, -0.42],
        [-0.84, -0.14],
        [-0.84, 0.23],
        [-0.67, 0.46],
        [0.67, 0.46],
        [0.84, 0.23],
        [0.84, -0.14],
        [0.76, -0.42],
      ].map(([u, v]) => face(u, v));
    loft(mesh, outline(p(0.15)), outline(p(-0.1)), back, rim);
    const panel: Face = (u, v) => p(-0.123)(u * 0.93, v * 0.85);
    polygon(mesh, outline(panel), done ? "#3a6863" : "#394657");
    stationPlate(mesh, p(-0.15), mark, filled, done);
    // A separate pad beneath the counter panel remains visible when the bear stands on the tread.
    const target =
      (lift: number): Face =>
      (u, v) => [
        x + u,
        y + height - 0.63 + v,
        raisedZ - 0.15 - lift + 0.16 * v,
      ];
    disk(mesh, target(0), 0.27, rim, 8);
    cue(
      mesh,
      inset(target(0.025), 0, 0, 0.31),
      "punch",
      done || current === "punch" ? ink : "#e1ddc7",
    );
    if (biome === "glade") {
      for (const s of [-1, 1])
        polygon(
          mesh,
          [
            [x + s * 0.38, y + 0.54, raisedZ],
            [x + s * 0.65, y + 0.76, raisedZ],
            [x + s * 0.43, y + 0.67, raisedZ - 0.12],
          ],
          "#739b79",
        );
    } else if (biome === "dew") {
      prism(
        mesh,
        x,
        y + height + 0.47,
        raisedZ,
        0.1,
        0.17,
        0.055,
        done ? "#afeee1" : "#94c4c5",
        7,
      );
    } else {
      const hand: Face = (u, v) => [
        x + u,
        y + height + 0.56 + v,
        raisedZ - 0.13,
      ];
      disk(mesh, hand, 0.12, "#be9f64", 8);
      const angle = done ? 1.2 : filled * 0.54 + 0.24;
      beam(
        mesh,
        hand(0, 0),
        hand(0.2 * Math.cos(angle), 0.2 * Math.sin(angle)),
        0.035,
        moon,
      );
    }
  } else if (biome === "glade") {
    const open = done ? 1 : 0.18 + 0.2 * filled;
    for (let i = 0; i < 4; i++) {
      const a = (i * tau) / 4;
      oval(
        mesh,
        x + 0.7 * Math.cos(a),
        y + 0.21,
        z + 0.66 * Math.sin(a),
        0.14,
        0.08 + 0.03 * open,
        0.13,
        "#95ad84",
      );
    }
  }
  if (done && biome === "glade") {
    const a = time * 0.95 + mark.z;
    oval(
      mesh,
      x + 0.54 * Math.sin(a),
      y + 1.7 + 0.1 * Math.sin(2 * a),
      z + 0.18 * Math.cos(a),
      0.061,
      0.071,
      0.06,
      "#ffe99c",
    );
  }
}

export function fern(mesh: Mesh, x: number, y: number, z: number, h: number) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * tau,
      dx = Math.sin(a),
      dz = Math.cos(a);
    polygon(
      mesh,
      [
        [x, y, z],
        [
          x + (0.3 * dx + 0.09 * dz) * h,
          y + 0.33 * h,
          z + (0.3 * dz - 0.09 * dx) * h,
        ],
        [x + 0.52 * dx * h, y + 0.56 * h, z + 0.52 * dz * h],
        [
          x + (0.3 * dx - 0.09 * dz) * h,
          y + 0.29 * h,
          z + (0.3 * dz + 0.09 * dx) * h,
        ],
      ],
      i % 2 ? "#648b77" : "#81a88b",
    );
  }
}

const nightAt = (stage: Stage, dx: number, dz: number, dy = 0) => ({
  x: stage.beacon.x + dx,
  z: stage.beacon.z + dz,
  y: stage.beacon.y + dy,
});
const lensAt = (stage: Stage) => nightAt(stage, 5.3, 13, 2.85);
const skyChart = (stage: Stage) => nightAt(stage, 4.4, 12.6, 4.65);
const blossomAt = (stage: Stage, i: number) =>
  nightAt(stage, 8.0 - i * 3.6, 7.1 + i * 2.9, 0.15);

function wireRing(
  mesh: Mesh,
  sample: (a: number) => Point,
  width: number,
  hex: string,
  segments = 22,
) {
  let prev = sample(0);
  for (let i = 1; i <= segments; i++) {
    const next = sample((i * tau) / segments);
    beam(mesh, prev, next, width, hex);
    prev = next;
  }
}
function ground(
  mesh: Mesh,
  p: Vec3,
  rx: number,
  rz: number,
  stone: string,
  turf: string,
) {
  loft(
    mesh,
    ring(p.x, p.y - 3.5, p.z, rx * 0.42, rz * 0.44, 7),
    ring(p.x, p.y, p.z, rx, rz, 7),
    stone,
    turf,
  );
}

export function nightLandmark(mesh: Mesh, stage: Stage) {
  if (stage.biome === "glade") {
    for (let i = 0; i < 3; i++) {
      const p = blossomAt(stage, i);
      ground(mesh, p, 2.4, 1.9, "#63746c", "#82977e");
      beam(
        mesh,
        [p.x, p.y, p.z],
        [p.x - 0.12, p.y + 2.85, p.z],
        0.21,
        "#777a5f",
      );
      for (const s of [-1, 1])
        beam(
          mesh,
          [p.x, p.y + 1.6, p.z],
          [p.x + s * 0.75, p.y + 2.65, p.z],
          0.1,
          "#82926d",
        );
    }
  } else if (stage.biome === "dew") {
    const end = lensAt(stage);
    const source = nightAt(stage, -6.3, 16, 5.6);
    const trough = (f: number): Point => [
      source.x + (end.x - source.x) * f,
      source.y + (end.y + 1.5 - source.y) * f,
      source.z + (end.z - source.z) * f,
    ];
    for (let i = 0; i < 4; i++) {
      const [x, y, z] = trough(i / 3);
      prism(mesh, x, y - 6.2, z, 0.71, 5.6, 0.53, "#8a9e99", 8);
      box(mesh, x, y - 0.77, z, 1.43, 0.39, 1.2, "#adc0ad");
      if (i < 3) {
        const b = trough((i + 1) / 3);
        const r = (b[0] - x) / 2;
        for (let j = 0; j < 10; j++) {
          const v = (k: number): Point => {
            const a = (Math.PI * k) / 10,
              f = (1 - Math.cos(a)) / 2;
            return [
              x + (b[0] - x) * f,
              y - 1.51 + Math.sin(a) * r * 0.59 + (b[1] - y) * f,
              z + (b[2] - z) * f,
            ];
          };
          beam(mesh, v(j), v(j + 1), 0.31, "#a3b8ab");
        }
      }
    }
    for (const s of [-1, 1]) {
      const a = trough(0),
        b = trough(1);
      a[2] += s * 0.45;
      b[2] += s * 0.45;
      beam(mesh, a, b, 0.23, "#91a89e");
    }
    ground(
      mesh,
      { ...end, y: stage.beacon.y - 0.2 },
      2.8,
      2.2,
      "#899c96",
      "#b1bc9d",
    );
    box(mesh, end.x, stage.beacon.y - 0.15, end.z, 0.37, 2.8, 0.48, "#718d8f");
    wireRing(
      mesh,
      (a) => [
        end.x + 1.7 * Math.cos(a),
        end.y + 1.7 * Math.sin(a),
        end.z - 0.56,
      ],
      0.18,
      "#8db0b1",
      30,
    );
  } else if (stage.biome === "orrery") {
    const p = skyChart(stage);
    ground(mesh, { ...p, y: p.y - 4.7 }, 4.3, 3.1, "#73768e", "#a29da6");
    prism(mesh, p.x, p.y - 4.67, p.z, 1.8, 0.4, 1.5, "#9c8a7f", 10);
    prism(mesh, p.x, p.y - 4.28, p.z, 0.9, 1.36, 0.44, "#647588", 8);
    for (const s of [-1, 1]) {
      beam(
        mesh,
        [p.x, p.y - 3, p.z],
        [p.x + s * 2.93, p.y - 0.35, p.z + 0.14],
        0.2,
        "#b29975",
      );
      oval(
        mesh,
        p.x + s * 2.93,
        p.y - 0.35,
        p.z + 0.13,
        0.21,
        0.2,
        0.21,
        "#dfbd85",
      );
    }
  }
}

function flowerLamp(mesh: Mesh, p: Vec3, f: number) {
  const center = p.y + 2.9,
    spread = 0.42 + 0.98 * f,
    color = f > 0 ? "#fff0aa" : "#9f9d85";
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6;
    const pt = (r: number, dy: number, t: number): Point => [
      p.x + Math.cos(t) * r,
      center + dy,
      p.z + Math.sin(t) * r,
    ];
    polygon(
      mesh,
      [
        pt(0.1, -0.22, a),
        pt(spread * 0.62, 0.3, a - 0.34),
        pt(spread, 0.55 - 0.3 * f, a),
        pt(spread * 0.62, 0.3, a + 0.34),
      ],
      i % 2 ? color : f > 0 ? "#ebc58b" : "#aba78e",
    );
  }
  oval(
    mesh,
    p.x,
    center + 0.11,
    p.z,
    0.25 + 0.13 * f,
    0.28 + 0.12 * f,
    0.25 + 0.13 * f,
    f ? "#ffe7a1" : "#7e8b7d",
  );
}

function flowerChart(mesh: Mesh, p: Vec3, fraction: number) {
  const center: Point = [p.x, p.y, p.z - 0.66];
  for (let k = 0; k < 6; k++) {
    const a = (k * tau) / 6 + Math.PI * 0.5;
    const at = (r: number, t: number): Point => [
      p.x + r * Math.cos(t),
      p.y + r * Math.sin(t),
      p.z - 0.66,
    ];
    const tip = at(1.72, a);
    const lit = (k + 1) / 6 <= fraction + 0.001;
    const tone = lit ? "#ffdba2" : "#727b94";
    if (lit) {
      const petal = [
        at(0.24, a),
        at(1.1, a - 0.41),
        at(1.6, a - 0.21),
        tip,
        at(1.6, a + 0.21),
        at(1.1, a + 0.41),
        at(0.24, a),
      ];
      for (let i = 1; i < petal.length; i++)
        beam(mesh, petal[i - 1], petal[i], 0.074, tone);
    }
    oval(mesh, ...tip, lit ? 0.115 : 0.072, lit ? 0.115 : 0.072, 0.085, tone);
  }
  if (fraction === 1) oval(mesh, ...center, 0.26, 0.26, 0.14, "#fff1b9");
}

export function nightSignals(mesh: Mesh, world: SkyWorld, time: number) {
  const { stage } = world,
    story = stage.story;
  if (!story) return;
  const next = world.storyDone.findIndex((d) => !d);
  const beats = story.marks.map((m, i) =>
    world.storyDone[i] ? m.route!.count : next === i ? world.routeCount : 0,
  );
  const max = story.marks.reduce((total, m) => total + m.route!.count, 0);
  const progress = beats.reduce((a, b) => a + b, 0) / max;
  if (stage.biome === "glade") {
    for (let i = 0; i < 3; i++) {
      const p = blossomAt(stage, i),
        fraction = beats[i] / story.marks[i].route!.count;
      flowerLamp(mesh, p, fraction);
      for (let k = 0; k < beats[i] * 2; k++) {
        const a = time * 0.59 + k * 2.19 + i;
        const x = p.x + 1.8 * Math.sin(a) + k * 0.33,
          y = p.y + 1.2 + 0.6 * k + 0.42 * Math.sin(a * 1.4),
          z = p.z + 1.12 * Math.cos(a);
        oval(mesh, x, y, z, 0.08, 0.084, 0.074, "#ffed9e");
      }
    }
    if (progress === 1) {
      for (let i = 0; i < 9; i++) {
        const z = stage.beacon.z - 3 + i * 0.62,
          side = i % 2 ? 1 : -1,
          a = time * 0.8 + i * 0.67;
        oval(
          mesh,
          stage.beacon.x + side * (1.5 + 0.3 * Math.sin(a)),
          stage.beacon.y + 1.0 + 0.29 * Math.sin(a * 1.6),
          z,
          0.084,
          0.082,
          0.08,
          "#ffeda3",
        );
      }
    }
  } else if (stage.biome === "dew") {
    const lens = lensAt(stage),
      source = nightAt(stage, -6.3, 16, 5.6);
    const point = (f: number): Point => [
      source.x + (lens.x - source.x) * f,
      source.y + 0.06 + (lens.y + 1.56 - source.y) * f,
      source.z + (lens.z - source.z) * f,
    ];
    if (progress > 0) {
      beam(mesh, point(0), point(progress), 0.34, "#9ce3df");
      for (let i = 0; i < 3; i++) {
        const f = ((time * 0.2 + i / 3) % 1) * progress;
        const a = point(f);
        a[1] += 0.18;
        const b = point(Math.min(progress, f + 0.035));
        b[1] += 0.18;
        beam(mesh, a, b, 0.07, "#d4f3e4");
      }
    }
    const face: Face = (u, v) => [lens.x + u, lens.y + v, lens.z - 0.61];
    disk(mesh, face, 1.51, "#658995", 24);
    // Fill the fixed lens from the bottom, one counted action at a time.
    const full = 1.48,
      yTop = -full + 2 * full * progress;
    const wet: Face = (u, v) => [lens.x + u, lens.y + v, lens.z - 0.64];
    for (let i = 0; i < 12; i++) {
      const a = -full + (2 * full * i) / 12;
      if (a >= yTop) break;
      const b = Math.min(yTop, a + (2 * full) / 12),
        wa = Math.sqrt(Math.max(0, full * full - a * a)),
        wb = Math.sqrt(Math.max(0, full * full - b * b));
      polygon(
        mesh,
        [wet(-wa, a), wet(wa, a), wet(wb, b), wet(-wb, b)],
        i % 3 === 0 ? "#8dd8d8" : "#87cdd2",
      );
    }
    if (progress === 1)
      beam(
        mesh,
        [lens.x - 0.57, lens.y + 0.62, lens.z - 0.69],
        [lens.x + 0.24, lens.y + 1.13, lens.z - 0.69],
        0.085,
        "#ddf2e5",
      );
  } else if (stage.biome === "orrery") {
    const p = skyChart(stage);
    for (let i = 0; i < 4; i++) {
      const f = beats[i] / story.marks[i].route!.count,
        r = 2.08 + i * 0.32;
      const tilt =
        (1 - f) *
        ([1.25, -0.85, 1.04, -1.17][i] + 0.1 * Math.sin(time * 0.32 + i));
      const twist = (1 - f) * (0.6 + i * 0.49);
      const axis = (a: number): Point => {
        const u = r * Math.cos(a),
          v = r * Math.sin(a) * Math.cos(tilt);
        return [
          p.x + u * Math.cos(twist) - v * Math.sin(twist),
          p.y + u * Math.sin(twist) + v * Math.cos(twist),
          p.z + r * Math.sin(a) * Math.sin(tilt),
        ];
      };
      wireRing(
        mesh,
        axis,
        0.085,
        f === 1 ? "#dfba82" : i % 2 ? "#a099a6" : "#ad9683",
        28,
      );
      oval(
        mesh,
        ...axis(i * 1.58 + 0.3),
        0.184,
        0.184,
        0.184,
        f === 1 ? "#ffe6a4" : "#a1a5b3",
      );
    }
    flowerChart(mesh, p, progress);
  }
}
