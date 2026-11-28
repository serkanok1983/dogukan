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
import { cue, inset, routeArrow } from "./routeFaces";
import { routeActionAt, type RouteAction, type StoryMark } from "./story";
import type { SkyWorld, Stage } from "./world";

const cream = "#fff2d1",
  ink = "#334451",
  mint = "#89efd1",
  amber = "#ffda85";
const tau = 2 * Math.PI;
const fabrics = ["#db7e6f", "#55aaa2", "#aa8eb9"];
const hems = ["#ffe7ac", "#d0ead0", "#f6d8a9"];

export function isPostVoyage(biome: Stage["biome"]) {
  return biome === "meadow" || biome === "terraces" || biome === "post";
}

export function fieldMouse(mesh: Mesh, t: number) {
  const bob = 0.03 * Math.sin(t * 2.2),
    swish = 0.09 * Math.sin(t * 1.8);
  const tail: Point[] = [
    [0, 0.35, -0.21],
    [0.31, 0.16, -0.53],
    [0.57, 0.23, -0.73],
    [0.62 + swish, 0.49, -0.79],
    [0.49 + swish, 0.58, -0.76],
  ];
  for (let i = 1; i < tail.length; i++)
    beam(mesh, tail[i - 1], tail[i], 0.065 - i * 0.007, "#c58f81");
  for (const s of [-1, 1]) {
    oval(mesh, s * 0.19, 0.1, 0.1, 0.14, 0.1, 0.23, "#ba9279");
    oval(mesh, s * 0.25, 0.68 + bob, 0.16, 0.1, 0.16, 0.105, "#b08a6f");
  }
  oval(mesh, 0, 0.6 + bob, -0.02, 0.31, 0.39, 0.29, "#94755f");
  oval(mesh, 0, 0.6 + bob, 0.15, 0.2, 0.27, 0.165, "#dcc3a0");
  for (const s of [-1, 1]) {
    oval(mesh, s * 0.31, 1.31 + bob, -0.004, 0.245, 0.26, 0.13, "#977565");
    oval(mesh, s * 0.332, 1.31 + bob, 0.102, 0.163, 0.179, 0.047, "#ddab99");
  }
  oval(mesh, 0, 1.09 + bob, 0.05, 0.35, 0.27, 0.3, "#b49573");
  oval(mesh, 0, 1.01 + bob, 0.276, 0.22, 0.16, 0.19, "#d2b699");
  oval(mesh, 0, 1.055 + bob, 0.437, 0.095, 0.069, 0.058, "#805750");
  for (const s of [-1, 1]) {
    oval(mesh, s * 0.166, 1.16 + bob, 0.302, 0.055, 0.065, 0.041, ink);
    for (const d of [-1, 1])
      beam(
        mesh,
        [s * 0.126, 1.03 + bob, 0.379],
        [s * 0.39, 1.02 + d * 0.055 + bob, 0.38],
        0.017,
        cream,
      );
  }
  prism(mesh, 0, 0.86 + bob, 0, 0.296, 0.08, 0.29, "#c57b68", 8);
  polygon(
    mesh,
    [
      [0.12, 0.88 + bob, 0.238],
      [0.29, 0.87 + bob, 0.15],
      [0.29, 0.56 + bob, 0.26],
    ],
    "#e19870",
  );
}

