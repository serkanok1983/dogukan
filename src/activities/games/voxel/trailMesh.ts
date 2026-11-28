import {
  beam,
  box,
  polygon,
  prism,
  type Mesh,
  type Point,
} from "../sky/geometry";
import type { Atmosphere } from "../sky/sceneLayer";
import { portal, SIZE, type Valley } from "./valley";
import { adjacentBrick, BLOCK, TILE, tileCenter, type TrailHit } from "./trail";

const themes = [
  {
    sky: "#72b6c9",
    horizon: "#ffe8bd",
    grass: ["#93b75d", "#9abd62", "#a3bd62", "#8bb45c"],
    leaf: "#397956",
    tip: "#77a650",
    cliff: "#788b85",
  },
  {
    sky: "#8b9ec2",
    horizon: "#ffe0b0",
    grass: ["#c6ad6d", "#c4a566", "#c8b073", "#bfa463"],
    leaf: "#61764f",
    tip: "#b09a49",
    cliff: "#a28779",
  },
  {
    sky: "#69a9ba",
    horizon: "#e1efc8",
    grass: ["#8bad86", "#92ad83", "#83a982", "#8eae88"],
    leaf: "#3c7168",
    tip: "#6d9f80",
    cliff: "#84979d",
  },
];
export const trailTheme = (level: number): Atmosphere =>
  themes[(level - 1) % themes.length];
