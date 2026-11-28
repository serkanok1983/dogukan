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
import { cue, inset, stationPlate } from "./routeFaces";
import { routeActionAt, type RouteAction, type StoryMark } from "./story";
import type { SkyWorld, Stage } from "./world";

const ink = "#283f51",
  ivory = "#fff1cf",
  mint = "#89efd1",
  gold = "#ffda85";
const seaLevel = -0.65;
export function isTideVoyage(biome: Stage["biome"]) {
  return biome === "tide" || biome === "nacre" || biome === "chime";
}

export function crab(mesh: Mesh, time: number) {
  const rise = 0.025 * Math.sin(time * 2.2);
  oval(mesh, 0, 0.61 + rise, 0, 0.54, 0.29, 0.34, "#cf6957");
  oval(mesh, 0, 0.52 + rise, 0.17, 0.43, 0.15, 0.2, "#e99a77");
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const hip: Point = [side * 0.34, 0.49 + rise, (j - 1) * 0.17];
      const knee: Point = [
        side * (0.65 + 0.07 * (j % 2)),
        0.36 + rise,
        (j - 1) * 0.27,
      ];
      beam(mesh, hip, knee, 0.092, "#ad6455");
      beam(
        mesh,
        knee,
        [side * (0.78 + 0.06 * (j % 2)), 0.07, (j - 1) * 0.34],
        0.066,
        "#d88566",
      );
    }
    const lift = 0.075 * Math.sin(time * 2.65 + side);
    const wrist: Point = [side * 0.65, 0.78 + rise + lift, 0.16];
    beam(mesh, [side * 0.4, 0.59 + rise, 0.08], wrist, 0.16, "#c87560");
    oval(mesh, ...wrist, 0.23, 0.2, 0.16, "#e68768");
    const a: Point = [side * 0.72, 0.86 + rise + lift, 0.17];
    beam(mesh, a, [side * 0.81, 1.14 + rise + lift, 0.18], 0.114, "#e99573");
    beam(
      mesh,
      [side * 0.6, 0.84 + rise + lift, 0.2],
      [side * 0.56, 1.06 + rise + lift, 0.22],
      0.095,
      "#edaa80",
    );
    beam(
      mesh,
      [side * 0.2, 0.77 + rise, 0.1],
      [side * 0.24, 1.01 + rise, 0.14],
      0.072,
      "#b4755b",
    );
    oval(mesh, side * 0.24, 1.055 + rise, 0.16, 0.105, 0.112, 0.092, ivory);
    oval(mesh, side * 0.24, 1.07 + rise, 0.244, 0.049, 0.064, 0.029, ink);
  }
  beam(
    mesh,
    [-0.12, 0.61 + rise, 0.304],
    [0.1, 0.6 + rise, 0.308],
    0.024,
    "#804e4d",
  );
}

export function pearlDiverKit(mesh: Mesh, bob: number) {
  // A diving hood and a shell carried at the chest distinguish İnci from the ferry captain.
  prism(mesh, 0, 1.46 + bob, -0.035, 0.33, 0.135, 0.245, "#ab859f", 8);
  for (const s of [-1, 1]) {
    const face: Face = (u, v) => [s * 0.19 + u, 1.32 + bob + v, 0.315];
    disk(mesh, face, 0.135, "#dfba91", 10);
    disk(
      mesh,
      (u, v) => [s * 0.19 + u, 1.32 + bob + v, 0.326],
      0.096,
      "#91bcbe",
      10,
    );
    disk(mesh, (u, v) => [s * 0.19 + u, 1.32 + bob + v, 0.334], 0.047, ink, 8);
  }
  beam(
    mesh,
    [-0.07, 1.33 + bob, 0.32],
    [0.07, 1.33 + bob, 0.32],
    0.045,
    "#d4ac88",
  );
  shell(mesh, 0, 0.62 + bob, 0.34, 0.3, "#deb5ab", ivory);
}

