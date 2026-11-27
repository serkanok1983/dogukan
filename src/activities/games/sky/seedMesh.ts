import {
  beam,
  box,
  disk,
  loft,
  oval,
  patch,
  polygon,
  prism,
  ring,
  type Face,
  type Mesh,
  type Point,
} from "./geometry";
import type { StoryMark } from "./story";
import { skiff } from "./voyageMesh";
import type { SkyWorld, Stage } from "./world";

const tau = 2 * Math.PI;
const ink = "#253c45";
const cream = "#fff0c7";

export function heron(mesh: Mesh, time: number) {
  const sway = Math.sin(time * 1.6) * 0.025;
  for (const s of [-1, 1]) {
    const x = s * 0.17;
    beam(mesh, [x, 0.64, -0.05], [x + s * 0.04, 0.33, -0.08], 0.068, "#a58a55");
    beam(mesh, [x + s * 0.04, 0.33, -0.08], [x, 0.06, 0.02], 0.055, "#c7a064");
    for (const t of [-1, 1])
      beam(
        mesh,
        [x, 0.057, 0.02],
        [x + t * 0.11, 0.042, 0.19],
        0.036,
        "#b48e58",
      );
  }
  oval(mesh, 0, 0.82, -0.08, 0.36, 0.27, 0.49, "#789fae");
  for (const s of [-1, 1]) {
    oval(mesh, s * 0.27, 0.83, -0.17, 0.15, 0.18, 0.42, "#477b91");
    polygon(
      mesh,
      [
        [s * 0.35, 0.77, -0.3],
        [s * 0.19, 0.85, -0.36],
        [s * 0.28, 0.68, -0.77],
      ],
      "#315e73",
    );
  }
  beam(mesh, [0, 0.88, 0.12], [0, 1.14, 0.36 + sway], 0.2, "#b3cccb");
  beam(mesh, [0, 1.14, 0.36 + sway], [0, 1.43, 0.18 + sway], 0.17, "#bad2d0");
  beam(mesh, [0, 1.43, 0.18 + sway], [0, 1.62, 0.28 + sway], 0.155, "#c8dcd7");
  oval(mesh, 0, 1.66, 0.29 + sway, 0.22, 0.15, 0.24, "#b8d7d6");
  for (const s of [-1, 1]) {
    beam(
      mesh,
      [s * 0.11, 1.73, 0.24 + sway],
      [s * 0.12, 1.64, -0.13 + sway],
      0.05,
      "#34556b",
    );
    oval(mesh, s * 0.14, 1.69, 0.455 + sway, 0.059, 0.058, 0.046, cream);
    oval(mesh, s * 0.15, 1.7, 0.49 + sway, 0.034, 0.04, 0.021, ink);
  }
  const tip: Point = [0, 1.63, 0.95 + sway],
    front = 0.49 + sway;
  polygon(mesh, [[-0.1, 1.65, front], [0, 1.71, front], tip], "#e8ab58");
  polygon(mesh, [[0, 1.71, front], [0.1, 1.65, front], tip], "#f1c26c");
  polygon(mesh, [[0.1, 1.65, front], [-0.1, 1.6, front], tip], "#bd8654");
}

