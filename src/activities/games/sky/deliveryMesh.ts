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
import { oceanSurface } from "./tideMesh";
import { actionToken, kite } from "./postMesh";
import { cue, inset, routeArrow } from "./routeFaces";
import { routeActionAt, routePictureIndex, type StoryMark } from "./story";
import type { SkyWorld, Stage } from "./world";

const tau = 2 * Math.PI;
const gold = "#ffe188";
const deep = "#243b50";
const cream = "#fff1ce";
const aqua = "#8cddcb";

export function isDeliveryVoyage(biome: Stage["biome"]) {
  return biome === "kelp" || biome === "falls" || biome === "phosphor";
}

// The ray's broad fins and whip tail stay legible against both sand and water.
export function stingray(mesh: Mesh, t: number) {
  const y = 0.66 + 0.07 * Math.sin(t * 1.6);
  oval(mesh, 0, y, 0.04, 0.5, 0.19, 0.59, "#568f9a");
  for (const side of [-1, 1]) {
    const tip: Point = [side * 1.28, y + 0.12 + 0.15 * Math.sin(t * 2), -0.27];
    const joint: Point = [side * 0.56, y + 0.15, 0.11];
    const edge: Point[] = [
      [side * 0.19, y + 0.065, 0.53],
      tip,
      [side * 0.65, y - 0.035, -0.47],
      [side * 0.18, y, -0.42],
    ];
    for (let i = 0; i < edge.length; i++)
      polygon(
        mesh,
        [edge[i], edge[(i + 1) % edge.length], joint],
        i % 2 ? "#70b3ac" : "#5c9da5",
      );
    polygon(mesh, [edge[0], tip, [side * 0.6, y + 0.1, 0.19]], "#bfdfbb");
    oval(mesh, side * 0.22, y + 0.15, 0.32, 0.116, 0.134, 0.106, "#b8d8b7");
    oval(mesh, side * 0.22, y + 0.18, 0.4, 0.06, 0.077, 0.043, deep);
    for (let i = 0; i < 3; i++)
      patch(
        mesh,
        side * (0.32 + i * 0.15),
        y + 0.16 - i * 0.008,
        -0.015 - i * 0.045,
        0.043,
        0.052,
        "#e6dab1",
        6,
      );
  }
  const tail: Point[] = [
    [0, y, -0.38],
    [0.04, y - 0.06, -0.8],
    [0.23, y - 0.03, -1.23],
    [0.42, y + 0.12, -1.57],
    [0.46 + 0.15 * Math.sin(t * 1.8), y + 0.24, -1.76],
  ];
  for (let i = 1; i < tail.length; i++)
    beam(mesh, tail[i - 1], tail[i], 0.125 - i * 0.022, "#507881");
}

export function kingfisher(mesh: Mesh, t: number) {
  const y = 0.035 * Math.sin(t * 2);
  for (const side of [-1, 1]) {
    beam(
      mesh,
      [side * 0.13, 0.16, 0.06],
      [side * 0.15, 0.055, 0.25],
      0.087,
      "#ca8350",
    );
    beam(
      mesh,
      [side * 0.14, 0.28, 0.03],
      [side * 0.13, 0.12, 0.1],
      0.074,
      "#b9764a",
    );
  }
  oval(mesh, 0, 0.67 + y, -0.04, 0.34, 0.48, 0.34, "#36829a");
  oval(mesh, 0, 0.64 + y, 0.16, 0.255, 0.36, 0.21, "#e49752");
  for (const side of [-1, 1]) {
    const tip: Point = [side * 0.34, 0.36 + y, -0.57];
    const back: Point[] = [
      [side * 0.21, 1.01 + y, -0.01],
      [side * 0.45, 0.81 + y, 0.03],
      tip,
      [side * 0.24, 0.68 + y, -0.3],
    ];
    polygon(mesh, back, "#2e7898");
    polygon(mesh, [back[0], [side * 0.43, 0.8 + y, -0.09], tip], "#65bcc2");
    oval(mesh, side * 0.065, 0.44 + y, -0.47, 0.097, 0.08, 0.32, "#458aa0");
  }
  oval(mesh, 0, 1.19 + y, 0, 0.352, 0.295, 0.32, "#308aa5");
  for (const side of [-1, 1]) {
    oval(mesh, side * 0.243, 1.14 + y, 0.135, 0.126, 0.086, 0.135, "#efe5c9");
    oval(mesh, side * 0.202, 1.25 + y, 0.218, 0.059, 0.067, 0.045, deep);
    for (let j = 0; j < 3; j++) {
      beam(
        mesh,
        [side * (0.11 + 0.068 * j), 1.447 + y - 0.025 * j, 0.14],
        [side * (0.12 + 0.069 * j), 1.454 + y - 0.025 * j, -0.09],
        0.028,
        "#90d3ca",
      );
    }
  }
  const a: Point = [-0.095, 1.21 + y, 0.25],
    b: Point = [0.095, 1.21 + y, 0.25],
    tip: Point = [0, 1.16 + y, 1.01];
  polygon(mesh, [a, b, tip], "#384956");
  polygon(mesh, [a, tip, [0, 1.105 + y, 0.29]], "#99694f");
  polygon(mesh, [b, tip, [0, 1.105 + y, 0.29]], "#b27f5f");
}