export function puffin(mesh: Mesh, time: number) {
  const bob = 0.026 * Math.sin(time * 2),
    wave = 0.09 * Math.sin(time * 2.6);
  for (const s of [-1, 1]) {
    oval(mesh, s * 0.17, 0.083, 0.12, 0.14, 0.075, 0.22, "#df9a59");
    beam(
      mesh,
      [s * 0.16, 0.08, 0.01],
      [s * 0.16, 0.32, 0.005],
      0.087,
      "#ce8e5e",
    );
  }
  oval(mesh, 0, 0.68 + bob, -0.015, 0.37, 0.47, 0.29, "#3c5260");
  oval(mesh, 0, 0.66 + bob, 0.17, 0.28, 0.37, 0.18, "#f0e9d4");
  oval(mesh, 0, 1.22 + bob, 0.02, 0.39, 0.34, 0.32, "#384b5c");
  for (const s of [-1, 1]) {
    oval(mesh, s * 0.19, 1.24 + bob, 0.199, 0.21, 0.23, 0.155, "#f5e9cd");
    oval(mesh, s * 0.2, 1.32 + bob, 0.31, 0.075, 0.083, 0.051, "#be8b76");
    oval(mesh, s * 0.2, 1.32 + bob, 0.352, 0.047, 0.057, 0.029, ink);
    const joint: Point = [s * 0.28, 0.85 + bob, 0.02],
      tip: Point = [s * (0.58 + wave), 0.43 + bob, -0.17];
    loft(
      mesh,
      ring(...tip, 0.045, 0.085, 6),
      ring(...joint, 0.16, 0.23, 6),
      "#46586a",
      "#596777",
    );
  }
  // The puffin's tall, compressed bill has a grey root, golden band, and coral tip.
  const slice = (z: number, w: number, h: number): Point[] => [
    [-w, 1.17 + bob + h, z],
    [w, 1.17 + bob + h, z],
    [w * 0.85, 1.16 + bob - h, z],
    [-w * 0.85, 1.16 + bob - h, z],
  ];
  loft(mesh, slice(0.28, 0.17, 0.19), slice(0.4, 0.158, 0.154), "#7c8d90");
  loft(mesh, slice(0.4, 0.158, 0.154), slice(0.49, 0.14, 0.123), "#efba67");
  loft(mesh, slice(0.49, 0.14, 0.123), slice(0.65, 0.03, 0.045), "#eb8564");
  for (const s of [-1, 1])
    beam(
      mesh,
      [s * 0.147, 1.15 + bob, 0.44],
      [s * 0.044, 1.14 + bob, 0.63],
      0.021,
      "#9f6053",
    );
}

function shell(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  r: number,
  lip: string,
  pearl: string,
) {
  const base: Point = [x, y, z],
    ribs = 8;
  for (let i = 0; i < ribs; i++) {
    const a = -0.98 + (i * 1.96) / ribs,
      b = -0.98 + ((i + 1) * 1.96) / ribs;
    const at = (angle: number, scale: number, depth: number): Point => [
      x + Math.sin(angle) * r * scale,
      y + Math.cos(angle) * r * scale,
      z + depth * r,
    ];
    const crest = at((a + b) / 2, 1.09, -0.23);
    polygon(mesh, [base, at(a, 0.94, -0.12), crest], i % 2 ? lip : pearl);
    polygon(mesh, [base, crest, at(b, 0.94, -0.12)], i % 2 ? pearl : lip);
  }
}

