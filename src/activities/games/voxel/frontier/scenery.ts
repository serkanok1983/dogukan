import {
  beam,
  box,
  loft,
  polygon,
  ring,
  rotated,
  type Mesh,
  type Point,
} from "../../sky/geometry";
import type { Atmosphere } from "../../sky/sceneLayer";
import {
  FIXTURES,
  gridCenter,
  groundAt,
  noise,
  partVolumes,
  RESOURCE_NODES,
  riverX,
  TILE_SIZE,
  WATER_Y,
  WORLD_LIMIT,
  type Part,
  type ResourceNode,
  type Timbers,
  type Volume,
} from "./terrain";
import { resourceVolume, type Hit, type Scene } from "./movement";

export const FOREST_THEME: Atmosphere = { sky: "#77b8cd", horizon: "#ffe5b9" };
const grass = ["#88ac69", "#8eaf6c", "#86aa65", "#8bac66", "#90b16b"];
const hill = ["#779b65", "#80a16a", "#86a76c", "#729865"];
const gravel = ["#a3a38a", "#afb294", "#99a88d", "#b6b496"];
const plank = ["#b98657", "#c49b67", "#ae7950", "#ba8e60"];
const drawBox = (m: Mesh, b: Timbers) =>
  box(m, b.x, b.y, b.z, b.w, b.h, b.d, b.color, 0, b.lid);