export function hare(mesh: Mesh, t: number) {
  const breath = 0.022 * Math.sin(t * 2),
    tilt = 0.047 * Math.sin(t * 1.6);
  oval(mesh, 0, 0.41, -0.4, 0.2, 0.195, 0.2, "#eff0dc");
  for (const s of [-1, 1]) {
    oval(mesh, s * 0.24, 0.31, -0.065, 0.22, 0.29, 0.3, "#acaaa2");
    oval(mesh, s * 0.24, 0.105, 0.14, 0.18, 0.11, 0.33, "#cfcec0");
    const earBase: Point = [s * 0.16, 1.3 + breath, 0.01],
      tip: Point = [s * (0.29 + tilt), 2.08 + breath, -0.045];
    loft(
      mesh,
      ring(...earBase, 0.145, 0.13, 7),
      ring(...tip, 0.056, 0.062, 7),
      "#c8c6b8",
      "#655f64",
    );
    polygon(
      mesh,
      [
        [s * 0.13, 1.42 + breath, 0.142],
        [s * 0.255, 1.44 + breath, 0.133],
        [s * (0.286 + tilt), 1.98 + breath, 0.031],
      ],
      "#cb9e9b",
    );
  }
  oval(mesh, 0, 0.67 + breath, 0, 0.34, 0.43, 0.28, "#bebdb0");
  oval(mesh, 0, 0.66 + breath, 0.18, 0.22, 0.3, 0.14, "#e7e4cf");
  prism(mesh, 0, 0.93 + breath, 0, 0.31, 0.096, 0.285, "#819d96", 8);
  oval(mesh, 0, 1.21 + breath, 0.02, 0.34, 0.28, 0.265, "#d0cec1");
  for (const s of [-1, 1]) {
    oval(mesh, s * 0.15, 1.25 + breath, 0.239, 0.049, 0.064, 0.032, ink);
    oval(mesh, s * 0.089, 1.1 + breath, 0.25, 0.115, 0.096, 0.11, "#ece6d4");
    oval(mesh, s * 0.272, 0.7 + breath, 0.16, 0.1, 0.18, 0.12, "#b1b2a8");
  }
  oval(mesh, 0, 1.145 + breath, 0.337, 0.065, 0.047, 0.034, "#a67973");
}

export function stork(mesh: Mesh, t: number) {
  const shift = 0.026 * Math.sin(t * 1.75);
  for (const s of [-1, 1]) {
    beam(
      mesh,
      [s * 0.13, 0.68, 0.015],
      [s * 0.15, 0.1, 0.055],
      0.071,
      "#bc7968",
    );
    beam(
      mesh,
      [s * 0.15, 0.1, 0.055],
      [s * 0.2, 0.062, 0.27],
      0.062,
      "#d08771",
    );
  }
  oval(mesh, 0, 0.9 + shift, -0.1, 0.32, 0.34, 0.39, "#e8e5d6");
  for (const s of [-1, 1]) {
    const tip: Point = [s * 0.25, 0.64 + shift, -0.42];
    loft(
      mesh,
      ring(...tip, 0.05, 0.11, 6),
      ring(s * 0.235, 1.04 + shift, -0.07, 0.126, 0.28, 7),
      "#414f5d",
      "#f1ebd5",
    );
  }
  beam(
    mesh,
    [0, 1.05 + shift, 0.07],
    [0.026, 1.65 + shift, 0.103],
    0.214,
    "#e5e1d2",
  );
  oval(mesh, 0.024, 1.68 + shift, 0.15, 0.226, 0.209, 0.234, "#f4ecd6");
  for (const s of [-1, 1])
    oval(mesh, 0.024 + s * 0.143, 1.73 + shift, 0.307, 0.043, 0.048, 0.03, ink);
  const bill: Point[] = [
    [-0.088, 1.69 + shift, 0.31],
    [0.14, 1.69 + shift, 0.31],
    [0.12, 1.6 + shift, 0.31],
    [-0.067, 1.6 + shift, 0.31],
  ];
  loft(
    mesh,
    bill,
    [
      [0.013, 1.56 + shift, 0.83],
      [0.033, 1.56 + shift, 0.83],
      [0.03, 1.535 + shift, 0.83],
      [0.018, 1.535 + shift, 0.83],
    ],
    "#dd8870",
  );
  beam(
    mesh,
    [-0.205, 1.12 + shift, 0.19],
    [0.223, 0.78 + shift, 0.184],
    0.072,
    "#8b6955",
  );
  box(mesh, 0.25, 0.67 + shift, 0.13, 0.22, 0.22, 0.18, "#a48060");
  box(mesh, 0.25, 0.831 + shift, 0.22, 0.21, 0.046, 0.035, "#e7c98f");
}

const palette = {
  step: { face: "#295a70", rim: "#8ad3dc", icon: "#def9eb" },
  punch: { face: "#83523f", rim: "#f2bd78", icon: "#fff0cb" },
};