export function beaver(mesh: Mesh, time: number) {
  const sway = 0.025 * Math.sin(time * 1.9);
  // The paddle sticks out beside the body, so its broad flat silhouette reads from the bank.
  oval(mesh, -0.63, 0.2 + sway, -0.43, 0.37, 0.095, 0.55, "#715344");
  for (const t of [-0.14, 0.07]) {
    beam(
      mesh,
      [-0.47, 0.292 + sway, -0.51 + t],
      [-0.8, 0.292 + sway, -0.36 + t],
      0.022,
      "#a37e5b",
    );
    beam(
      mesh,
      [-0.49, 0.295 + sway, -0.35 + t],
      [-0.82, 0.295 + sway, -0.56 + t],
      0.022,
      "#a37e5b",
    );
  }
  for (const s of [-1, 1])
    oval(mesh, s * 0.25, 0.13, 0.12, 0.18, 0.12, 0.27, "#6f5141");
  oval(mesh, 0, 0.61, 0, 0.52, 0.48, 0.39, "#a47653");
  box(mesh, 0, 0.39, 0.34, 0.56, 0.48, 0.08, "#48777a");
  box(mesh, 0, 0.43, 0.39, 0.39, 0.19, 0.05, "#7aa29b");
  for (const s of [-1, 1]) {
    beam(mesh, [s * 0.17, 0.8, 0.38], [s * 0.3, 1, 0.22], 0.075, "#599196");
    oval(mesh, s * 0.43, 0.7 + s * sway, 0.12, 0.14, 0.23, 0.16, "#9e6d4d");
    oval(mesh, s * 0.36, 1.39, -0.06, 0.13, 0.135, 0.12, "#845d45");
  }
  oval(mesh, 0, 1.2, 0, 0.45, 0.35, 0.35, "#a77953");
  for (const s of [-1, 1]) {
    oval(mesh, s * 0.17, 1.12, 0.275, 0.19, 0.14, 0.13, "#cfaa79");
    oval(mesh, s * 0.2, 1.28, 0.27, 0.061, 0.07, 0.043, ink);
    box(mesh, s * 0.063, 0.925, 0.407, 0.103, 0.165, 0.075, cream);
  }
  oval(mesh, 0, 1.19, 0.38, 0.12, 0.075, 0.05, "#443f3b");
  beam(mesh, [0.31, 1.32, -0.17], [0.41, 1.53, 0.12], 0.043, "#edc66c");
}

export function bee(mesh: Mesh, time: number) {
  const bob = 0.065 * Math.sin(time * 2.2),
    flap = 0.15 * Math.sin(time * 7);
  for (const s of [-1, 1]) {
    oval(
      mesh,
      s * (0.43 + flap * 0.5),
      1.16 + bob,
      -0.12,
      0.34,
      0.23,
      0.075,
      "#c6e3db",
    );
    oval(mesh, s * 0.43, 0.91 + bob, -0.21, 0.22, 0.17, 0.06, "#97c6ca");
    beam(
      mesh,
      [s * 0.2, 0.71 + bob, 0],
      [s * 0.29, 0.51 + bob, 0.08],
      0.047,
      "#635248",
    );
  }
  const belt = (dy: number, r: number) =>
    ring(0, bob + dy, -0.08, r, r * 0.88, 9);
  loft(mesh, belt(0.54, 0.17), belt(0.69, 0.33), "#8a643e");
  loft(mesh, belt(0.69, 0.33), belt(0.82, 0.39), "#edba4f");
  loft(mesh, belt(0.82, 0.39), belt(0.94, 0.4), "#664d41");
  loft(mesh, belt(0.94, 0.4), belt(1.07, 0.34), "#e9af46");
  loft(mesh, belt(1.07, 0.34), belt(1.16, 0.24), "#654d42");
  oval(mesh, 0, 1.29 + bob, 0.12, 0.35, 0.29, 0.3, "#e5b657");
  for (const s of [-1, 1]) {
    oval(mesh, s * 0.17, 1.32 + bob, 0.36, 0.069, 0.083, 0.045, ink);
    beam(
      mesh,
      [s * 0.14, 1.5 + bob, 0.06],
      [s * 0.27, 1.72 + bob, 0.1],
      0.04,
      "#604e45",
    );
    oval(mesh, s * 0.27, 1.73 + bob, 0.1, 0.058, 0.058, 0.052, "#8d6848");
  }
  oval(mesh, 0, 1.21 + bob, 0.394, 0.072, 0.04, 0.032, "#936643");
}