export function harborSeal(mesh: Mesh, t: number) {
  const y = 0.032 * Math.sin(t * 1.8);
  for (const s of [-1, 1]) {
    const tail: Point[] = [
      [s * 0.12, 0.13, -0.43],
      [s * 0.25, 0.24, -0.93],
      [s * 0.39, 0.19, -0.81],
      [s * 0.26, 0.11, -0.49],
    ];
    polygon(mesh, tail, "#77819a");
    oval(mesh, s * 0.43, 0.17, 0.06, 0.228, 0.085, 0.31, "#8293a2");
  }
  oval(mesh, 0, 0.41 + y, -0.09, 0.429, 0.38, 0.58, "#8b9aa7");
  oval(mesh, 0, 0.7 + y, 0.18, 0.31, 0.415, 0.325, "#a7b1b5");
  oval(mesh, 0, 1.08 + y, 0.26, 0.377, 0.292, 0.32, "#adb8bc");
  for (const s of [-1, 1]) {
    oval(mesh, s * 0.108, 1.014 + y, 0.53, 0.147, 0.139, 0.103, "#e5dbbd");
    oval(mesh, s * 0.193, 1.167 + y, 0.486, 0.06, 0.068, 0.048, deep);
    for (let i = 0; i < 3; i++)
      beam(
        mesh,
        [s * 0.15, 1.015 + y - 0.027 * i, 0.6],
        [s * (0.49 - 0.03 * i), 1.08 + y - 0.073 * i, 0.63],
        0.017,
        "#f3e6c4",
      );
    for (let i = 0; i < 3; i++)
      oval(
        mesh,
        s * (0.348 - 0.027 * i),
        0.54 + y + 0.046 * i,
        -0.26 + 0.15 * i,
        0.052,
        0.039,
        0.055,
        "#657a8a",
      );
  }
  oval(mesh, 0, 1.095 + y, 0.574, 0.091, 0.057, 0.05, deep);
}

function star(mesh: Mesh, face: Face, r: number) {
  const edge = (i: number) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 ? r * 0.45 : r;
    return face(radius * Math.cos(a), radius * Math.sin(a));
  };
  for (let i = 0; i < 10; i++)
    polygon(mesh, [face(0, 0), edge(i), edge(i + 1)], gold);
}

const spacing = 0.54;

// Each face has its own reading coordinates. Turning the board around preserves
// both the printed pictures and the starting edge from the child's perspective.
export function deliverySequence(
  mesh: Mesh,
  face: Face,
  normal: number,
  mark: StoryMark,
  filled: number,
  done: boolean,
) {
  const route = mark.route!;
  const half = ((route.count - 1) * spacing) / 2;
  const fromRight = route.readFrom === "end";
  const start = fromRight ? half : -half;
  const direction = fromRight ? -1 : 1;
  const rail = 0.27;
  star(mesh, inset(face, start, rail, 1), 0.23);
  polygon(
    mesh,
    [
      face(start + direction * 0.24, rail - 0.024),
      face(-start - direction * 0.17, rail - 0.024),
      face(-start - direction * 0.17, rail + 0.024),
      face(start + direction * 0.24, rail + 0.024),
    ],
    "#b7a565",
  );
  polygon(
    mesh,
    [
      face(-start - direction * 0.19, rail - 0.086),
      face(-start, rail),
      face(-start - direction * 0.19, rail + 0.086),
    ],
    "#e8cc82",
  );
  for (let beat = 0; beat < route.count; beat++) {
    const picture = routePictureIndex(route, beat);
    actionToken(
      mesh,
      inset(face, picture * spacing - half, -0.18, 1.1),
      normal,
      routeActionAt(route, beat),
      done || beat < filled,
      !done && filled > 0 && beat === filled,
    );
  }
}