function tint(list: string[], n: number) {
  return list[Math.floor(noise(n) * list.length)];
}
function flat(
  m: Mesh,
  x: number,
  z: number,
  w: number,
  d: number,
  y: number,
  color: string,
) {
  polygon(
    m,
    [
      [x - w / 2, y, z - d / 2],
      [x + w / 2, y, z - d / 2],
      [x + w / 2, y, z + d / 2],
      [x - w / 2, y, z + d / 2],
    ],
    color,
  );
}
function groundPatch(
  m: Mesh,
  x: number,
  z: number,
  w: number,
  d: number,
  color: string,
) {
  const points: Point[] = [
    [x - w, 0, z - d * 0.3],
    [x - w * 0.38, 0, z - d],
    [x + w * 0.8, 0, z - d * 0.75],
    [x + w, 0, z + d * 0.2],
    [x + w * 0.33, 0, z + d],
    [x - w * 0.79, 0, z + d * 0.78],
  ];
  for (const p of points) p[1] = groundAt(p[0], p[2]) + 0.025;
  polygon(m, points, color);
}
function route(
  m: Mesh,
  path: readonly (readonly [number, number])[],
  width: number,
  color: string,
) {
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1],
      [bx, bz] = path[i];
    const len = Math.hypot(bx - ax, bz - az),
      count = Math.ceil(len / 0.8);
    for (let k = 0; k < count; k++) {
      const t = k / count,
        x = ax + (bx - ax) * t,
        z = az + (bz - az) * t;
      groundPatch(
        m,
        x,
        z,
        width * (0.85 + noise(k + ax) * 0.29),
        width * (0.85 + noise(k + bz) * 0.29),
        color,
      );
    }
  }
}
function lantern(m: Mesh, x: number, y: number, z: number, size = 1) {
  const s = size;
  box(m, x, y, z, 0.28 * s, 0.1 * s, 0.28 * s, "#4e5348");
  box(
    m,
    x,
    y + 0.1 * s,
    z,
    0.21 * s,
    0.31 * s,
    0.21 * s,
    "#f3b856",
    0,
    "#fff1a2",
  );
  box(m, x, y + 0.41 * s, z, 0.31 * s, 0.1 * s, 0.31 * s, "#48544b");
  box(m, x, y + 0.5 * s, z, 0.075 * s, 0.17 * s, 0.075 * s, "#5d5746");
  for (const dx of [-0.105, 0.105])
    box(
      m,
      x + dx * s,
      y + 0.1 * s,
      z - 0.104 * s,
      0.028 * s,
      0.31 * s,
      0.035 * s,
      "#79704b",
    );
}
function banner(m: Mesh, x: number, z: number, color: string) {
  const y = groundAt(x, z);
  box(m, x, y, z, 0.17, 3, 0.17, "#76533e", 0, "#b39968");
  beam(m, [x - 0.05, y + 2.91, z], [x + 1.12, y + 2.91, z], 0.08, "#9d8259");
  polygon(
    m,
    [
      [x + 0.1, y + 2.88, z],
      [x + 1.02, y + 2.88, z],
      [x + 1.02, y + 2.05, z],
      [x + 0.58, y + 1.77, z],
      [x + 0.1, y + 2.04, z],
    ],
    color,
  );
  polygon(
    m,
    [
      [x + 0.56, y + 2.68, z - 0.015],
      [x + 0.79, y + 2.45, z - 0.015],
      [x + 0.56, y + 2.2, z - 0.015],
      [x + 0.34, y + 2.45, z - 0.015],
    ],
    "#f5d68c",
  );
}
function mountains(m: Mesh) {
  for (let i = 0; i < 31; i++) {
    const angle = (i * Math.PI * 2) / 31;
    const d = 79 + 13 * noise(i + 88),
      x = Math.sin(angle) * d,
      z = Math.cos(angle) * d;
    const h = 10 + noise(i + 44) * 17,
      width = 10 + noise(i + 51) * 12;
    const layers = 5,
      twist = noise(i + 77);
    let bottom = ring(x, -3, z, width * 1.7, width * 1.5, layers, twist);
    for (let j = 0; j < 4; j++) {
      const r = [1.1, 0.75, 0.4, 0.08][j],
        y = h * [0.32, 0.54, 0.78, 1][j];
      const top = ring(
        x + j * 0.28,
        y,
        z,
        width * r,
        width * r * 0.87,
        layers,
        twist,
      );
      const color = [
        "#748e84",
        "#849b8d",
        "#9da99a",
        h > 21 ? "#e4e2c9" : "#acb6a3",
      ][j];
      loft(m, bottom, top, color);
      bottom = top;
    }
  }
}
function ground(m: Mesh) {
  for (let x = -WORLD_LIMIT; x < WORLD_LIMIT; x += TILE_SIZE)
    for (let z = -WORLD_LIMIT; z < WORLD_LIMIT; z += TILE_SIZE) {
      const xx = x + TILE_SIZE,
        zz = z + TILE_SIZE;
      const a: Point = [x, groundAt(x, z), z],
        b: Point = [xx, groundAt(xx, z), z],
        c: Point = [xx, groundAt(xx, zz), zz],
        d: Point = [x, groundAt(x, zz), zz];
      const dist = Math.abs(x + 2 - riverX(z + 2)),
        seed = x * 27 + z;
      const palette =
        dist < 4
          ? gravel
          : Math.max(Math.abs(x), Math.abs(z)) > 34
            ? hill
            : grass;
      const color = tint(palette, seed);
      polygon(m, [a, b, c], color);
      polygon(m, [a, c, d], color);
    }
  for (let z = -WORLD_LIMIT; z < WORLD_LIMIT; z += 2) {
    const x = riverX(z),
      xx = riverX(z + 2);
    polygon(
      m,
      [
        [x - 5, WATER_Y, z],
        [x + 5, WATER_Y, z],
        [xx + 5, WATER_Y, z + 2],
        [xx - 5, WATER_Y, z + 2],
      ],
      "#439c9c",
    );
    const rx = x + (noise(z + 50) - 0.5) * 2.9;
    flat(
      m,
      rx,
      z + 0.26,
      0.46 + noise(z + 7) * 0.72,
      0.075,
      WATER_Y + 0.012,
      "#96ceba",
    );
    if (z % 6 === 0)
      flat(m, rx + 0.25, z + 0.48, 0.39, 0.05, WATER_Y + 0.012, "#b5dcbf");
  }
}
function trails(m: Mesh) {
  route(
    m,
    [
      [0, -3],
      [1, 1],
      [2.2, 3],
      [3.5, 5.7],
      [6, 8],
      [8, 8],
    ],
    0.8,
    "#b4a476",
  );
  route(
    m,
    [
      [-1, 0],
      [-4, 1],
      [-8, 3],
    ],
    0.83,
    "#bcaa78",
  );
  route(
    m,
    [
      [-1, 1],
      [-2.3, 4.5],
      [-4, 8],
      [-4, 12],
    ],
    0.67,
    "#a6a16d",
  );
  route(
    m,
    [
      [20, 8],
      [22, 10],
      [24, 12],
      [24, 24],
    ],
    0.86,
    "#ada386",
  );
  for (let i = 0; i < 190; i++) {
    const x = (noise(501 + i * 2) - 0.5) * 91,
      z = (noise(502 + i * 2) - 0.5) * 92;
    if (
      (x > -25 && x < -7 && z > -7 && z < 13) ||
      Math.abs(x - riverX(z)) < 6 ||
      (x > 18 && x < 30 && z > 11 && z < 29)
    )
      continue;
    groundPatch(
      m,
      x,
      z,
      0.53 + noise(i + 26) * 1.2,
      0.41 + noise(i + 43) * 0.9,
      tint(["#81a461", "#93ad67", "#98b475"], i),
    );
    const y = groundAt(x, z);
    for (let j = 0; j < 3; j++) {
      const dx = 0.12 * j,
        dz = noise(i + j) * 0.21,
        h = 0.14 + noise(i + j * 9) * 0.27;
      polygon(
        m,
        [
          [x + dx - 0.05, y, z + dz],
          [x + dx + 0.06, y, z + dz],
          [x + dx + 0.11, y + h, z + dz - 0.045],
        ],
        tint(["#658c51", "#739750", "#819b53"], i + j),
      );
      if (i % 7 === 0)
        flat(
          m,
          x + dx + 0.08,
          z + dz,
          0.12,
          0.13,
          y + h - 0.02,
          i % 3 === 0 ? "#f1ba61" : "#e9d9a1",
        );
    }
  }
}
function bridgeAndMine(m: Mesh) {
  for (const fixture of FIXTURES) drawBox(m, fixture);
  for (let j = 0; j < 29; j++)
    flat(m, 7.72 + j * 0.451, 8, 0.415, 3.54, 0.252, tint(plank, j + 22));
  for (const z of [6.2, 9.8]) {
    for (const x of [8.7, 12.2, 15.8, 19.3])
      box(m, x, 1.12, z, 0.28, 0.1, 0.28, "#6d6248");
  }
  for (const x of [8.7, 19.3]) lantern(m, x, 1.48, 6.2, 0.84);
  for (const z of [15.7, 20.1, 24.7]) {
    for (const side of [-1, 1]) {
      const x = 24.2 + side * 2.25;
      beam(
        m,
        [x, 2.38, z - 0.05],
        [x - side * 0.83, 3.18, z - 0.05],
        0.19,
        "#97673f",
      );
      box(m, x, 0.2, z, 0.49, 0.14, 0.55, "#515958");
    }
    lantern(m, 22.34, 2.41, z - 0.25, 1.17);
  }
  for (const x of [23.68, 24.75])
    box(m, x, 0.067, 20, 0.075, 0.08, 13.2, "#788084", 0, "#ccd1bb");
  for (let i = 0; i < 19; i++)
    box(m, 24.22, 0.035, 13.8 + i * 0.69, 1.56, 0.065, 0.16, "#8b674d");
  for (let i = 0; i < 28; i++) {
    const side = i % 2,
      x = side ? 27.1 + noise(i + 11) * 2.8 : 18.7 + noise(i + 2) * 2.8;
    const z = side ? 14.91 : 14.86,
      y = 0.3 + noise(i + 32) * 2.85;
    box(
      m,
      x,
      y,
      z,
      0.24 + noise(i + 12) * 0.52,
      0.1 + noise(i + 57) * 0.15,
      0.12,
      i % 3 === 0 ? "#b89062" : "#83918c",
    );
  }
  banner(m, 20.2, 12.9, "#b36947");
}
function buildingYard(m: Mesh) {
  flat(m, -16, 3, 16, 18, 0.018, "#b6ad7b");
  // Pegs and board lines let a new builder read the size of a two-metre tile.
  for (let x = -24; x <= -8; x += 2) {
    flat(m, x, 3, 0.026, 18, 0.027, "#cfc291");
    for (const z of [-6, 12])
      if (x % 4 === 0)
        box(m, x, 0, z, 0.16, 0.32, 0.16, "#9b784c", 0, "#ddbe82");
  }
  for (let z = -6; z <= 12; z += 2)
    flat(m, -16, z, 16, 0.026, 0.028, "#cfc291");
  banner(m, -8.35, -6.25, "#4c8d86");
  for (let i = 0; i < 3; i++) {
    const z = -7.2 + i * 0.29;
    beam(m, [-21.9, 0.2, z], [-19.6, 0.2, z], 0.26, "#916947");
  }
}
let cachedLandscape: Float32Array | undefined;
export function landscapeMesh() {
  if (cachedLandscape) return cachedLandscape;
  const m: Mesh = [];
  mountains(m);
  ground(m);
  trails(m);
  buildingYard(m);
  bridgeAndMine(m);
  cachedLandscape = new Float32Array(m);
  return cachedLandscape;
}
function pine(m: Mesh, n: ResourceNode) {
  const { x, z, size: s } = n,
    y = groundAt(x, z);
  const color =
    noise(x + z) > 0.45
      ? ["#365e53", "#47765a", "#609062", "#83a56b"]
      : ["#305f58", "#407666", "#599078", "#81ab82"];
  groundPatch(m, x, z, 1.36 * s, 1.2 * s, "#73945c");
  box(m, x, y, z, 0.72 * s, 3.25 * s, 0.72 * s, "#855e41", 0, "#c39462");
  for (const dx of [-0.23, 0.08])
    box(
      m,
      x + dx * s,
      y + 0.3 * s,
      z - 0.365 * s,
      0.065 * s,
      1.5 * s,
      0.022 * s,
      "#ad8258",
    );
  box(m, x, y + 0.13 * s, z, 0.83 * s, 0.15 * s, 0.82 * s, "#76583d");
  beam(
    m,
    [x, y + 1.63 * s, z],
    [x + 0.71 * s, y + 2.32 * s, z + 0.15 * s],
    0.19 * s,
    "#8f6747",
  );
  const yaw = 0.77 + noise(x - z) * 0.19;
  for (let j = 0; j < 4; j++) {
    const r = [1.62, 1.4, 1.03, 0.68][j] * s,
      base = y + [1.98, 2.75, 3.53, 4.17][j] * s;
    const lower = ring(x, base, z, r, r * 0.95, 4, yaw + j * 0.11);
    const shoulder = ring(
      x,
      base + 0.24 * s,
      z,
      r * 0.93,
      r * 0.89,
      4,
      yaw + j * 0.11,
    );
    const top = ring(
      x - 0.07 * s,
      base + (j === 3 ? 0.97 : 1.02) * s,
      z + 0.07 * s,
      r * 0.24,
      r * 0.23,
      4,
      yaw + j * 0.11,
    );
    polygon(m, lower, color[0], 0.78);
    loft(m, lower, shoulder, color[j]);
    loft(m, shoulder, top, color[j], color[Math.min(3, j + 1)]);
  }
}
function stone(m: Mesh, n: ResourceNode) {
  const { x, z, size: s } = n,
    y = groundAt(x, z),
    rock = n.kind;
  const shell =
    rock === "stone" ? "#85918b" : rock === "copper" ? "#726f60" : "#606f77";
  groundPatch(m, x, z, s, s * 0.85, "#839276");
  box(
    m,
    x,
    y,
    z,
    1.43 * s,
    0.9 * s,
    1.32 * s,
    shell,
    0,
    rock === "stone" ? "#b3b4a0" : "#929186",
  );
  box(
    m,
    x - 0.09 * s,
    y + 0.89 * s,
    z + 0.04 * s,
    1.12 * s,
    0.46 * s,
    1.09 * s,
    shell,
    0,
    rock === "stone" ? "#c0c1aa" : "#98a29a",
  );
  const accent =
    rock === "copper" ? "#e69a59" : rock === "iron" ? "#b8cacf" : "#a2aaa0";
  const shadow =
    rock === "copper" ? "#9e6243" : rock === "iron" ? "#798e9a" : "#78837d";
  for (let side = 0; side < 4; side++) {
    const rot = (side * Math.PI) / 2;
    for (let j = 0; j < 5; j++) {
      const u = (-0.42 + j * 0.18) * s;
      const v = (side % 2 === 0 ? 0.664 : 0.718) * s;
      const h = (0.24 + j * 0.085 + noise(j + x + side) * 0.15) * s;
      const p = rotated(x, y, z, u, h, v, rot);
      box(
        m,
        p[0],
        p[1],
        p[2],
        s * (j % 2 === 0 ? 0.25 : 0.16),
        s * (j % 2 === 0 ? 0.14 : 0.2),
        0.033 * s,
        j % 3 === 0 ? shadow : accent,
        rot,
      );
    }
  }
  for (let j = 0; j < 4; j++)
    flat(
      m,
      x + s * (-0.36 + j * 0.17),
      z + s * (-0.31 + j * 0.12),
      0.2 * s,
      0.13 * s,
      y + 1.355 * s,
      accent,
    );
}
function customPart(m: Mesh, p: Part) {
  for (const b of partVolumes(p)) drawBox(m, b);
  const { x, z } = gridCenter(p.gx, p.gz),
    y = groundAt(x, z),
    yaw = (p.rotation * Math.PI) / 2;
  function detail(
    u: number,
    v: number,
    h: number,
    w: number,
    height: number,
    d: number,
    color: string,
  ) {
    const a = rotated(x, y, z, u, h, v, yaw);
    box(m, a[0], a[1], a[2], w, height, d, color, yaw);
  }
  if (p.kind === "floor") {
    for (let i = 0; i < 5; i++)
      detail(
        0,
        -0.8 + i * 0.4,
        0.181,
        1.98,
        0.009,
        0.38,
        tint(plank, p.gx + 17 * p.gz + i),
      );
  } else if (p.kind === "roof") {
    for (let i = 0; i < 5; i++) {
      detail(
        0,
        -0.82 + i * 0.41,
        2.8,
        2.04,
        0.042,
        0.385,
        i % 2 === 0 ? "#bf7453" : "#b66a4f",
      );
      detail(
        i % 2 === 0 ? 0.33 : -0.23,
        -0.82 + i * 0.41,
        2.843,
        0.022,
        0.004,
        0.38,
        "#935740",
      );
    }
    // The shared box helper only creates sides and lid, so add the indoor ceiling.
    flat(m, x, z, 2.04, 2.04, y + 2.58, "#91745a");
    detail(0, 0, 2.48, 2, 0.1, 0.14, "#856447");
  } else if (p.kind === "door") {
    for (const h of [0.59, 1.62]) {
      if (p.open) detail(-0.54, 0.38, h, 0.11, 0.095, 1.02, "#645749");
      else detail(0, 0.92, h, 1.16, 0.095, 0.115, "#645749");
    }
    if (p.open) detail(-0.54, -0.04, 1.13, 0.18, 0.09, 0.09, "#d9b56a");
    else detail(0.43, 0.92, 1.13, 0.09, 0.09, 0.21, "#d9b56a");
  } else {
    for (const h of p.kind === "window"
      ? [0.52, 0.84, 2.3]
      : [0.51, 0.84, 1.17, 1.5, 1.83, 2.17]) {
      detail(0, 0.92, h, 1.64, 0.024, 0.155, "#8b6245");
    }
  }
}
export function objectMesh(scene: Scene) {
  const m: Mesh = [];
  for (const n of RESOURCE_NODES) {
    if (scene.depleted.has(n.id)) {
      const y = groundAt(n.x, n.z);
      if (n.kind === "tree") {
        box(
          m,
          n.x,
          y,
          n.z,
          0.72 * n.size,
          0.19,
          0.72 * n.size,
          "#806343",
          0,
          "#c69f69",
        );
        flat(m, n.x, n.z, 0.46 * n.size, 0.43 * n.size, y + 0.193, "#a78355");
        flat(m, n.x, n.z, 0.31 * n.size, 0.27 * n.size, y + 0.197, "#bd9a67");
      } else {
        for (const dx of [-0.28, 0.12, 0.36])
          box(m, n.x + dx, y, n.z + dx * 0.71, 0.21, 0.095, 0.19, "#849183");
      }
    } else if (n.kind === "tree") pine(m, n);
    else stone(m, n);
  }
  for (const p of scene.parts) customPart(m, p);
  return new Float32Array(m);
}
const empty = new Float32Array();
function outline(m: Mesh, b: Volume, color: string) {
  const w = b.w / 2 + 0.01,
    d = b.d / 2 + 0.01,
    h = b.h;
  // Small corner brackets leave the actual grain, ore and doorway visible.
  const arm = Math.min(0.24, b.w * 0.28, b.d * 0.28);
  for (const a of [-1, 1])
    for (const c of [-1, 1])
      for (const t of [0, 1]) {
        const corner: Point = [b.x + a * w, b.y + 0.015 + h * t, b.z + c * d];
        beam(
          m,
          corner,
          [corner[0] - a * arm, corner[1], corner[2]],
          0.031,
          color,
        );
        beam(
          m,
          corner,
          [corner[0], corner[1], corner[2] - c * arm],
          0.031,
          color,
        );
        beam(
          m,
          corner,
          [
            corner[0],
            corner[1] + (t ? -1 : 1) * Math.min(arm, h * 0.4),
            corner[2],
          ],
          0.031,
          color,
        );
      }
}
export function targetMesh(hit: Hit | null, preview?: Part | null) {
  if (!preview && (!hit || hit.kind === "ground")) return empty;
  const m: Mesh = [];
  if (preview) {
    for (const b of partVolumes(preview)) outline(m, b, "#b2f5c5");
  } else if (hit?.kind === "resource") {
    const b = resourceVolume(hit.node);
    outline(m, { ...b, h: Math.min(b.h, 1.64) }, "#ffe692");
  } else if (hit?.kind === "part") {
    for (const b of partVolumes(hit.part)) outline(m, b, "#ffe692");
  }
  return new Float32Array(m);
}