function seed(n: number) {
  const a = Math.sin(n * 127.1 + 0.91) * 43758.5453;
  return a - Math.floor(a);
}
function top(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  color: string,
) {
  polygon(
    m,
    [
      [x, y, z],
      [x + w, y, z],
      [x + w, y, z + d],
      [x, y, z + d],
    ],
    color,
  );
}
function pine(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  s: number,
  leaf: string,
  tip: string,
) {
  box(m, x, y, z, 0.52 * s, 2.15 * s, 0.5 * s, "#76503a", 0, "#aa8455");
  box(m, x, y + 0.12 * s, z, 0.55 * s, 0.19 * s, 0.54 * s, "#5b4639");
  box(
    m,
    x + 0.16 * s,
    y + 1.36 * s,
    z - 0.09 * s,
    1.52 * s,
    0.86 * s,
    1.5 * s,
    leaf,
    0,
    tip,
  );
  box(
    m,
    x - 0.22 * s,
    y + 1.89 * s,
    z + 0.03 * s,
    1.43 * s,
    0.92 * s,
    1.4 * s,
    leaf,
    0,
    tip,
  );
  box(
    m,
    x - 0.02 * s,
    y + 2.57 * s,
    z,
    0.92 * s,
    0.74 * s,
    0.97 * s,
    leaf,
    0,
    tip,
  );
  box(
    m,
    x + 0.24 * s,
    y + 1.67 * s,
    z - 0.67 * s,
    0.63 * s,
    0.47 * s,
    0.42 * s,
    tip,
  );
}
function crystal(m: Mesh, x: number, y: number, z: number, scale: number) {
  for (const [ox, oz, h, r] of [
    [0, 0, 1.08, 0.26],
    [-0.34, 0.04, 0.69, 0.17],
    [0.31, 0.17, 0.49, 0.15],
  ]) {
    const cx = x + scale * ox,
      cz = z + scale * oz;
    prism(
      m,
      cx,
      y,
      cz,
      r * scale,
      h * scale,
      r * 0.75 * scale,
      "#22adad",
      5,
      0.38,
    );
    prism(
      m,
      cx,
      y + h * scale,
      cz,
      r * 0.75 * scale,
      0.24 * scale,
      0,
      "#9cfff0",
      5,
      0.38,
    );
    const near: Point = [cx, y + h * 0.66 * scale, cz - r * 0.83 * scale];
    polygon(
      m,
      [
        near,
        [cx + 0.06 * scale, near[1] + 0.14 * scale, near[2]],
        [cx, near[1] + 0.3 * scale, near[2]],
      ],
      "#c4fff0",
    );
  }
}
function tower(m: Mesh, x: number, y: number, z: number, lit: boolean) {
  box(m, x, y, z, 1.6, 0.25, 1.55, "#767e76", 0, "#e6c591");
  box(m, x, y + 0.25, z, 1.03, 2.72, 1.04, "#e8ce99", 0, "#f6e4b1");
  box(m, x, y + 1.22, z, 1.045, 0.55, 1.055, "#d06b4d");
  box(m, x, y + 1.79, z + 0.53, 0.25, 0.43, 0.055, "#47646c");
  box(m, x, y + 2.94, z, 1.4, 0.18, 1.4, "#566a64", 0, "#bdb593");
  box(m, x, y + 3.12, z, 0.73, 0.72, 0.73, lit ? "#ffe397" : "#79b9ac");
  for (const a of [-0.44, 0.44])
    for (const b of [-0.44, 0.44])
      box(m, x + a, y + 3.1, z + b, 0.1, 0.85, 0.1, "#4c665e");
  box(m, x, y + 3.95, z, 1.25, 0.16, 1.25, "#b2563f");
  prism(m, x, y + 4.11, z, 0.73, 0.62, 0.07, "#c16a45", 4, Math.PI / 4);
}
function built(m: Mesh, cap: string, x: number, y: number, z: number) {
  if (cap === "stairs") {
    for (let i = 0; i < 4; i++)
      box(
        m,
        x,
        y,
        z - 0.86 + i * 0.5,
        1.83,
        0.2 * (i + 1),
        0.5,
        "#8b9c93",
        0,
        "#c2c4a7",
      );
  } else if (cap === "bridge") {
    for (let i = 0; i < 8; i++)
      box(
        m,
        x - TILE / 2 + ((i + 0.5) * TILE) / 8,
        y - 0.19,
        z,
        TILE / 8 - 0.025,
        0.19,
        TILE,
        "#a27347",
        0,
        i % 2 ? "#bd955b" : "#d1a76c",
      );
    for (const k of [-1, 1])
      for (const j of [-1, 1])
        box(
          m,
          x + k * 1.39,
          y - 0.97,
          z + j * 1.37,
          0.18,
          1.27,
          0.18,
          "#795d44",
          0,
          "#d4b87f",
        );
  } else if (cap === "workshop") {
    box(m, x, y, z, 1.44, 0.83, 1.17, "#a97849", 0, "#eed298");
    box(m, x, y + 0.83, z, 1.85, 0.17, 1.55, "#477b74");
    box(m, x, y + 1, z, 1.85, 0.2, 1.1, "#629587");
    box(m, x, y + 1.2, z, 1.84, 0.17, 0.63, "#79a791");
    box(m, x + 0.48, y + 1.12, z - 0.2, 0.2, 0.58, 0.22, "#666e60");
    box(m, x, y + 0.28, z + 0.6, 0.85, 0.39, 0.05, "#48574c");
    box(m, x, y + 0.61, z + 0.68, 1.22, 0.1, 0.37, "#e0ac66");
  } else if (cap === "crane") {
    box(m, x, y, z, 1.2, 0.26, 1.14, "#71877c");
    box(m, x - 0.16, y + 0.26, z, 0.33, 2.08, 0.37, "#d39146");
    box(m, x + 0.19, y + 2.33, z, 1.75, 0.25, 0.29, "#e5aa50");
    beam(m, [x - 0.46, y + 2.5, z], [x - 0.19, y + 2.91, z], 0.08, "#79634a");
    beam(m, [x - 0.19, y + 2.91, z], [x + 0.96, y + 2.5, z], 0.08, "#79634a");
    beam(m, [x + 0.91, y + 2.4, z], [x + 0.91, y + 1.27, z], 0.045, "#635c4f");
    box(m, x + 0.89, y + 1.2, z, 0.19, 0.15, 0.16, "#b8bbb0");
  }
}
function stratum(
  m: Mesh,
  x: number,
  z: number,
  y: number,
  side: number,
  along: number,
  height: number,
  width: number,
  thick: number,
  ink: string,
) {
  const turns = [
    [1, 0, 0, -1],
    [0, 1, 1, 0],
    [-1, 0, 0, 1],
    [0, -1, -1, 0],
  ];
  const [ax, az, nx, nz] = turns[side];
  const mark = (u: number, v: number): Point => [
    x + ax * (u - TILE / 2) + nx * (TILE / 2 + 0.012),
    y + v,
    z + az * (u - TILE / 2) + nz * (TILE / 2 + 0.012),
  ];
  polygon(
    m,
    [
      mark(along, height),
      mark(along + width, height),
      mark(along + width, height + thick),
      mark(along, height + thick),
    ],
    ink,
  );
}