function mooring(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  progress: number,
) {
  const angle = (1 - progress) * 0.85 + 0.08;
  const at = (a: number): Point => [
    x + 0.28 * Math.cos(a),
    y + 0.24 + 0.3 * Math.sin(a),
    z + 0.11 * Math.cos(a + angle),
  ];
  for (let i = 0; i < 12; i++)
    beam(mesh, at((tau * i) / 12), at((tau * (i + 1)) / 12), 0.086, "#dbb57c");
  const end = at(angle);
  beam(
    mesh,
    end,
    [x + 0.29 + 0.26 * progress, y + 0.03, z - 0.03],
    0.052,
    "#d8be95",
  );
}

export function deliveryStation(
  mesh: Mesh,
  mark: StoryMark,
  biome: Stage["biome"],
  filled: number,
  done: boolean,
  t: number,
) {
  const { x, y, z } = mark,
    route = mark.route!;
  const width = Math.max(1.8, route.count * spacing + 0.13);
  const p = done ? 1 : filled / route.count;
  const panelZ = z + 0.45,
    center = y + 1.46;
  const tread =
    (dy: number): Face =>
    (u, v) => [x + u, y + 0.194 + dy + v * 0.135, z - 0.15 + v * 0.88];
  const next = routeActionAt(route, Math.min(route.count - 1, filled));
  const rim = (action: "step" | "punch") =>
    done ? aqua : filled > 0 && next === action ? gold : "#aeafa2";
  disk(mesh, tread(0), 0.85, rim("step"), 12);
  disk(mesh, tread(0.018), 0.75, "#315f70", 12);
  cue(mesh, inset(tread(0.03), 0, -0.2, 0.63), "step", "#def9eb");
  for (const k of [-1, 1])
    box(
      mesh,
      x + k * width * 0.36,
      y + 0.12,
      panelZ,
      0.126,
      1.63,
      0.16,
      "#746b5e",
    );
  box(
    mesh,
    x,
    center - 0.55,
    panelZ,
    width,
    1.13,
    0.19,
    done ? "#579e92" : "#aa9475",
  );
  box(mesh, x, center + 0.56, panelZ, 0.88, 0.51, 0.17, "#647b81");
  for (const side of [-1, 1]) {
    const face: Face = (u, v) => [
      x - side * u,
      center + v,
      panelZ + side * 0.11,
    ];
    polygon(
      mesh,
      [
        face(-width / 2 + 0.067, -0.49),
        face(width / 2 - 0.067, -0.49),
        face(width / 2 - 0.067, 0.512),
        face(-width / 2 + 0.067, 0.512),
      ],
      done ? "#315852" : "#263b4d",
    );
    const front: Face = (u, v) => [
      x - side * u,
      center + v,
      panelZ + side * 0.125,
    ];
    deliverySequence(mesh, front, side, mark, filled, done);
    routeArrow(mesh, inset(front, 0, 0.81, 0.85), mark.symbol, cream);
    const button = inset(front, 0, -0.735, 1);
    disk(mesh, button, 0.207, rim("punch"), 8);
    const stamp: Face = (u, v) => [
      x - side * u,
      center - 0.735 + v,
      panelZ + side * 0.15,
    ];
    cue(mesh, inset(stamp, 0, 0, 0.255), "punch", deep);
  }
  // A miniature of the actual mechanism moves with each successful input.
  const cap = center + 1.055;
  if (biome === "kelp") {
    mooring(mesh, x, cap, panelZ, p);
  } else if (biome === "falls") {
    for (const s of [-1, 1])
      box(
        mesh,
        x + s * 0.34,
        cap - 0.015,
        panelZ,
        0.07,
        0.55,
        0.095,
        "#82949a",
      );
    box(mesh, x, cap + 0.04 + p * 0.21, panelZ, 0.6, 0.23, 0.1, "#a0bec0");
    box(
      mesh,
      x,
      cap,
      panelZ - 0.016,
      0.5,
      0.065 + p * 0.16,
      0.1,
      p > 0 ? "#a1dddf" : "#58788a",
    );
  } else {
    prism(mesh, x, cap, panelZ, 0.29, 0.11, 0.245, "#69838c", 8);
    oval(
      mesh,
      x,
      cap + 0.18 + 0.08 * p,
      panelZ,
      0.19 + 0.08 * p,
      0.158 + 0.11 * p,
      0.17,
      p > 0 ? "#b4f2df" : "#79929b",
    );
    if (p > 0)
      patch(mesh, x, cap + 0.35 + p * 0.1, panelZ, 0.07, 0.07, "#e4f6d3", 6);
  }
  if (done && biome === "kelp")
    beam(
      mesh,
      [x + 0.49, cap + 0.035, panelZ],
      [x + 0.64, cap + 0.07 + 0.026 * Math.sin(t), panelZ + 0.13],
      0.063,
      "#d8be95",
    );
}