function arrow(mesh: Mesh, p: Face, s: number, color: string) {
  const q = (x: number, y: number) => p(s * x, y);
  polygon(
    mesh,
    [q(-0.4, 0.11), q(0.1, 0.11), q(0.1, 0.25), q(-0.4, 0.25)],
    color,
  );
  polygon(mesh, [q(0.02, 0.006), q(0.43, 0.18), q(0.02, 0.36)], color);
}

function badges(
  mesh: Mesh,
  face: Face,
  count: number,
  filled: number,
  ready: boolean,
) {
  // Empty counters have a dark recess. Completed ones have a bright solid face.
  const origin = face(0, 0),
    up = face(0, 1);
  const dy = up[1] - origin[1],
    dz = up[2] - origin[2],
    length = Math.hypot(dy, dz) || 1;
  for (let i = 0; i < count; i++) {
    const cx = (i - (count - 1) / 2) * 0.335;
    const offset =
      (lift: number): Face =>
      (u, v) => {
        const p = face(cx + u, v - 0.21);
        return [p[0], p[1] + (lift * dz) / length, p[2] - (lift * dy) / length];
      };
    const ringAt = (lift: number) =>
      Array.from({ length: 10 }, (_, k) => {
        const a = (k * tau) / 10;
        return offset(lift)(0.15 * Math.cos(a), 0.15 * Math.sin(a));
      });
    loft(
      mesh,
      ringAt(0.004),
      ringAt(0.021),
      "#87978e",
      ready || i < filled ? "#eed9a1" : "#afb6af",
    );
    disk(mesh, offset(0.028), 0.103, i < filled ? "#8ef0ca" : "#344752", 10);
  }
}

export function routeStation(
  mesh: Mesh,
  mark: StoryMark,
  biome: Stage["biome"],
  done: boolean,
  ready: boolean,
  filled: number,
  time: number,
) {
  const route = mark.route;
  if (!route) return;
  const { x, y, z } = mark,
    s = mark.symbol === "left" ? -1 : 1;
  const rim = done ? "#76cbb8" : ready ? "#edc779" : "#9ca9ab";
  let face: Face;
  if (route.action === "step") {
    // The low flower-shaped tread remains physically distinct from all strike targets.
    const base = 0.31 - (0.055 * filled) / route.count;
    const surface =
      (lift: number): Face =>
      (u, v) => [x + u, y + base + lift + v * 0.36, z + v * 0.93];
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      patch(
        mesh,
        x + 0.54 * Math.sin(a),
        y + 0.18,
        z + 0.54 * Math.cos(a),
        0.29,
        0.26,
        done ? "#a0c593" : "#c9a998",
        6,
      );
    }
    disk(mesh, surface(0), 0.78, rim);
    disk(mesh, surface(0.018), 0.66, done ? "#4a7967" : "#565b68");
    face = surface(0.032);
  } else if (biome === "dawn") {
    for (const side of [-1, 1])
      beam(
        mesh,
        [x + side * 0.77, y + 0.16, z + 0.22],
        [x + side * 0.64, y + 1.94, z + 0.2],
        0.13,
        "#816f62",
      );
    box(mesh, x, y + 1.9, z + 0.2, 1.48, 0.13, 0.18, "#a9937c");
    beam(mesh, [x, y + 1.93, z + 0.2], [x, y + 1.71, z + 0.12], 0.067, cream);
    prism(mesh, x, y + 0.51, z + 0.14, 0.6, 0.18, 0.47, rim, 10);
    prism(
      mesh,
      x,
      y + 0.69,
      z + 0.14,
      0.47,
      0.77,
      0.27,
      done ? "#70ada5" : "#b89066",
      10,
    );
    prism(mesh, x, y + 1.46, z + 0.14, 0.27, 0.23, 0.13, rim, 10);
    const swing = done ? 0.08 * Math.sin(time * 2.2) : 0;
    oval(mesh, x + swing, y + 0.42, z + 0.11, 0.12, 0.11, 0.12, "#665d66");
    face = (u, v) => [x + u, y + 1.03 + v, z - 0.39 + v * 0.28];
    disk(mesh, face, 0.45, "#554f5b", 10);
    const bellFace = face;
    face = (u, v) => {
      const p = bellFace(u, v);
      return [p[0], p[1], p[2] - 0.016];
    };
  } else {
    const yard = biome === "yard";
    for (const side of [-1, 1]) {
      const dx = side * (yard ? 0.43 : 0.49);
      beam(
        mesh,
        [x + dx, y + 0.17, z + 0.15],
        [x + dx * 0.7, y + 1.44, z + 0.1],
        yard ? 0.21 : 0.15,
        yard ? "#59727b" : "#93775e",
      );
    }
    if (!yard) {
      beam(
        mesh,
        [x - 0.55, y + 0.54, z + 0.22],
        [x + 0.61, y + 1.65, z + 0.12],
        0.11,
        "#756251",
      );
      box(mesh, x + 0.62, y + 1.54, z + 0.11, 0.27, 0.24, 0.25, "#c49969");
    }
    const front =
      (d: number): Face =>
      (u, v) => [x + u, y + 1.03 + v, z + d + v * 0.32];
    const n = yard ? 6 : 10,
      r = yard ? 0.7 : 0.65;
    const edge = (f: Face, rad: number) =>
      Array.from({ length: n }, (_, i) =>
        f(rad * Math.sin((i * tau) / n), rad * Math.cos((i * tau) / n)),
      );
    loft(
      mesh,
      edge(front(0.13), r),
      edge(front(-0.1), r),
      yard ? "#7e8891" : "#987359",
      rim,
    );
    disk(
      mesh,
      front(-0.125),
      r * 0.82,
      done ? "#427770" : yard ? "#3c5964" : "#585752",
      n,
    );
    face = front(-0.15);
  }
  arrow(mesh, face, s, done ? "#b9f7d8" : ready ? "#fff0b9" : "#d4d5c9");
  badges(mesh, face, route.count, filled, ready);
}