function jetty(m: Mesh) {
  const { x, z } = tileCenter(13);
  for (let i = 0; i < 17; i++)
    box(
      m,
      x - 0.37 + i * 0.49,
      0.57,
      z,
      0.46,
      0.23,
      1.7,
      "#976c44",
      0,
      i % 3 ? "#c6a274" : "#dbb785",
    );
  for (let i = 0; i < 4; i++)
    for (const side of [-1, 1]) {
      const px = x + i * 2.25,
        pz = z + side * 0.83;
      box(m, px, -0.5, pz, 0.2, 1.65, 0.22, "#786245", 0, "#e0c08c");
      if (side === 1 && i < 3)
        beam(m, [px, 1.06, pz], [px + 2.26, 0.97, pz], 0.05, "#b8a383");
    }
  const sx = x + 6.5,
    sz = z + 2.18;
  box(m, sx, 0.05, sz, 3.4, 0.45, 1.35, "#8a654a", 0, "#c69560");
  for (const side of [-1, 1])
    box(
      m,
      sx,
      0.48,
      sz + side * 0.63,
      3.5,
      0.23,
      0.11,
      "#435f5b",
      0,
      "#c9b38b",
    );
  box(m, sx, 0.22, sz, 0.1, 3.75, 0.1, "#7c624b");
  polygon(
    m,
    [
      [sx - 0.08, 3.91, sz],
      [sx - 0.08, 1.12, sz],
      [sx - 1.51, 1.28, sz + 0.14],
    ],
    "#f1d6a4",
  );
  polygon(
    m,
    [
      [sx + 0.08, 3.55, sz],
      [sx + 1.28, 1.45, sz + 0.04],
      [sx + 0.08, 1.23, sz],
    ],
    "#b66d54",
  );
  box(m, sx + 0.57, 0.49, sz, 0.33, 0.24, 1.22, "#b79264");
}
export function valleyLandscape(
  world: Pick<Valley, "cells" | "level" | "won" | "crystals">,
) {
  const m: Mesh = [],
    t = themes[(world.level - 1) % themes.length];
  // A sheltered fjord, with low sea cliffs and forested terraces beyond the building ground.
  top(m, -65, -0.12, -65, 153, 153, "#499b9f");
  for (let i = 0; i < 65; i++) {
    const x = seed(i + 17) * 104 - 40,
      z = seed(i + 207) * 104 - 40;
    top(
      m,
      x,
      -0.115,
      z,
      0.7 + seed(i) * 2,
      0.07,
      i % 3 ? "#78bcb8" : "#9ed2bd",
    );
  }
  for (let i = 0; i < 15; i++) {
    const angle = (i * Math.PI * 2) / 15 + 0.09,
      distance = 38 + seed(i + 4) * 13;
    const x = (SIZE * TILE) / 2 + Math.cos(angle) * distance,
      z = (SIZE * TILE) / 2 + Math.sin(angle) * distance;
    const h = 4 + seed(i + 304) * 9,
      size = 5 + seed(i + 500) * 6;
    box(m, x, -0.9, z, size * 1.85, h * 0.5, size * 1.3, t.cliff, 0, "#8ca08b");
    box(
      m,
      x - 1,
      h * 0.5 - 0.9,
      z,
      size * 1.45,
      h * 0.34,
      size * 1.13,
      t.cliff,
      0,
      "#9baa8b",
    );
    box(
      m,
      x + 0.6,
      h * 0.84 - 0.9,
      z,
      size * 0.86,
      h * 0.16,
      size * 0.75,
      t.cliff,
      0,
      t.grass[0],
    );
    for (let j = 1; j < 5; j++) {
      const sy = h * j * 0.12 - 0.9;
      box(
        m,
        x + (seed(i + j + 7) - 0.5) * size * 0.45,
        sy,
        z,
        size * (1.1 + seed(i + 3 * j) * 0.34),
        0.13 + seed(i + 8 * j) * 0.14,
        size * 1.31,
        j % 2 ? "#9ea694" : "#adb29c",
      );
    }
    if (i % 4 === 1) {
      const wx = x - size * 0.39,
        wz = z - size * 0.66;
      box(m, wx, -0.11, wz, 0.83, h * 0.47, 0.15, "#9cd7d1");
      box(m, wx + 0.16, -0.105, wz - 0.085, 0.12, h * 0.45, 0.038, "#d6e9d6");
      top(m, wx - 0.69, -0.084, wz - 0.45, 1.63, 0.53, "#b3d6c9");
    }
    for (let k = 0; k < 3; k++)
      pine(
        m,
        x + (k - 1) * size * 0.28,
        h - 0.9,
        z + seed(i + k) * 0.8,
        0.66 + seed(i * k) * 0.4,
        t.leaf,
        t.tip,
      );
  }
  for (let i = 0; i < 13; i++) {
    const angle = i * 0.51,
      distance = 43 + seed(i + 180) * 20;
    box(
      m,
      11 + Math.sin(angle) * distance,
      14 + seed(i + 194) * 5,
      11 + Math.cos(angle) * distance,
      4 + seed(i + 31) * 5,
      0.7,
      2.4,
      "#f8ead0",
      0,
      "#fff5dc",
    );
  }
  jetty(m);
  world.cells.forEach((c, id) => {
    const { x, z } = tileCenter(id),
      y = c.h * BLOCK,
      x0 = x - TILE / 2,
      z0 = z - TILE / 2;
    if (!c.h) {
      top(m, x0, -0.06, z0, TILE, TILE, id % 3 ? "#55a6a6" : "#5baba9");
      top(
        m,
        x0 + 0.25,
        -0.05,
        z0 + seed(id + 440) * 2.9,
        0.72,
        0.055,
        "#a2d4c6",
      );
      return;
    }
    if (c.cap === "bridge") {
      built(m, c.cap, x, y, z);
      return;
    }
    const stone = c.cap === "rock" || c.cap === "quarry" || c.cap === "ore";
    const sand = c.cap === "sand";
    const turf = stone
      ? ["#8c9a92", "#9aa39a", "#929d96", "#a1a59b"]
      : sand
        ? ["#dabe83", "#e6cd95", "#d3b981", "#e0c78e"]
        : t.grass;
    box(
      m,
      x,
      -0.45,
      z,
      TILE,
      y + 0.45,
      TILE,
      stone ? "#82928d" : sand ? "#c0a378" : "#966c4c",
      0,
      turf[0],
    );
    // Dark stratification, a mossy lip and a deterministic four-by-four block pattern survive grazing views.
    box(
      m,
      x,
      y - 0.16,
      z,
      TILE + 0.008,
      0.145,
      TILE + 0.008,
      stone ? "#87928a" : sand ? "#d9bc84" : "#779650",
    );
    for (let ix = 0; ix < 4; ix++)
      for (let iz = 0; iz < 4; iz++) {
        const r = id * 16 + ix * 4 + iz;
        top(
          m,
          x0 + ix * BLOCK,
          y + 0.006,
          z0 + iz * BLOCK,
          BLOCK,
          BLOCK,
          turf[Math.floor(seed(r + 13) * 4)],
        );
        if (r % 3 === 0)
          top(
            m,
            x0 + ix * BLOCK + 0.15,
            y + 0.009,
            z0 + iz * BLOCK + 0.28,
            0.25,
            0.085,
            stone ? "#768782" : sand ? "#c7ac77" : "#83a454",
          );
      }
    for (let side = 0; side < 4; side++) {
      const n = [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ][side],
        col = (id % SIZE) + n[0],
        row = Math.floor(id / SIZE) + n[1];
      const below =
        col < 0 || col >= SIZE || row < 0 || row >= SIZE
          ? 0
          : world.cells[col + row * SIZE].h;
      const exposed = (c.h - below) * BLOCK;
      if (exposed <= 0) continue;
      for (let k = 0; k < c.h - below; k++) {
        const band = y - (k + 1) * BLOCK;
        stratum(
          m,
          x,
          z,
          band,
          side,
          0,
          0.02,
          TILE,
          0.045,
          stone ? "#788a86" : "#816c51",
        );
        for (let v = 0; v < 5; v++) {
          const r = id * 81 + k * 16 + side * 5 + v;
          const rockInk = stone
            ? v % 2
              ? "#a8afa1"
              : "#899792"
            : v % 2
              ? "#ad926b"
              : "#8f7959";
          stratum(
            m,
            x,
            z,
            band,
            side,
            seed(r + 0.3) * 2.55,
            0.13 + seed(r + 1.3) * 0.42,
            0.16 + seed(r + 2.3) * 0.38,
            0.07 + seed(r + 5.3) * 0.05,
            rockInk,
          );
        }
      }
    }
    if (c.cap === "tree") pine(m, x, y, z, 1, t.leaf, t.tip);
    if (c.cap === "ore") {
      crystal(m, x, y, z, 1);
      for (let k = 0; k < 6; k++) {
        const a = k * 1.05;
        top(
          m,
          x + Math.cos(a) * 0.61 - 0.09,
          y + 0.014,
          z + Math.sin(a) * 0.49,
          0.18,
          0.16,
          k % 2 ? "#64c3ae" : "#93d3b9",
        );
      }
    }
    if (c.cap === "quarry") {
      // A timber headframe gives the quarry a silhouette above the cut stone.
      for (const side of [-0.85, 0.85])
        beam(
          m,
          [x + side, y, z - 0.42],
          [x + side * 0.67, y + 1.6, z - 0.36],
          0.16,
          "#956b47",
        );
      beam(
        m,
        [x - 0.9, y + 1.59, z - 0.36],
        [x + 0.94, y + 1.59, z - 0.36],
        0.2,
        "#c19b67",
      );
      beam(
        m,
        [x + 0.37, y + 1.49, z - 0.36],
        [x + 0.37, y + 0.58, z - 0.36],
        0.04,
        "#625d4e",
      );
      box(
        m,
        x + 0.37,
        y + 0.35,
        z - 0.36,
        0.48,
        0.28,
        0.4,
        "#69857b",
        0,
        "#cab989",
      );
    }
    if (c.cap === "quarry")
      for (let k = 0; k < 4; k++)
        box(
          m,
          x + (seed(k + 25) - 0.5) * 1.8,
          y,
          z + (seed(k + 92) - 0.5) * 1.6,
          0.49,
          0.23 + seed(k + 3) * 0.29,
          0.58,
          "#b3b4a1",
        );
    if (c.cap === "grass" && id !== portal && id % 3 === 0) {
      for (let k = 0; k < 3; k++) {
        const fx = x + (seed(id + k + 4) - 0.5) * 1.7,
          fz = z + (seed(id + k + 8) - 0.5) * 1.7;
        box(m, fx, y, fz, 0.045, 0.22, 0.045, "#617e44");
        box(
          m,
          fx,
          y + 0.19,
          fz,
          0.17,
          0.07,
          0.16,
          k % 2 ? "#ffe0a0" : "#df9273",
        );
      }
    }
    built(m, c.cap, x, y, z);
    if (id === portal) tower(m, x, y, z, world.won || world.crystals === 2);
  });
  return new Float32Array(m);
}