export function kelpFronds(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  size: number,
) {
  for (let k = 0; k < 3; k++) {
    const tilt = (k - 1) * 0.16;
    const f = (h: number, w: number): Point => [
      x + size * (tilt * h + 0.12 * Math.sin(4.6 * h + k) + w),
      y + size * h * (0.75 + 0.14 * k),
      z + k * 0.07 + 0.075 * size * Math.sin(3 * h + k),
    ];
    for (let i = 0; i < 4; i++) {
      const h = i / 4,
        next = (i + 1) / 4;
      const w = (a: number) => 0.016 + 0.082 * Math.sin(Math.PI * a);
      polygon(
        mesh,
        [f(h, -w(h)), f(next, -w(next)), f(next, w(next)), f(h, w(h))],
        k === 1 ? "#6eab80" : "#497d6c",
      );
    }
  }
}

function stack(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  r: number,
  color: string,
  top: string,
) {
  loft(
    mesh,
    ring(x, -6, z, r * 0.73, r * 0.71, 8),
    ring(x, y, z, r, r * 0.87, 8),
    color,
    top,
  );
}

function fallsLedge(stage: Stage, i: number) {
  const b = stage.beacon;
  return {
    x: b.x - 6.8 - i * 2.4,
    y: b.y + 1.55 + i * 0.72,
    z: b.z + 4.65 + i * 1.83,
  };
}

function tower(stage: Stage) {
  const b = stage.beacon;
  return { x: b.x + 3.75, y: b.y + 0.16, z: b.z + 7.9 };
}

export function deliveryLandmark(mesh: Mesh, stage: Stage) {
  const { x, y, z } = stage.beacon;
  const sea =
    stage.biome === "kelp"
      ? ["#51998e", "#a9d3ad"]
      : stage.biome === "falls"
        ? ["#749aae", "#bad1da"]
        : ["#405f7c", "#90cec4"];
  oceanSurface(mesh, sea[0], sea[1]);
  if (stage.biome === "kelp") {
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1;
      const px = x + side * (5.8 + (i % 3) * 0.8),
        pz = z + 4.5 + i * 1.65;
      stack(mesh, px, y - 0.41, pz, 1.6 + (i % 3) * 0.3, "#79958a", "#9ab794");
      for (let j = 0; j < 3; j++)
        kelpFronds(
          mesh,
          px + 0.41 * (j - 1),
          y - 0.4,
          pz + 0.23 * (j % 2),
          1.62 + ((i + j) % 3) * 0.48,
        );
    }
    for (let i = 0; i < 3; i++) {
      const cx = x + 4.9 + i * 2.5,
        cz = z + 2.3 + i * 2.15;
      stack(mesh, cx, y - 0.55, cz, 0.85, "#8d9985", "#c0ba93");
      prism(mesh, cx, y - 0.52, cz, 0.22, 0.71, 0.22, "#92785e", 8);
    }
  } else if (stage.biome === "falls") {
    for (let i = 0; i < 4; i++) {
      const p = fallsLedge(stage, i);
      stack(mesh, p.x, p.y, p.z, 2.77, "#788b9a", "#b0c7c6");
      for (const k of [-1, 1]) {
        const cx = p.x + k * 0.94,
          cz = p.z - 0.93;
        prism(mesh, cx, p.y, cz, 0.24, 0.78, 0.18, "#899ba1", 6);
        prism(mesh, cx, p.y + 0.78, cz, 0.26, 0.11, 0.25, "#c4d1c7", 6);
      }
      for (let j = 0; j < 3; j++) {
        const cx = p.x - 0.48 + j * 0.51,
          cz = p.z + 0.81;
        prism(mesh, cx, p.y, cz, 0.36, 0.75 + j * 0.32, 0.22, "#959db6", 6);
        prism(
          mesh,
          cx,
          p.y + 0.75 + j * 0.32,
          cz,
          0.22,
          0.33,
          0.008,
          "#c2ced9",
          6,
        );
      }
    }
  } else {
    const p = tower(stage);
    stack(mesh, p.x, p.y - 0.2, p.z, 4.45, "#546a83", "#8297a5");
    prism(mesh, p.x, p.y - 0.19, p.z, 2.49, 0.54, 2.25, "#6b7d96", 8);
    prism(mesh, p.x, p.y + 0.34, p.z, 1.95, 2.04, 1.56, "#61798d", 8);
    box(mesh, p.x, p.y + 2.34, p.z, 5.41, 1.85, 2.58, "#63788b");
    box(mesh, p.x, p.y + 2.18, p.z, 5.64, 0.22, 2.79, "#b6b09a");
    box(mesh, p.x, p.y + 4.17, p.z, 5.65, 0.17, 2.82, "#d6bb92");
    loft(
      mesh,
      ring(p.x, p.y + 4.35, p.z, 3.82, 2.15, 4, Math.PI / 4),
      ring(p.x, p.y + 5.64, p.z, 0.66, 0.53, 4, Math.PI / 4),
      "#477584",
    );
    prism(mesh, p.x, p.y + 5.64, p.z, 0.31, 0.51, 0.265, "#d7c193", 8);
    prism(mesh, p.x, p.y + 6.15, p.z, 0.32, 0.28, 0.018, "#8ba6a6", 8);
  }
}