export function reeds(mesh: Mesh, x: number, y: number, z: number, h: number) {
  for (let k = -1; k <= 1; k++) {
    const dx = k * 0.16 * h,
      height = h * (0.72 + 0.17 * (k + 1));
    const head: Point = [x + dx * 1.6, y + height, z + 0.05 * k];
    beam(mesh, [x + dx * 0.35, y, z], head, 0.035 * h, "#73935d");
    prism(
      mesh,
      head[0],
      head[1] - 0.12 * h,
      head[2],
      0.045 * h,
      0.2 * h,
      0.042 * h,
      "#a77e55",
      6,
    );
  }
}

function bloom(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  height: number,
  open: number,
  tone: string,
) {
  if (height <= 0) return;
  beam(mesh, [x, y, z], [x, y + height, z], 0.07 + 0.025 * height, "#577d5d");
  for (const s of [-1, 1]) {
    const l = height * 0.25;
    polygon(
      mesh,
      [
        [x, y + height * 0.3, z],
        [x + s * l, y + height * 0.63, z - 0.04],
        [x + s * l * 0.82, y + height * 0.38, z - 0.11],
      ],
      "#86aa77",
    );
  }
  if (open <= 0) return;
  const radius = open * 0.45;
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6;
    oval(
      mesh,
      x + 0.64 * radius * Math.cos(a),
      y + height + 0.3 * radius * Math.sin(a),
      z + 0.48 * radius * Math.sin(a),
      radius * 0.47,
      radius * 0.19,
      radius * 0.38,
      tone,
    );
  }
  oval(
    mesh,
    x,
    y + height + 0.1 * radius,
    z,
    radius * 0.31,
    radius * 0.2,
    radius * 0.3,
    "#f2c472",
  );
}