// All three physical objects use the same sequence symbols. The buoy, scallop and hanging
// tubes surround the plate at its actual position, with a tread immediately in front.
export function tideStation(
  mesh: Mesh,
  mark: StoryMark,
  biome: Stage["biome"],
  filled: number,
  done: boolean,
  time: number,
) {
  const route = mark.route;
  if (!route) return;
  const { x, y, z } = mark;
  const current = routeActionAt(route, Math.min(filled, route.count - 1));
  const glow = (action: RouteAction) =>
    done ? mint : current === action ? gold : "#82949f";
  const backZ = z + 0.42;
  const floor =
    (layer: number): Face =>
    (u, v) => [x + u, y + 0.23 + v * 0.22 + layer, z - 0.18 + v * 0.87];
  disk(mesh, floor(0), 0.82, glow("step"), 12);
  disk(mesh, floor(0.014), 0.73, done ? "#386e62" : "#3a5361", 12);
  cue(mesh, inset(floor(0.025), 0, -0.14, 0.52), "step", glow("step"));
  const lift = 0.035 * Math.sin(time * 1.6 + z);
  const signY = y + 1.19 + (biome === "tide" ? lift : 0);
  if (biome === "tide") {
    const bodyY = y + 0.19 + lift;
    prism(mesh, x, bodyY, backZ, 0.42, 0.24, 0.65, "#c26c59", 8);
    prism(mesh, x, bodyY + 0.24, backZ, 0.65, 0.16, 0.58, ivory, 8);
    prism(
      mesh,
      x,
      bodyY + 0.4,
      backZ,
      0.58,
      0.24,
      0.23,
      done ? "#51a69b" : "#d18068",
      8,
    );
    prism(mesh, x, bodyY + 0.61, backZ, 0.12, 1.22, 0.11, "#637876", 8);
    for (const s of [-1, 1])
      beam(
        mesh,
        [x + s * 0.57, signY + 0.4, backZ],
        [x, signY + 1.05, backZ],
        0.075,
        "#dfae80",
      );
    prism(
      mesh,
      x,
      signY + 0.98,
      backZ,
      0.15,
      0.19,
      0.14,
      filled || done ? "#ffeab6" : "#bf9281",
      8,
    );
  } else if (biome === "nacre") {
    prism(mesh, x, y + 0.15, backZ, 0.34, 0.56, 0.19, "#82969f", 8);
    const openness = 0.12 * (filled / route.count);
    shell(
      mesh,
      x,
      signY - 0.32,
      backZ + 0.26,
      1.42 + openness,
      "#c9abbd",
      done ? "#e6ffef" : "#ebd3bd",
    );
    const glass: Face = (u, v) => [
      x + u,
      signY + 0.73 + v * 0.81,
      backZ + 0.03,
    ];
    disk(mesh, glass, 0.34, "#ac8b98", 16);
    disk(
      mesh,
      (u, v) => [x + u, signY + 0.73 + v * 0.81, backZ + 0.016],
      0.284,
      done ? "#b4f0d7" : "#9dc3d0",
      16,
    );
    beam(
      mesh,
      [x - 0.12, signY + 0.74, backZ],
      [x + 0.096, signY + 0.87, backZ],
      0.034,
      ivory,
    );
  } else {
    for (const s of [-1, 1])
      beam(
        mesh,
        [x + s * 0.78, y + 0.12, backZ + 0.13],
        [x + s * 0.78, signY + 0.99, backZ + 0.13],
        0.085,
        "#8d806c",
      );
    box(mesh, x, signY + 1.0, backZ + 0.1, 1.68, 0.12, 0.19, "#947c64");
    for (let i = 0; i < 3; i++) {
      const length = 0.3 + 0.083 * i,
        swing =
          (done ? 0.08 : 0.018 + 0.011 * filled) *
          Math.sin(time * (1.7 + i * 0.1) + i + x);
      const top: Point = [x + (i - 1) * 0.33, signY + 0.92, backZ + 0.085];
      const lower: Point = [top[0] + swing, top[1] - 0.13, top[2]];
      beam(mesh, top, lower, 0.023, "#705d5d");
      prism(
        mesh,
        lower[0],
        lower[1] - length,
        lower[2],
        0.082,
        length,
        0.08,
        done ? "#cde8cc" : i % 2 ? "#d4b387" : "#c5987f",
        8,
      );
    }
  }
  const frontZ = backZ - 0.23;
  box(
    mesh,
    x,
    signY - 0.43,
    backZ - 0.13,
    1.94,
    0.94,
    0.16,
    done ? "#579b8e" : "#847b75",
  );
  const plate = (face: Face, normal: number) => {
    const panel = [
      [-0.91, -0.376],
      [-0.91, 0.397],
      [-0.8, 0.47],
      [0.79, 0.47],
      [0.91, 0.395],
      [0.91, -0.376],
    ].map(([u, v]) => face(u, v));
    polygon(mesh, panel, done ? "#395e5a" : "#344958");
    const facing =
      (offset: number): Face =>
      (u, v) => {
        const p = face(u, v);
        p[2] += normal * offset;
        return p;
      };
    stationPlate(mesh, facing(0.015), mark, filled, done, normal);
    const button = inset(facing(0.048), 0, -0.61, 1);
    disk(mesh, button, 0.245, glow("punch"), 10);
    cue(
      mesh,
      inset(facing(0.064), 0, -0.61, 0.3),
      "punch",
      current === "punch" || done ? ink : ivory,
    );
  };
  plate((u, v) => [x + u, signY + v, frontZ - 0.01], -1);
  // The Sedef route doubles back onto the first bank. Returning from the far side
  // presents the same count and arrow without hiding the tokens behind their rim.
  const farZ = backZ + 0.48;
  box(
    mesh,
    x,
    signY - 0.43,
    farZ - 0.05,
    1.94,
    0.94,
    0.09,
    done ? "#579b8e" : "#847b75",
  );
  plate((u, v) => [x - u, signY + v, farZ + 0.003], 1);
}