function raised(face: Face, normal: number, amount: number): Face {
  return (u, v) => {
    const p = face(u, v);
    return [p[0], p[1], p[2] + normal * amount];
  };
}

export function actionToken(
  mesh: Mesh,
  cell: Face,
  normal: number,
  action: RouteAction,
  verified: boolean,
  current: boolean,
) {
  const colors = palette[action];
  const outline = verified ? mint : current ? amber : colors.rim;
  if (action === "step") {
    disk(mesh, cell, 0.218, outline, 12);
    disk(mesh, raised(cell, normal, 0.012), 0.176, colors.face, 12);
  } else {
    const shape = (surface: Face, r: number): Point[] =>
      [
        [-1, -0.67],
        [-0.67, -1],
        [0.67, -1],
        [1, -0.67],
        [1, 0.67],
        [0.67, 1],
        [-0.67, 1],
        [-1, 0.67],
      ].map(([u, v]) => surface(u * r, v * r));
    polygon(mesh, shape(cell, 0.211), outline);
    polygon(mesh, shape(raised(cell, normal, 0.012), 0.17), colors.face);
  }
  cue(
    mesh,
    inset(raised(cell, normal, 0.025), 0, 0.002, 0.221),
    action,
    colors.icon,
  );
  if (verified) {
    const tick = raised(cell, normal, 0.038);
    beam(mesh, tick(0.063, -0.117), tick(0.107, -0.166), 0.04, cream);
    beam(mesh, tick(0.107, -0.166), tick(0.198, -0.059), 0.04, cream);
  }
}

export function postSequence(
  mesh: Mesh,
  face: Face,
  normal: number,
  mark: StoryMark,
  filled: number,
  done: boolean,
) {
  const route = mark.route!;
  const split = route.count > 4;
  const vertical = mark.symbol === "forward" || mark.symbol === "back";
  routeArrow(
    mesh,
    inset(
      face,
      split ? -0.78 : 0,
      split ? 0 : 0.36,
      vertical ? 0.62 : split ? 0.72 : 1.03,
    ),
    mark.symbol,
    done ? mint : cream,
  );
  for (let i = 0; i < route.count; i++) {
    const col = split ? i % 3 : i,
      row = split ? Math.floor(i / 3) : 0;
    const x = split ? -0.25 + col * 0.515 : (col - (route.count - 1) / 2) * 0.5;
    const y = split ? 0.258 - row * 0.516 : -0.177;
    actionToken(
      mesh,
      inset(face, x, y, 1),
      normal,
      routeActionAt(route, i),
      done || i < filled,
      filled > 0 && i === filled,
    );
  }
}

function spool(mesh: Mesh, x: number, y: number, z: number, spin: number) {
  const circle = (dx: number, r: number): Point[] =>
    Array.from({ length: 10 }, (_, i) => [
      x + dx,
      y + r * Math.cos(spin + (i * tau) / 10),
      z + r * Math.sin(spin + (i * tau) / 10),
    ]);
  loft(mesh, circle(-0.43, 0.255), circle(0.43, 0.255), "#ccac84");
  for (const s of [-1, 1]) {
    loft(
      mesh,
      circle(s * 0.38, 0.36),
      circle(s * 0.49, 0.36),
      "#a87052",
      "#c78b62",
    );
    loft(
      mesh,
      circle(s * 0.49, 0.12),
      circle(s * 0.54, 0.12),
      "#9c735a",
      "#e1c594",
    );
  }
  for (let i = -2; i <= 2; i++)
    loft(
      mesh,
      circle(i * 0.112 - 0.018, 0.26),
      circle(i * 0.112 + 0.018, 0.26),
      "#e7c797",
    );
}