export function timberBricks(world: Pick<Valley, "bricks">) {
  const m: Mesh = [],
    bricks = world.bricks ?? [];
  const key = (x: number, y: number, z: number) =>
    x + 1 + (z + 1) * 32 + (y + 1) * 1024;
  const filled = new Set(bricks.map((b) => key(b.x, b.y, b.z)));
  for (const b of bricks) {
    const x = b.x * BLOCK,
      y = b.y * BLOCK,
      z = b.z * BLOCK;
    if (!filled.has(key(b.x, b.y + 1, b.z)))
      top(m, x, y + BLOCK, z, BLOCK, BLOCK, "#dcaf74");
    if (!filled.has(key(b.x, b.y - 1, b.z)))
      top(m, x, y, z, BLOCK, BLOCK, "#906e4c");
    for (const [dx, dz] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ]) {
      if (filled.has(key(b.x + dx, b.y, b.z + dz))) continue;
      const x0 = dx === 1 ? x + BLOCK : x,
        z0 = dz === 1 ? z + BLOCK : z;
      const x1 = x0 + (dz ? BLOCK : 0),
        z1 = z0 + (dx ? BLOCK : 0);
      polygon(
        m,
        [
          [x0, y, z0],
          [x1, y, z1],
          [x1, y + BLOCK, z1],
          [x0, y + BLOCK, z0],
        ],
        dx ? "#a78054" : "#b98e5a",
      );
      for (const line of [0.28, 0.65]) {
        const yy = y + BLOCK * line,
          xs = x0 + dx * 0.002,
          zs = z0 + dz * 0.002,
          xe = x1 + dx * 0.002,
          ze = z1 + dz * 0.002;
        polygon(
          m,
          [
            [xs, yy, zs],
            [xe, yy, ze],
            [xe, yy + 0.019, ze],
            [xs, yy + 0.019, zs],
          ],
          "#916a48",
        );
      }
    }
  }
  return new Float32Array(m);
}