function jetty(mesh: Mesh, x: number, y: number, z: number, length: number) {
  for (const s of [-1, 1]) {
    box(mesh, x + s * 0.76, y - 0.32, z, 0.18, 0.31, length, "#725f59");
    for (const offset of [-0.35, 0.35]) {
      prism(
        mesh,
        x + s * 0.92,
        seaLevel - 0.14,
        z + length * offset,
        0.14,
        y - seaLevel + 0.63,
        0.115,
        "#887569",
        8,
      );
      prism(
        mesh,
        x + s * 0.92,
        y + 0.42,
        z + length * offset,
        0.147,
        0.11,
        0.147,
        "#dbbd8b",
        8,
      );
    }
  }
  const boards = Math.ceil(length / 0.48);
  for (let i = 0; i < boards; i++)
    box(
      mesh,
      x,
      y - 0.08,
      z + length * ((i + 0.5) / boards - 0.5),
      1.82,
      0.095,
      length / boards - 0.035,
      i % 2 ? "#b59978" : "#bda681",
    );
}

function ocean(mesh: Mesh, stage: Stage) {
  const water =
    stage.biome === "nacre"
      ? "#678f99"
      : stage.biome === "chime"
        ? "#6f9fac"
        : "#5f9d9d";
  const ripple =
    stage.biome === "nacre"
      ? "#a2bdc1"
      : stage.biome === "chime"
        ? "#a8c7c6"
        : "#a0c8bd";
  oceanSurface(mesh, water, ripple);
}

export function oceanSurface(mesh: Mesh, water: string, ripple: string) {
  for (let x = -96; x < 96; x += 24)
    for (let z = -60; z < 132; z += 24) {
      polygon(
        mesh,
        [
          [x, seaLevel, z],
          [x + 24, seaLevel, z],
          [x + 24, seaLevel, z + 24],
          [x, seaLevel, z + 24],
        ],
        water,
      );
      const shift = 2.7 * Math.sin(x * 0.23 + z * 0.47);
      for (let i = 0; i < 2; i++) {
        const px = x + 7 + shift + i * 8,
          pz = z + 7 + i * 7;
        polygon(
          mesh,
          [
            [px - 1.35, seaLevel + 0.02, pz],
            [px + 0.28, seaLevel + 0.02, pz + 0.18],
            [px + 1.9, seaLevel + 0.02, pz + 0.02],
            [px + 0.24, seaLevel + 0.02, pz + 0.32],
          ],
          ripple,
        );
      }
    }
}

function seaStack(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  r: number,
  stone: string,
  cap: string,
) {
  loft(
    mesh,
    ring(x, seaLevel - 0.12, z, r * 1.12, r, 7),
    ring(x, y, z, r * 0.88, r * 0.77, 7),
    stone,
    cap,
  );
}