function windWheel(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  r: number,
  angle: number,
  color: string,
) {
  for (let i = 0; i < 4; i++) {
    const a = angle + (i * Math.PI) / 2,
      c = Math.cos(a),
      s = Math.sin(a);
    const at = (u: number, v: number, d = 0): Point => [
      x + (c * u - s * v) * r,
      y + (s * u + c * v) * r,
      z + d * r,
    ];
    polygon(
      mesh,
      [at(0.09, 0), at(0.85, -0.27), at(1.0, 0.22), at(0.47, 0.27, 0.12)],
      color,
    );
    polygon(
      mesh,
      [at(0.09, 0), at(0.47, 0.27, 0.12), at(0.27, 0.39, 0.03)],
      "#ead5ac",
    );
  }
  disk(mesh, (u, v) => [x + u, y + v, z - 0.035], r * 0.19, "#bf9167", 10);
}

function clothespin(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  open: number,
  scale: number,
) {
  for (const s of [-1, 1]) {
    const at = (u: number, v: number, d: number): Point => [
      x + s * (u + open * v * 0.19) * scale,
      y + v * scale,
      z + d * scale,
    ];
    const jaw: Point[] = [
      at(0.015, -0.42, -0.1),
      at(0.134, -0.42, -0.1),
      at(0.21, 0.51, -0.1),
      at(0.073, 0.51, -0.1),
      at(0.061, 0.11, -0.1),
      at(0.102, 0.018, -0.1),
      at(0.047, -0.08, -0.1),
    ];
    loft(
      mesh,
      jaw.map(([px, py, pz]) => [px, py, pz + 0.18 * scale]),
      jaw,
      s < 0 ? "#936b53" : "#ad7c58",
      s < 0 ? "#c49a71" : "#d5ac7e",
    );
  }
  disk(
    mesh,
    (u, v) => [x + u, y + 0.015 * scale + v, z - 0.115 * scale],
    0.094 * scale,
    "#62717a",
    10,
  );
  disk(
    mesh,
    (u, v) => [x + u, y + 0.015 * scale + v, z - 0.124 * scale],
    0.045 * scale,
    "#b5bdaf",
    8,
  );
}

function ribbon(
  mesh: Mesh,
  start: Point,
  length: number,
  t: number,
  color: string,
  bias = 1,
) {
  const point = (k: number): Point => [
    start[0] + bias * k * length * 0.61,
    start[1] + length * (0.095 * Math.sin(t + k * 5) - k * 0.18),
    start[2] + k * length * 0.35,
  ];
  for (let j = 0; j < 5; j++) {
    const a = point(j / 5),
      b = point((j + 1) / 5);
    polygon(
      mesh,
      [a, b, [b[0], b[1] + 0.115, b[2]], [a[0], a[1] + 0.115, a[2]]],
      j % 2 ? color : "#f5d5a5",
    );
  }
}