export function targetFrame(hit: TrailHit | null, place: boolean): number[] {
  const m: Mesh = [];
  if (!hit) return m;
  const b = hit.solid,
    brick = adjacentBrick(hit),
    color = place ? "#ffda83" : "#d4ffe0";
  let x = b.x + 0.015,
    y = b.y + b.h + 0.022,
    z = b.z + 0.015,
    w = b.w - 0.03,
    d = b.d - 0.03;
  if (place && !b.water) {
    x = brick.x * BLOCK + 0.01;
    y = brick.y * BLOCK + BLOCK + 0.015;
    z = brick.z * BLOCK + 0.01;
    w = d = BLOCK - 0.02;
    for (const dx of [0, w])
      for (const dz of [0, d])
        beam(m, [x + dx, y - BLOCK, z + dz], [x + dx, y, z + dz], 0.027, color);
  } else if (!b.object && !b.brick) {
    x = Math.floor(hit.point[0] / BLOCK) * BLOCK + 0.02;
    z = Math.floor(hit.point[2] / BLOCK) * BLOCK + 0.02;
    x = Math.min(b.x + b.w - BLOCK, Math.max(b.x, x));
    z = Math.min(b.z + b.d - BLOCK, Math.max(b.z, z));
    w = d = BLOCK - 0.03;
    if (!hit.face[1]) {
      const [px, py, pz] = hit.point,
        fy = Math.floor(py / BLOCK) * BLOCK;
      const sx = hit.face[0] ? px + hit.face[0] * 0.02 : x,
        sz = hit.face[2] ? pz + hit.face[2] * 0.02 : z;
      const ex = sx + (hit.face[2] ? w : 0),
        ez = sz + (hit.face[0] ? d : 0);
      return outline(
        m,
        [
          [sx, fy, sz],
          [ex, fy, ez],
          [ex, fy + BLOCK, ez],
          [sx, fy + BLOCK, sz],
        ],
        color,
      );
    }
  }
  return outline(
    m,
    [
      [x, y, z],
      [x + w, y, z],
      [x + w, y, z + d],
      [x, y, z + d],
    ],
    color,
  );
}
function outline(m: Mesh, ps: Point[], color: string) {
  ps.forEach((p, i) => beam(m, p, ps[(i + 1) % ps.length], 0.027, color));
  return m;
}