export function shoreLandmark(mesh: Mesh, stage: Stage) {
  ocean(mesh, stage);
  const b = stage.beacon;
  if (stage.biome === "tide") {
    const x = b.x + 4.8,
      z = b.z + 5;
    jetty(mesh, x, b.y + 0.1, z, 7.8);
    for (const s of [-1, 1])
      box(mesh, x + s * 0.85, b.y + 0.17, z + 2.7, 0.14, 3.9, 0.17, "#8a7460");
    box(mesh, x, b.y + 3.93, z + 2.7, 2.15, 0.23, 0.26, "#a58d73");
    // The moon atlas rests on a timber gable over the mouth of the tide channel.
    const face: Face = (u, v) => [x + u, b.y + 3.21 + v, z + 2.55];
    disk(mesh, face, 0.7, "#486875", 16);
    disk(
      mesh,
      (u, v) => [x + u - 0.09, b.y + 3.2 + v, z + 2.52],
      0.48,
      "#f3dc9b",
      16,
    );
    disk(
      mesh,
      (u, v) => [x + u + 0.066, b.y + 3.31 + v, z + 2.51],
      0.455,
      "#486875",
      16,
    );
  } else if (stage.biome === "nacre") {
    const z = b.z + 8,
      x = b.x + 3.5;
    for (let i = 0; i < 9; i++) {
      const a = (i * Math.PI) / 8;
      const px = x + 4.4 * Math.cos(a),
        py = b.y + 4.3 * Math.sin(a),
        pz = z + 0.55 * Math.sin(a);
      if (i === 0 || i === 8)
        seaStack(mesh, px, py, pz, 1.2, "#737a91", "#a59bac");
      loft(
        mesh,
        ring(px, py - 0.34, pz, 0.91, 1.04, 6),
        ring(px, py + 0.64, pz, 0.99, 1.12, 6),
        "#948ca4",
        i % 2 ? "#c1a7b7" : "#b0a5be",
      );
    }
    seaStack(mesh, x, b.y + 0.15, z + 1.45, 2.1, "#919198", "#beafa6");
    shell(mesh, x, b.y + 0.2, z + 0.62, 2.7, "#c0a0b3", "#e3c3bf");
  } else {
    const bank = stage.platforms[2];
    const x = bank.x + bank.w / 2,
      z = bank.z + 1.45,
      end = x + 4.2;
    polygon(
      mesh,
      [
        [x - 0.16, bank.y + 0.015, z - 1.6],
        [end, seaLevel + 0.055, z - 2.1],
        [end + 0.41, seaLevel + 0.055, z + 2.2],
        [x - 0.16, bank.y + 0.015, z + 1.75],
      ],
      "#d5ba94",
    );
    for (const s of [-1, 1])
      polygon(
        mesh,
        [
          [x - 0.14, bank.y, z + s * 1.67],
          [end, seaLevel + 0.045, z + s * 2.05],
          [x - 0.1, seaLevel, z + s * 1.67],
        ],
        "#b49c87",
      );
    const headX = b.x + 5.9,
      zArch = b.z + 8.5;
    for (const s of [-1, 1]) {
      seaStack(
        mesh,
        headX + s * 2.2,
        b.y + 0.53,
        zArch,
        1.58,
        "#798394",
        "#a6a39c",
      );
      prism(
        mesh,
        headX + s * 2.2,
        b.y + 0.51,
        zArch,
        0.37,
        3.34,
        0.31,
        "#9a8a79",
        7,
      );
    }
    box(mesh, headX, b.y + 3.76, zArch, 4.9, 0.35, 0.43, "#ab977e");
    for (let i = 0; i < 4; i++) {
      const cx = headX + i * 0.84 - 1.26;
      beam(
        mesh,
        [cx, b.y + 3.77, zArch],
        [cx, b.y + 3.13, zArch],
        0.049,
        "#817771",
      );
    }
  }
}