export function postStation(
  mesh: Mesh,
  mark: StoryMark,
  biome: Stage["biome"],
  filled: number,
  done: boolean,
  t: number,
  index: number,
) {
  const route = mark.route!;
  const { x, y, z } = mark;
  const active = routeActionAt(route, Math.min(route.count - 1, filled));
  const edge = (action: "step" | "punch") =>
    done ? mint : filled > 0 && active === action ? amber : palette[action].rim;
  const tread =
    (h: number): Face =>
    (u, v) => [x + u, y + 0.23 + h + 0.21 * v, z - 0.15 + 0.88 * v];
  disk(mesh, tread(0), 0.84, edge("step"), 12);
  disk(mesh, tread(0.017), 0.75, palette.step.face, 12);
  cue(mesh, inset(tread(0.035), 0, -0.13, 0.55), "step", palette.step.icon);
  const boardY = y + 1.3,
    boardZ = z + 0.37,
    p = filled / route.count;
  box(
    mesh,
    x,
    boardY - 0.62,
    boardZ,
    2.31,
    1.22,
    0.2,
    done ? "#679d8f" : "#957c65",
  );
  for (const side of [-1, 1])
    box(mesh, x + side * 0.79, y + 0.13, boardZ, 0.132, 1.69, 0.14, "#8b7661");
  for (const side of [-1, 1]) {
    const face: Face = (u, v) => [
      x - side * u,
      boardY + v,
      boardZ + side * 0.109,
    ];
    const panel = [
      [-1.104, -0.47],
      [-0.96, -0.568],
      [0.96, -0.568],
      [1.104, -0.47],
      [1.104, 0.45],
      [0.96, 0.56],
      [-0.96, 0.56],
      [-1.104, 0.45],
    ].map(([u, v]) => face(u, v));
    polygon(mesh, panel, done ? "#395e59" : "#344955");
    postSequence(mesh, raised(face, side, 0.01), side, mark, filled, done);
    const button = inset(raised(face, side, 0.047), 0, -0.78, 1);
    disk(mesh, button, 0.226, edge("punch"), 8);
    cue(mesh, inset(raised(face, side, 0.061), 0, -0.78, 0.29), "punch", ink);
  }
  const top = boardY + 0.91,
    color = fabrics[index % 3];
  if (biome === "meadow") {
    for (const side of [-1, 1])
      beam(
        mesh,
        [x + side * 0.49, top - 0.38, boardZ],
        [x + side * 0.49, top, boardZ],
        0.087,
        "#87775e",
      );
    spool(mesh, x, top, boardZ, t * (done ? 0.8 : 0) + p * 2.7);
    ribbon(
      mesh,
      [x + 0.33, top + 0.13, boardZ],
      0.48 + p * 0.9,
      t * 0.85,
      color,
    );
  } else if (biome === "terraces") {
    beam(
      mesh,
      [x, top - 0.39, boardZ],
      [x, top + 0.22, boardZ],
      0.095,
      "#79765f",
    );
    windWheel(
      mesh,
      x,
      top + 0.18,
      boardZ,
      0.56,
      0.19 + (filled ? t * (0.22 + p * 0.88) : 0),
      color,
    );
  } else {
    clothespin(mesh, x, top, boardZ, done ? 1 : p * 0.7, 0.94);
    if (!done) {
      const mail: Face = (u, v) => [x + 0.13 + u, top - 0.2 + v, boardZ - 0.15];
      envelope(mesh, mail, 0.48, -0.016, color);
    }
  }
}

function envelope(
  mesh: Mesh,
  face: Face,
  width: number,
  front: number,
  seal: string,
) {
  const h = width * 0.62,
    w = width / 2;
  const plane: Face = (u, v) => {
    const p = face(u, v);
    p[2] += front;
    return p;
  };
  polygon(
    mesh,
    [face(-w, -h / 2), face(w, -h / 2), face(w, h / 2), face(-w, h / 2)],
    "#c5a981",
  );
  polygon(
    mesh,
    [
      plane(-w * 0.93, -h * 0.43),
      plane(w * 0.93, -h * 0.43),
      plane(w * 0.93, h * 0.43),
      plane(-w * 0.93, h * 0.43),
    ],
    "#fff0c7",
  );
  beam(
    mesh,
    plane(-w * 0.93, h * 0.43),
    plane(0, -h * 0.083),
    width * 0.037,
    "#846e66",
  );
  beam(
    mesh,
    plane(0, -h * 0.083),
    plane(w * 0.93, h * 0.43),
    width * 0.037,
    "#846e66",
  );
  const stamp: Face = (u, v) => {
    const p = plane(w * 0.62 + u, h * 0.07 + v);
    p[2] += front;
    return p;
  };
  disk(mesh, stamp, width * 0.073, seal, 6);
}