function windowSymbol(
  mesh: Mesh,
  face: Face,
  index: number,
  glass: string,
  icon: string,
) {
  disk(mesh, face, 0.738, "#c1ac88", 12);
  const insetZ =
    (n: number): Face =>
    (u, v) => {
      const p = face(u, v);
      return [p[0], p[1], p[2] - n];
    };
  const art = insetZ(0.045);
  disk(mesh, insetZ(0.018), 0.635, glass, 12);
  if (index === 0) {
    const heel = art(0, -0.31);
    for (let i = 0; i < 6; i++) {
      const at = (n: number): Point => {
        const a = Math.PI * (0.05 + (0.9 * n) / 6);
        return art(0.455 * Math.cos(a), -0.16 + 0.49 * Math.sin(a));
      };
      polygon(mesh, [heel, at(i), at(i + 1)], i % 2 ? icon : "#f4d1a4");
    }
    polygon(
      mesh,
      [
        art(-0.12, -0.29),
        art(0.12, -0.29),
        art(0.16, -0.37),
        art(-0.16, -0.37),
      ],
      icon,
    );
  } else if (index === 1) {
    disk(mesh, inset(art, 0, 0.005, 1), 0.325, icon, 12);
    disk(mesh, inset(insetZ(0.06), -0.09, 0.113, 1), 0.113, "#fffae2", 10);
    polygon(
      mesh,
      [
        art(-0.42, -0.18),
        art(0, -0.31),
        art(0.42, -0.18),
        art(0.26, -0.38),
        art(-0.21, -0.4),
      ],
      "#c3bbcf",
    );
  } else {
    // Draw the crescent as contiguous quads, to keep the glass visible through its hollow.
    for (let i = 0; i < 16; i++) {
      const edge = (j: number, inner: boolean): Point => {
        const a = (j / 16) * Math.PI;
        return art(
          0.12 - (inner ? 0.2 : 0.52) * Math.sin(a),
          0.4 * Math.cos(a),
        );
      };
      polygon(
        mesh,
        [edge(i, false), edge(i + 1, false), edge(i + 1, true), edge(i, true)],
        icon,
      );
    }
    disk(mesh, inset(art, 0.29, 0.09, 1), 0.068, icon, 6);
  }
}