const gateAt = (stage: Stage, i: number) => ({
  x: stage.beacon.x + 10.0 - i * 3.2,
  y: stage.beacon.y - 0.65,
  z: stage.beacon.z + 4 + i * 4.7,
});
export const deltaMooring = (stage: Stage) => ({
  x: stage.beacon.x - 7.3,
  y: stage.beacon.y - 0.25,
  z: stage.beacon.z + 16.6,
});
export const firstBed = (stage: Stage) => ({
  x: stage.beacon.x - 2.58,
  y: stage.beacon.y,
  z: stage.beacon.z - 0.55,
});
const dockAt = (stage: Stage) => ({
  x: stage.beacon.x + 7.7,
  y: stage.beacon.y - 0.2,
  z: stage.beacon.z + 9,
});
const gardenAt = (stage: Stage) => ({
  x: stage.beacon.x + 1.8,
  y: stage.beacon.y + 0.35,
  z: stage.beacon.z + 10.2,
});

export function seedLandmark(mesh: Mesh, stage: Stage) {
  if (stage.biome === "delta") {
    const first = gateAt(stage, -0.55),
      last = gateAt(stage, 2.6);
    const bank = 3.1;
    const span = (dx: number, dy: number, p: typeof first): Point => [
      p.x + dx,
      p.y + dy,
      p.z,
    ];
    polygon(
      mesh,
      [
        span(-bank, 0, first),
        span(bank, 0, first),
        span(bank, 0, last),
        span(-bank, 0, last),
      ],
      "#6eaba8",
    );
    for (const side of [-1, 1]) {
      beam(
        mesh,
        span(side * bank, -0.08, first),
        span(side * bank, -0.08, last),
        0.37,
        "#a39e71",
      );
    }
    const out = deltaMooring(stage);
    polygon(
      mesh,
      [
        span(-bank, 0, last),
        span(bank, 0, last),
        [out.x - 2.2, last.y, out.z + 2.8],
        [out.x - 2.2, last.y, out.z - 2.8],
      ],
      "#6eaba8",
    );
    for (let i = 0; i < 3; i++) {
      const { x, y, z } = gateAt(stage, i);
      for (const s of [-1, 1]) {
        box(mesh, x + s * 1.84, y - 0.4, z, 0.33, 4.0, 0.5, "#806c59");
        box(mesh, x + s * 1.84, y + 3.1, z, 0.45, 0.28, 0.6, "#b2926b");
      }
      box(mesh, x, y + 3.55, z, 4.22, 0.31, 0.54, "#aa8f68");
      reeds(mesh, x - 2.6, y, z, 1.2 + i * 0.25);
    }
  } else if (stage.biome === "yard") {
    const { x, y, z } = dockAt(stage);
    loft(
      mesh,
      ring(x, y - 4, z, 1.7, 1.4, 7),
      ring(x, y, z, 4.6, 3.1, 7),
      "#778080",
      "#a88b68",
    );
    box(mesh, x, y, z, 7.3, 0.23, 3.3, "#95785c");
    for (const s of [-1, 1]) {
      beam(
        mesh,
        [x + 2.6 + s * 0.53, y + 0.16, z + 0.1],
        [x + 2.6 + s * 0.28, y + 6.8, z + 0.14],
        0.29,
        "#637b7c",
      );
    }
    for (let i = 0; i < 5; i++)
      beam(
        mesh,
        [x + 2.2, y + i * 1.2 + 0.35, z + 0.12],
        [x + 2.99, y + i * 1.2 + 1.2, z + 0.12],
        0.11,
        "#c7a16d",
      );
    beam(
      mesh,
      [x + 2.6, y + 4.7, z + 0.15],
      [x - 0.3, y + 6.4, z + 0.15],
      0.21,
      "#697e80",
    );
    beam(
      mesh,
      [x + 3.4, y + 6.9, z + 0.13],
      [x - 1.4, y + 6.2, z + 0.13],
      0.3,
      "#d0a569",
    );
    box(mesh, x - 1.4, y + 3.1, z + 0.13, 0.055, 3.1, 0.055, "#8d7764");
  } else if (stage.biome === "dawn") {
    const { x, y, z } = gardenAt(stage);
    loft(
      mesh,
      ring(x, y - 3.5, z, 3, 1.3, 8),
      ring(x, y, z, 6.0, 2.9, 8),
      "#bc9784",
      "#a8b582",
    );
    for (const s of [-1, 1]) {
      beam(
        mesh,
        [x + s * 3.55, y, z],
        [x + s * 3.45, y + 4.3, z + 0.2],
        0.26,
        "#a28770",
      );
      beam(
        mesh,
        [x + s * 3.45, y + 4.3, z + 0.2],
        [x + s * 1.63, y + 5.7, z + 0.4],
        0.25,
        "#b49572",
      );
    }
    beam(
      mesh,
      [x - 1.63, y + 5.7, z + 0.4],
      [x + 1.63, y + 5.7, z + 0.4],
      0.24,
      "#b49572",
    );
    for (let i = 0; i < 3; i++) {
      const px = x + (i - 1) * 2.42;
      box(
        mesh,
        px,
        y + 0.05,
        z - 0.26,
        2.08,
        0.25,
        1.53,
        "#a18465",
        0,
        "#6e7055",
      );
    }
  }
}