function hatchling(
  mesh: Mesh,
  at: Point,
  heading: number,
  time: number,
  swimming: boolean,
) {
  const start = mesh.length,
    stroke = (swimming ? 0.18 : 0.061) * Math.sin(time * 3.5);
  // Flattened front flippers and an ochre-edged shell stay readable at water level.
  oval(mesh, 0, 0.2, -0.015, 0.32, 0.19, 0.4, "#769877");
  oval(mesh, 0, 0.15, -0.012, 0.34, 0.068, 0.41, "#b2ae7e");
  patch(mesh, 0, 0.376, -0.035, 0.16, 0.19, "#a8bd8a", 6);
  for (const s of [-1, 1]) {
    const tip: Point = [s * 0.54, 0.1 + stroke * s, 0.15];
    loft(
      mesh,
      ring(...tip, 0.055, 0.08, 5),
      ring(s * 0.25, 0.18, 0.09, 0.11, 0.15, 5),
      "#8daf8c",
    );
    oval(mesh, s * 0.26, 0.11, -0.26, 0.115, 0.068, 0.16, "#829f85");
  }
  oval(mesh, 0, 0.24, 0.39, 0.158, 0.151, 0.19, "#9ab78b");
  for (const s of [-1, 1])
    oval(mesh, s * 0.12, 0.28, 0.484, 0.035, 0.043, 0.032, ink);
  const sine = Math.sin(heading),
    cosine = Math.cos(heading);
  for (let i = start; i < mesh.length; i += 6) {
    const dx = mesh[i] * 1.34,
      dz = mesh[i + 2] * 1.34;
    mesh[i] = at[0] + cosine * dx + sine * dz;
    mesh[i + 1] = at[1] + mesh[i + 1] * 1.34;
    mesh[i + 2] = at[2] + cosine * dz - sine * dx;
  }
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

function nursery(mesh: Mesh, world: SkyWorld, time: number, elapsed: number) {
  const stage = world.stage,
    bank = stage.platforms[2],
    b = stage.beacon;
  const edge = bank.x + bank.w / 2;
  const last = world.storyDone.every(Boolean);
  for (let i = 0; i < 3; i++) {
    const startX = bank.x - 1.18 + i * 1.02,
      z = bank.z + 1.62 + (i % 2) * 0.82;
    const move = last ? Math.max(0, elapsed - i * 0.55) : 0;
    const cross = clamp(move / 6);
    const swim = clamp((move - 6) / 10);
    // Follow the outside of the islands, then turn into the clear inlet west of the beacon.
    const turn = clamp((move - 16) / 6);
    const crest = edge + 4.27;
    const east = Math.max(crest, b.x + 8.6);
    const west = b.x - 7.7 + i * 1.17;
    const x =
      startX +
      (crest - startX) * cross +
      (east - crest) * swim +
      (west - east) * turn;
    const depth = clamp((x - edge) / (crest - edge));
    const y = swim > 0 ? seaLevel : bank.y + (seaLevel - bank.y) * depth;
    const zz = z + (b.z + 14.6 + i * 0.96 - z) * swim;
    const wake = last && (cross > 0.98 || swim > 0);
    hatchling(
      mesh,
      [
        x + (wake ? 0.12 * Math.sin(time + i) : 0),
        y + (wake ? 0.035 * Math.sin(time * 2 + i) : 0.024),
        zz,
      ],
      wake
        ? 0.13 - 1.55 * turn + Math.sin(time * 0.49 + i) * 0.1
        : Math.PI * 0.5,
      time + i,
      wake,
    );
    if (wake) {
      const aftX = x + 0.56 * turn,
        aftZ = zz - 0.56 * (1 - turn);
      patch(mesh, aftX, seaLevel + 0.025, aftZ, 0.45, 0.105, "#c1ded0", 7);
    }
    // Broken egg halves mark the nest even after the hatchlings have left.
    for (const side of [-1, 1]) {
      const ex = startX - 0.33 + side * 0.14,
        ez = z - 0.08;
      loft(
        mesh,
        ring(ex, bank.y + 0.04, ez, 0.11, 0.12, 7),
        ring(ex + side * 0.025, bank.y + 0.185, ez, 0.15, 0.16, 7),
        "#d4c7a3",
        "#f5e4b9",
      );
    }
  }
}

export function shoreSignals(
  mesh: Mesh,
  world: SkyWorld,
  time: number,
  rescueElapsed = 30,
) {
  const { stage } = world,
    story = stage.story;
  if (!story) return;
  const b = stage.beacon;
  const next = world.storyDone.indexOf(false);
  story.marks.forEach((m, i) => {
    const f = world.storyDone[i]
      ? 1
      : i === next
        ? world.routeCount / m.route!.count
        : 0;
    if (stage.biome === "tide") {
      // Each solved buoy adds a light on the approach to the jetty.
      const x = b.x + 1.4 + i * 2.75,
        z = b.z + 6.9 + (i % 2) * 3;
      const y = seaLevel + 1 + f * 0.92 + 0.065 * Math.sin(time * 1.5 + i);
      prism(mesh, x, y, z, 0.55, 0.55, 0.84, "#ba7464", 8);
      prism(mesh, x, y + 0.54, z, 0.84, 0.3, 0.74, ivory, 8);
      prism(mesh, x, y + 0.83, z, 0.74, 0.51, 0.39, "#cc8c70", 8);
      prism(mesh, x, y + 1.32, z, 0.13, 0.76, 0.13, "#52707b", 8);
      oval(mesh, x, y + 2.15, z, 0.22, 0.245, 0.22, f ? "#ffe9a0" : "#839a9b");
      if (f > 0)
        patch(
          mesh,
          x,
          seaLevel + 0.032,
          z + 1.1,
          0.23 + f * 0.42,
          1.2 + f * 0.8,
          "#ccca9e",
          8,
        );
    } else if (stage.biome === "nacre") {
      // Turn shell mirrors in the cavern toward the atlas; their reflected rays meet at its pearl.
      const x = b.x - 0.55 + i * 2.5,
        y = b.y + 2.45 + Math.sin((i * Math.PI) / 3) * 1.37,
        z = b.z + 7.5;
      const face: Face = (u, v) => [
        x + u * (0.33 + 0.67 * f),
        y + v,
        z + u * (1 - f) * 0.7,
      ];
      disk(mesh, face, 0.48, "#c6a6a0", 12);
      disk(
        mesh,
        (u, v) => {
          const p = face(u, v);
          p[2] -= 0.034;
          return p;
        },
        0.39,
        f ? "#b5e4e2" : "#8095a4",
        12,
      );
      if (f > 0) {
        const dest: Point = [b.x + 3.5, b.y + 1.35, b.z + 8.5];
        const end: Point = [
          x + (dest[0] - x) * f,
          y + (dest[1] - y) * f,
          z + (dest[2] - z) * f,
        ];
        beam(mesh, [x, y, z], end, 0.059, "#d9eadb");
      }
    } else {
      const cx = b.x + 5.9 + i * 0.84 - 1.26,
        z = b.z + 8.5,
        y = b.y + 3.14;
      const arc = (0.028 + f * 0.25) * Math.sin(time * 1.78 + i * 0.5);
      const length = 1.1 + 0.19 * i;
      const bottom: Point = [cx + arc, y - length, z];
      beam(mesh, [cx, y, z], bottom, 0.22, i % 2 ? "#cfad83" : "#d9bc92");
      oval(mesh, ...bottom, 0.175, 0.085, 0.175, f ? "#ecdc9d" : "#af927b");
    }
  });
  if (stage.biome === "nacre") {
    const fraction =
      (world.storyDone.filter(Boolean).length +
        (next === -1 ? 0 : world.routeCount / story.marks[next].route!.count)) /
      story.marks.length;
    oval(
      mesh,
      b.x + 3.5,
      b.y + 1.35,
      b.z + 8.48,
      0.35 + fraction * 0.17,
      0.35 + fraction * 0.17,
      0.35 + fraction * 0.17,
      fraction === 1 ? "#fff0c4" : "#c5b6c5",
    );
  }
  if (stage.biome === "chime") nursery(mesh, world, time, rescueElapsed);
}