export function deliverySignals(
  mesh: Mesh,
  world: SkyWorld,
  t: number,
  elapsed = 20,
) {
  const { stage } = world,
    story = stage.story!,
    b = stage.beacon;
  const next = world.storyDone.indexOf(false);
  const fractions = story.marks.map((mark, i) =>
    world.storyDone[i]
      ? 1
      : i === next
        ? world.routeCount / mark.route!.count
        : 0,
  );
  const progress = fractions.reduce((a, f) => a + f, 0) / fractions.length;
  if (stage.biome === "kelp") {
    fractions.forEach((f, i) => {
      const x = b.x + 4.9 + i * 2.5,
        z = b.z + 2.3 + i * 2.15;
      mooring(mesh, x, b.y + 0.24, z, f);
      const end: Point = [x - 0.2 - f * 0.64, b.y + 0.23, z - 0.63 - f * 0.62];
      const rest: Point = [x + 0.06, b.y + 0.34, z];
      const middle: Point = [
        (rest[0] + end[0]) / 2,
        b.y + 0.23 - 0.27 * (1 - f),
        (rest[2] + end[2]) / 2,
      ];
      beam(mesh, rest, middle, 0.058, "#d7bf92");
      beam(mesh, middle, end, 0.058, "#d7bf92");
      patch(
        mesh,
        ...end,
        0.24 + 0.28 * f,
        0.18 + 0.17 * f,
        f > 0 ? "#afdfc3" : "#8ab6a6",
        9,
      );
    });
  } else if (stage.biome === "falls") {
    fractions.forEach((f, i) => {
      const { x, y, z } = fallsLedge(stage, i);
      box(mesh, x, y + 0.055 + f * 0.55, z - 0.94, 1.72, 0.61, 0.13, "#8baab5");
      const width = 0.15 + 1.27 * f,
        front = z - 2.47;
      const water = f > 0 ? "#72c6d2" : "#889fad";
      polygon(
        mesh,
        [
          [x - width / 2, y + 0.06, z - 0.65],
          [x + width / 2, y + 0.06, z - 0.65],
          [x + width / 2, y + 0.09, front],
          [x - width / 2, y + 0.09, front],
        ],
        water,
      );
      polygon(
        mesh,
        [
          [x - width / 2, y + 0.09, front],
          [x + width / 2, y + 0.09, front],
          [x + width * 0.65, y - 6, front - 0.61],
          [x - width * 0.65, y - 6, front - 0.61],
        ],
        water,
      );
      if (f > 0)
        for (let j = 0; j < 4; j++) {
          const distance = ((t * 0.38 + j / 4 + i * 0.17) % 1) * 5.55;
          const cx = x + width * (j / 4 - 0.38);
          beam(
            mesh,
            [cx, y + 0.04 - distance, front - 0.08 - distance * 0.1],
            [cx, y - 0.33 - distance, front - 0.13 - distance * 0.1],
            0.052,
            "#cceee8",
          );
        }
    });
  } else {
    const p = tower(stage);
    const panes = ["#e69d78", "#a8d8d2", "#c4b3e1"];
    // The first and second stones light their own windows. The two remaining
    // stones charge the moon window together, until the final beat lights it.
    const levels = [
      fractions[0],
      fractions[1],
      (fractions[2] + fractions[3]) / 2,
    ];
    for (let i = 0; i < levels.length; i++) {
      const x = p.x + (i - 1) * 1.64;
      const level = levels[i];
      const lit = level === 1;
      windowSymbol(
        mesh,
        (u, v) => [x + u, p.y + 3.29 + v, p.z - 1.305],
        i,
        lit ? panes[i] : "#415b70",
        lit ? "#fff4cf" : "#91a3aa",
      );
      if (level > 0)
        box(
          mesh,
          x - (1 - level) * 0.58,
          p.y + 2.49,
          p.z - 1.34,
          1.14 * level,
          0.095,
          0.052,
          panes[i],
        );
    }
  }
  // As the line is moored or water is released, the letter-bearing kite approaches
  // the recipient. The last successful beat brings it down to hand height.
  const finalDescent =
    next === -1 ? Math.min(1, Math.max(0, elapsed / 2.8)) : 0;
  // Set the envelope in front of the recipient, within reach of their right side.
  const x = b.x + 2.97 + (1 - progress) * 2.68;
  const height = b.y + 2.37 + (1 - progress) * 2.5 + (1 - finalDescent) * 0.91;
  kite(
    mesh,
    [x + 0.085 * Math.sin(t), height, b.z - 0.18 + (1 - progress) * 5.2],
    0.65,
    stage.biome === "kelp" ? 0 : stage.biome === "falls" ? 1 : 2,
    t,
    1,
    true,
  );
}