function balloon(mesh: Mesh, x: number, y: number, z: number) {
  const colors = ["#d79a62", "#e8d9ac", "#869f9d", "#ecd9ab"];
  const hoops = [
    [-1.85, 0.48],
    [-1.2, 1.26],
    [0.02, 1.8],
    [1.15, 1.53],
    [1.74, 0.75],
    [1.86, 0.09],
  ];
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12,
      b = (tau * (i + 1)) / 12;
    const edge = (h: number, r: number, t: number): Point => [
      x + Math.sin(t) * r,
      y + h,
      z + Math.cos(t) * r,
    ];
    for (let j = 1; j < hoops.length; j++) {
      const [h0, r0] = hoops[j - 1],
        [h1, r1] = hoops[j];
      polygon(
        mesh,
        [edge(h0, r0, a), edge(h0, r0, b), edge(h1, r1, b), edge(h1, r1, a)],
        colors[i % 4],
      );
    }
  }
}

export function seedSignals(mesh: Mesh, world: SkyWorld, time: number) {
  const { stage } = world,
    story = stage.story;
  if (!story) return;
  const next = world.storyDone.findIndex((done) => !done);
  const beats = story.marks.map((m, i) =>
    world.storyDone[i]
      ? (m.route?.count ?? 0)
      : next === i
        ? world.routeCount
        : 0,
  );
  const total = beats.reduce((a, b) => a + b, 0);
  if (stage.biome === "delta") {
    for (let i = 0; i < 3; i++) {
      const { x, y, z } = gateAt(stage, i);
      const raised = (beats[i] / (story.marks[i].route?.count ?? 1)) * 2.25;
      for (let j = 0; j < 4; j++)
        box(
          mesh,
          x,
          y + 0.07 + raised + j * 0.29,
          z,
          3.45,
          0.27,
          0.22,
          j % 2 ? "#a6805b" : "#967552",
        );
      box(mesh, x, y + 0.07 + raised, z - 0.14, 0.14, 1.17, 0.1, "#657d78");
    }
    const p =
      next < 0
        ? deltaMooring(stage)
        : gateAt(
            stage,
            next -
              0.42 +
              (0.64 * beats[next]) / (story.marks[next].route?.count ?? 1),
          );
    skiff(
      mesh,
      p.x,
      p.y + 0.2 + Math.sin(time) * 0.035,
      p.z,
      1.34,
      "#e6c994",
      next < 0 ? -0.25 : 0.92,
    );
    oval(mesh, p.x + 0.58, p.y + 0.58, p.z - 0.03, 0.38, 0.29, 0.29, "#c4ab73");
  } else if (stage.biome === "yard") {
    const dock = dockAt(stage),
      done = total === 6;
    const x = dock.x - 0.9,
      z = dock.z - 0.58,
      base = dock.y + 0.35 + (done ? 1.25 + 0.06 * Math.sin(time * 1.2) : 0);
    box(mesh, x, base, z, 1.55, 0.17, 1.12, "#916f51");
    for (let j = 0; j < total; j++) {
      const sy = base + 0.16 + j * 0.135;
      for (const s of [-1, 1])
        box(mesh, x, sy, z + s * 0.51, 1.55, 0.12, 0.12, "#c89f68");
      for (const s of [-1, 1])
        box(mesh, x + s * 0.73, sy, z, 0.12, 0.12, 1.0, "#b3885d");
    }
    balloon(mesh, x, base + 4.65, z);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        beam(
          mesh,
          [x + sx * 0.74, base + 0.16 + total * 0.135, z + sz * 0.49],
          [x + sx * 0.32, base + 2.86, z + sz * 0.2],
          0.054,
          "#8e785c",
        );
      }
    if (done) {
      for (const s of [-1, 1])
        oval(mesh, x + s * 0.32, base + 0.91, z, 0.22, 0.25, 0.21, "#dfc891");
    }
  } else if (stage.biome === "dawn") {
    const { x, y, z } = gardenAt(stage);
    const tones = ["#e9a4a0", "#d8b8cf", "#f0c95f"];
    for (let i = 0; i < 3; i++) {
      const cap = story.marks[i].route?.count ?? 1,
        fraction = beats[i] / cap;
      const finished = world.storyDone[i];
      const height = 0.15 + 2.45 * fraction;
      for (const s of [-1, 1])
        bloom(
          mesh,
          x + (i - 1) * 2.42 + s * 0.36,
          y + 0.31,
          z - 0.26 + s * 0.17,
          height * (s > 0 ? 0.8 : 1),
          finished ? (s > 0 ? 1.4 : 1.64) : 0,
          tones[i],
        );
      const m = story.marks[i];
      if (beats[i] > 0)
        bloom(
          mesh,
          m.x + 0.84,
          m.y,
          m.z + 0.43,
          0.25 + 0.62 * fraction,
          finished ? 0.8 : 0,
          tones[i],
        );
    }
    if (world.storyDone[1] && !world.storyDone[2]) {
      for (let i = 0; i < 18; i++) {
        const px = x - 3.2 + (i % 9) * 0.8,
          py = y + 1.15 + (1 - ((time * 1.3 + i * 0.39) % 1)) * 2.95;
        const pz = z - 0.6 + Math.sin(i * 2.3) * 0.35;
        beam(mesh, [px, py, pz], [px + 0.055, py + 0.24, pz], 0.035, "#95c8d0");
      }
    }
    if (total === 6) {
      const bed = firstBed(stage),
        end = stage.beacon;
      bloom(mesh, bed.x, bed.y + 0.03, bed.z, 1.45, 1.62, tones[0]);
      for (const [dx, dz, h, tone] of [
        [-3.25, 0.35, 1.1, 1],
        [-2.08, 0.58, 0.91, 2],
        [2.15, -0.3, 1.42, 2],
        [2.92, -0.03, 0.97, 0],
        [2.6, 1.15, 1.69, 1],
      ]) {
        bloom(mesh, end.x + dx, end.y + 0.03, end.z + dz, h, 1.26, tones[tone]);
      }
      for (let i = 0; i < 5; i++) {
        const a = time * 0.68 + (i * tau) / 5;
        const bx = x + 3.65 * Math.cos(a),
          by = y + 2.0 + 0.4 * Math.sin(2 * a + i),
          bz = z - 0.7 + Math.sin(a);
        oval(mesh, bx, by, bz, 0.18, 0.12, 0.13, "#e9bd65");
        oval(mesh, bx + 0.01, by + 0.13, bz, 0.14, 0.05, 0.12, "#d4e5d8");
      }
    }
  }
}