export function kite(
  mesh: Mesh,
  p: Point,
  size: number,
  i: number,
  t: number,
  unfurled: number,
  letter: boolean,
) {
  const roll = 0.079 * Math.sin(t * 1.46 + i) + [0.13, -0.16, 0.075][i];
  const at = (u: number, v: number, d = 0): Point => [
    p[0] + size * (u * Math.cos(roll) - v * Math.sin(roll)),
    p[1] + size * (v * Math.cos(roll) + u * Math.sin(roll)),
    p[2] + size * d,
  ];
  const span = 0.78 + 0.22 * unfurled,
    top = at(0, 1.0),
    l = at(-span, 0.16),
    r = at(span, 0.16);
  const lower = at(0, -1.13),
    joint = at(0, 0.12, -0.14);
  const leftEnd = i === 1 ? at(-0.55, -0.63) : lower,
    rightEnd = i === 1 ? at(0.55, -0.63) : lower;
  const tail = i === 1 ? at(0, -0.39) : lower;
  polygon(mesh, [top, l, joint], fabrics[i]);
  polygon(mesh, [top, joint, r], hems[i]);
  polygon(mesh, [l, leftEnd, tail, joint], hems[i]);
  polygon(mesh, [joint, tail, rightEnd, r], fabrics[i]);
  beam(mesh, top, tail, 0.029 * size, "#8e725c");
  beam(mesh, l, r, 0.027 * size, "#9f826b");
  const cord: Point[] = [
    tail,
    at(0.16, -1.5),
    at(-0.13, -1.87),
    at(0.09, -2.05),
  ];
  for (let k = 1; k < cord.length; k++)
    beam(mesh, cord[k - 1], cord[k], size * 0.03, "#a18473");
  for (const h of [-1.29, -1.71]) {
    const f: Face = (u, v) => at(u, h + v, -0.02);
    polygon(mesh, [f(-0.18, 0.08), f(0, 0), f(-0.16, -0.09)], fabrics[i]);
    polygon(mesh, [f(0.18, 0.08), f(0, 0), f(0.16, -0.09)], hems[i]);
  }
  if (letter)
    envelope(mesh, (u, v) => at(u, -2.05 + v, -0.04), 0.83, -0.025, fabrics[i]);
}

function platform(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  r: number,
  stone: string,
  grass: string,
) {
  loft(
    mesh,
    ring(x, y - 3.2, z, r * 0.5, r * 0.47, 8),
    ring(x, y, z, r, r * 0.82, 8),
    stone,
    grass,
  );
}

export function mailLandmark(mesh: Mesh, stage: Stage) {
  const b = stage.beacon;
  if (stage.biome === "meadow") {
    for (let i = 0; i < 3; i++) {
      const x = b.x + 2.8 + i * 2.8,
        z = b.z + 7.8 + (i % 2) * 2.2,
        h = b.y + 2.5 + i * 0.52;
      platform(mesh, x, b.y - 0.14, z, 1.9, "#998c72", "#b7c084");
      prism(mesh, x, b.y - 0.15, z, 0.105, h - b.y + 0.26, 0.084, "#9c795c", 7);
      box(mesh, x, h, z, 1.04, 0.1, 0.14, "#9e805e");
    }
  } else if (stage.biome === "terraces") {
    for (let i = 0; i < 4; i++) {
      const x = b.x + 1.15 + i * 2.65,
        z = b.z + 9.2 + i * 0.6,
        y = b.y + 0.34 + i * 0.59;
      platform(mesh, x, y, z, 2.55, "#987d6b", "#b3ac80");
      prism(mesh, x, y, z, 0.14, 2.06, 0.115, "#817968", 8);
    }
  } else {
    const x = b.x - 6.0,
      y = b.y,
      z = b.z + 9.1;
    platform(mesh, x, y - 0.08, z, 3.46, "#8b8b83", "#b4b198");
    box(mesh, x, y - 0.1, z, 3.9, 2.75, 2.65, "#cfb591");
    const roof = (dz: number): Point[] => [
      [x - 2.35, y + 2.65, z + dz],
      [x, y + 4.05, z + dz],
      [x + 2.35, y + 2.65, z + dz],
    ];
    loft(mesh, roof(1.55), roof(-1.55), "#a76d60", "#c4896e");
    for (const side of [-1, 1]) {
      box(mesh, x + side * 1.6, y + 0.02, z - 1.39, 0.19, 2.61, 0.2, "#8a796b");
      box(
        mesh,
        x + side * 1.16,
        y + 0.84,
        z - 1.36,
        0.68,
        1.06,
        0.13,
        "#78a09b",
      );
    }
    box(mesh, x, y + 0.02, z - 1.38, 0.74, 1.51, 0.14, "#6d817d");
    envelope(
      mesh,
      (u, v) => [x + u, y + 2.26 + v, z - 1.45],
      1.12,
      -0.022,
      "#b46d62",
    );
    const m = stage.story!.marks.at(-1)!;
    for (const s of [-1, 1])
      box(
        mesh,
        m.x + 2.4 + s * 1.48,
        m.y + 0.1,
        m.z + 1.77,
        0.12,
        1.25,
        0.15,
        "#99866f",
      );
    box(mesh, m.x + 2.4, m.y + 1.29, m.z + 1.77, 3.14, 0.105, 0.17, "#af9575");
  }
}

export function mailSignals(
  mesh: Mesh,
  world: SkyWorld,
  t: number,
  elapsed = 30,
) {
  const { stage } = world,
    story = stage.story!;
  const b = stage.beacon;
  const next = world.storyDone.indexOf(false),
    complete = next < 0;
  story.marks.forEach((m, i) => {
    const amount = world.storyDone[i]
      ? 1
      : i === next
        ? world.routeCount / m.route!.count
        : 0;
    if (stage.biome === "meadow") {
      const x = b.x + 2.8 + i * 2.8,
        z = b.z + 7.8 + (i % 2) * 2.2,
        y = b.y + 2.5 + i * 0.52;
      ribbon(
        mesh,
        [x - 0.46, y + 0.12, z],
        0.7 + amount * 3.6,
        t * 0.72 + i,
        fabrics[i],
      );
      if (amount)
        ribbon(
          mesh,
          [x + 0.1, y - 0.12, z - 0.09],
          0.37 + amount * 2.73,
          t * 0.85 + i,
          hems[i],
        );
    } else if (stage.biome === "terraces") {
      const x = b.x + 1.15 + i * 2.65,
        z = b.z + 9.2 + i * 0.6,
        y = b.y + 2.4 + i * 0.59;
      windWheel(
        mesh,
        x,
        y,
        z,
        0.94 + 0.08 * i,
        0.56 + i * 0.57 + amount * (t * 0.96 + 1),
        fabrics[i % 3],
      );
    } else if (i < 3) {
      const x = b.x - 6.0 + (i - 1) * 0.86,
        y = b.y + 3.03,
        z = b.z + 7.49;
      disk(
        mesh,
        (u, v) => [x + u, y + v, z],
        0.172,
        amount > 0 ? "#ffe5a0" : "#9d8071",
        8,
      );
      if (amount)
        ribbon(
          mesh,
          [x, y + 0.145, z],
          0.1 + 0.65 * amount,
          t * 0.56 + i,
          fabrics[i],
        );
    }
  });
  if (stage.biome !== "post") return;
  const last = story.marks.at(-1)!;
  const loading = world.storyDone.filter(Boolean).length;
  const tension = complete
    ? 1
    : next === story.marks.length - 1
      ? world.routeCount / last.route!.count
      : 0;
  // Each letter leaves the same rack in turn; a restored completed trip shows all three flying.
  for (let i = 0; i < 3; i++) {
    const flight = complete
      ? Math.min(1, Math.max(0, (elapsed - i * 0.42) / 8.2))
      : 0;
    const arc = flight * flight * (3 - 2 * flight);
    const from: Point = [
      last.x + 2.4 + (i - 1) * 0.92,
      last.y + 1.44 + tension * (0.34 + 0.16 * Math.sin(t + i)),
      last.z + 1.78,
    ];
    const to: Point = [
      b.x + (i - 1) * 3.05,
      b.y + 5.05 + (i === 1 ? 1.45 : 0),
      b.z + 8.1 + (i % 2) * 1.7,
    ];
    const drift = flight * 0.13 * Math.sin(t * 1.1 + i);
    const position: Point = [
      from[0] + (to[0] - from[0]) * arc + drift,
      from[1] +
        (to[1] - from[1]) * arc +
        2.15 * Math.sin(Math.PI * flight) +
        drift,
      from[2] + (to[2] - from[2]) * arc,
    ];
    if (!complete)
      clothespin(
        mesh,
        from[0],
        from[1] + 0.22,
        from[2] + 0.1,
        i < loading ? 1 : 0,
        0.42,
      );
    kite(
      mesh,
      position,
      0.36 + flight * 0.86,
      i,
      t,
      i < loading ? 1 : 0,
      i < loading || complete,
    );
  }
}
