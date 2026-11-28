import {
  beam,
  box,
  polygon,
  prism,
  type Mesh,
  type Point,
} from "../sky/geometry";
import { createSceneLayer } from "../sky/sceneLayer";
import { type Cistern, type Floor } from "./cistern";

const TILE = 3,
  HEIGHT = 3.65;
const brass = "#c99853",
  metal = "#334547";
const empty = new Float32Array();
const pattern = (x: number, z: number, n: number) =>
  Math.abs((x * 73 + z * 109 + n * 43) % 19);
type Tile = { x: number; z: number; mesh: Float32Array };

function stoneWall(
  m: Mesh,
  floor: Floor,
  x: number,
  z: number,
  dx: number,
  dz: number,
) {
  const at = (u: number, y: number, offset = 0): Point => [
    x + dx * (1.5 - offset) + dz * u,
    y,
    z + dz * (1.5 - offset) - dx * u,
  ];
  polygon(
    m,
    [at(-1.5, 0), at(1.5, 0), at(1.5, HEIGHT), at(-1.5, HEIGHT)],
    "#424846",
  );
  for (let row = 0; row < 5; row++) {
    for (let i = -1; i < 3; i++) {
      const u = i * 1.5 - 1.5 + (row % 2 ? 0.72 : 0);
      const left = Math.max(-1.5, u + 0.018),
        right = Math.min(1.5, u + 1.475);
      if (right <= left) continue;
      const y = row * 0.71 + 0.04;
      const shade = 0.88 + pattern(x + dx, z + dz, row * 3 + i) / 150;
      polygon(
        m,
        [
          at(left, y, 0.014),
          at(right, y, 0.014),
          at(right, y + 0.67, 0.014),
          at(left, y + 0.67, 0.014),
        ],
        floor.masonry[pattern(x, z, row + i) % 3],
        shade,
      );
    }
  }
  for (const [y, h, col] of [
    [0.22, 0.11, "#b09879"],
    [2.55, 0.14, "#b29a77"],
    [2.7, 0.05, brass],
  ] as const)
    polygon(
      m,
      [
        at(-1.5, y, 0.035),
        at(1.5, y, 0.035),
        at(1.5, y + h, 0.035),
        at(-1.5, y + h, 0.035),
      ],
      col,
    );
  if (pattern(x, z, dx + dz) % 6 < 2) {
    const base = at(0.1, 1.73, 0.22),
      top = at(0.1, 2.03, 0.36);
    beam(m, at(0.1, 1.68, 0.02), base, 0.13, metal);
    beam(m, base, top, 0.11, "#885632");
    prism(m, top[0], top[1], top[2], 0.12, 0.28, 0.026, "#ffbc56", 7);
    prism(
      m,
      top[0] - 0.015,
      top[1],
      top[2] - 0.02,
      0.075,
      0.17,
      0.012,
      "#fff1a5",
      6,
    );
    // An ember glint on the damp masonry.
    polygon(
      m,
      [
        at(-0.14, 0.78, 0.036),
        at(0.25, 0.78, 0.036),
        at(0.17, 0.81, 0.036),
        at(-0.06, 0.81, 0.036),
      ],
      "#cb9260",
    );
  }
}

function rib(m: Mesh, x: number, z: number, acrossX: boolean) {
  const p = (s: number, y: number, depth: number): Point =>
    acrossX ? [x + s, y, z + depth] : [x + depth, y, z + s];
  for (const side of [-1, 1]) {
    const b = p(side * 1.4, 0, 0);
    prism(m, b[0], 0, b[2], 0.135, 2.18, 0.128, "#8f8171", 8);
    prism(m, b[0], 0, b[2], 0.21, 0.19, 0.175, "#b4a28b", 8);
    prism(m, b[0], 2.1, b[2], 0.18, 0.19, 0.225, "#c0a180", 8);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI) / 9,
      b = ((i + 1) * Math.PI) / 9;
    const arch = (t: number, r: number, d: number) =>
      p(Math.cos(t) * r, 2.28 + Math.sin(t) * r * 0.8, d);
    const tone = i % 2 ? "#aa8d70" : "#baa388";
    polygon(
      m,
      [
        arch(a, 1.43, -0.09),
        arch(b, 1.43, -0.09),
        arch(b, 1.6, -0.09),
        arch(a, 1.6, -0.09),
      ],
      tone,
    );
    polygon(
      m,
      [
        arch(a, 1.43, 0.09),
        arch(b, 1.43, 0.09),
        arch(b, 1.6, 0.09),
        arch(a, 1.6, 0.09),
      ],
      tone,
    );
    polygon(
      m,
      [
        arch(a, 1.43, 0.09),
        arch(b, 1.43, 0.09),
        arch(b, 1.43, -0.09),
        arch(a, 1.43, -0.09),
      ],
      "#8c7664",
    );
  }
}

function vault(mesh: Mesh, x: number, z: number, eastWest: boolean) {
  const point = (angle: number, along: number): Point => {
    const side = 1.51 * Math.cos(angle);
    const y = 2.53 + 1.05 * Math.sin(angle);
    return eastWest ? [x + along, y, z + side] : [x + side, y, z + along];
  };
  // Stone voussoirs curve around the barrel. The crown carries a continuous line of inlay.
  const tones = [
    "#605c56",
    "#676560",
    "#686d6b",
    "#616a6d",
    "#556267",
    "#4f5c61",
    "#505854",
    "#56544e",
  ];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 8,
      b = ((i + 1) * Math.PI) / 8;
    polygon(
      mesh,
      [point(a, -1.501), point(a, 1.501), point(b, 1.501), point(b, -1.501)],
      tones[i],
    );
    polygon(
      mesh,
      [
        point(a, -1.501),
        point(a, 1.501),
        point(a + 0.009, 1.501),
        point(a + 0.009, -1.501),
      ],
      "#777569",
    );
  }
}

function architecture(f: Floor) {
  const tiles: Tile[] = [];
  f.rows.forEach((row, gz) =>
    Array.from(row).forEach((cell, gx) => {
      if (cell === "#") return;
      const x = (gx + 0.5) * TILE,
        z = (gz + 0.5) * TILE,
        m: Mesh = [];
      const floor = (
        x1: number,
        z1: number,
        x2: number,
        z2: number,
        y: number,
        col: string,
      ) =>
        polygon(
          m,
          [
            [x + x1, y, z + z1],
            [x + x2, y, z + z1],
            [x + x2, y, z + z2],
            [x + x1, y, z + z2],
          ],
          col,
        );
      floor(-1.5, -1.5, 1.5, 1.5, -0.04, "#374744");
      const east = f.rows[gz]?.[gx + 1] !== "#",
        west = f.rows[gz]?.[gx - 1] !== "#";
      const across = east || west;
      for (let a = 0; a < 3; a++)
        for (let b = 0; b < 3; b++) {
          const colors = ["#506561", "#61736b", "#64766e", "#566b66"];
          floor(
            a - 1.49,
            b - 1.49,
            a - 0.51,
            b - 0.51,
            0,
            colors[pattern(gx + a, gz + b, 3) % 4],
          );
        }
      // A continuous turquoise runnel follows each gallery. Thin ripples give it scale in motion.
      if (across) floor(-1.5, -1.26, 1.5, -0.82, 0.014, "#2b7377");
      else floor(-1.26, -1.5, -0.82, 1.5, 0.014, "#2b7377");
      for (let j = 0; j < 4; j++) {
        const u = -1.4 + j * 0.72 + pattern(gx, gz, j) * 0.008;
        if (across) floor(u, -1.16, u + 0.26, -1.13, 0.022, "#68b6ac");
        else floor(-1.16, u, -1.13, u + 0.26, 0.022, "#68b6ac");
      }
      vault(m, x, z, across);
      // Four tesserae surround an inset star at the intersections.
      if (
        (east || west) &&
        (f.rows[gz - 1]?.[gx] !== "#" || f.rows[gz + 1]?.[gx] !== "#") &&
        (gx + gz) % 2 === 0
      ) {
        const lozenge = (radius: number, y: number, color: string) =>
          polygon(
            m,
            [
              [x - radius, y, z],
              [x, y, z - radius],
              [x + radius, y, z],
              [x, y, z + radius],
            ],
            color,
          );
        lozenge(0.58, 0.015, "#9d987b");
        lozenge(0.5, 0.018, "#385e62");
        lozenge(0.28, 0.021, f.color);
        floor(-0.075, -0.075, 0.075, 0.075, 0.024, "#e3d6a4");
      }
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (f.rows[gz + dz]?.[gx + dx] === "#") stoneWall(m, f, x, z, dx, dz);
      }
      if ((gx + gz) % 2 === 0) rib(m, x, z, !across);
      if (cell === "X") {
        prism(m, x, 0.025, z, 0.76, 0.12, 0.72, "#a99664", 10);
        prism(m, x, 0.15, z, 0.59, 0.025, 0.59, "#63ad98", 10);
        for (const side of [-1, 1]) {
          prism(m, x + side * 0.76, 0.02, z, 0.17, 1.92, 0.14, "#b9a270", 8);
          prism(m, x + side * 0.76, 1.93, z, 0.2, 0.16, 0.22, brass, 8);
        }
        for (let i = 0; i < 9; i++) {
          const a = (i * Math.PI) / 9,
            b = ((i + 1) * Math.PI) / 9;
          beam(
            m,
            [x + 0.76 * Math.cos(a), 2.06 + 0.76 * Math.sin(a), z],
            [x + 0.76 * Math.cos(b), 2.06 + 0.76 * Math.sin(b), z],
            0.17,
            i % 2 ? "#e2c98a" : "#b5995e",
          );
        }
      }
      tiles.push({ x: gx, z: gz, mesh: new Float32Array(m) });
    }),
  );
  return tiles;
}

const wheelColors = ["#e7ae43", "#62c8cc"];
function fixtures(w: Cistern, reduced: boolean) {
  const mesh: Mesh = [];
  w.floor.wheels.forEach((point, i) => {
    const x = point.x * TILE,
      z = point.z * TILE,
      opened = w.opened[i];
    prism(mesh, x, 0.02, z, 0.43, 0.28, 0.33, "#7e725a", 8);
    prism(mesh, x, 0.29, z, 0.13, 0.67, 0.1, metal, 8);
    const a0 = w.lift[i] * Math.PI * 1.4;
    const pos = (a: number): Point => [
      x + 0.36 * Math.sin(a),
      1.1 + 0.36 * Math.cos(a) * 0.58,
      z + 0.36 * Math.cos(a) * 0.81,
    ];
    const color = opened ? "#638e84" : wheelColors[i];
    for (let j = 0; j < 10; j++) {
      const a = a0 + (2 * Math.PI * j) / 10;
      beam(mesh, pos(a), pos(a + Math.PI / 5), 0.082, color);
      if (j % 2 === 0) beam(mesh, [x, 1.1, z], pos(a), 0.047, color);
    }
    if (!opened) {
      const y = (reduced ? 0 : Math.sin(w.time * 2) * 0.06) + 1.78;
      prism(mesh, x, y, z, 0.11, 0.19, 0.015, color, 4);
      prism(mesh, x, y - 0.16, z, 0.01, 0.16, 0.11, color, 4);
      if (i === 1) prism(mesh, x, y + 0.26, z, 0.085, 0.14, 0.012, color, 4);
    }
  });
  w.floor.grates.forEach((p, i) => {
    const x = p.x * TILE,
      z = p.z * TILE,
      lift = w.lift[i] * 2.8,
      col = wheelColors[i];
    for (let n = 0; n < 7; n++)
      box(mesh, x, lift, z - 1.32 + n * 0.44, 0.11, 2.75, 0.1, metal);
    for (const y of [0.23, 1.35, 2.55])
      box(mesh, x, lift + y, z, 0.12, 0.095, 2.9, col);
  });
  if (w.opened.every(Boolean)) {
    const x = w.floor.exit.x * TILE,
      z = w.floor.exit.z * TILE;
    for (let i = 0; i < 3; i++) {
      const y = 0.55 + i * 0.38 + (reduced ? 0 : 0.055 * Math.sin(w.time * 2));
      prism(mesh, x, y, z, 0.15, 0.21, 0.01, "#d4f7be", 5);
    }
  }
  return new Float32Array(mesh);
}

export function cisternRenderer(canvas: HTMLCanvasElement) {
  const layer = createSceneLayer(canvas);
  if (!layer) return null;
  let previousFloor: Floor | null = null,
    previousCell = "";
  let priorFixtures = "",
    fittings = empty;
  let tiles: Tile[] = [],
    terrain: Float32Array = new Float32Array();
  return {
    draw(w: Cistern, reduced: boolean) {
      const gx = Math.floor(w.hero.x),
        gz = Math.floor(w.hero.z),
        key = gx + "/" + gz;
      if (previousFloor !== w.floor) {
        tiles = architecture(w.floor);
        previousFloor = w.floor;
        previousCell = "";
      }
      if (previousCell !== key) {
        const visible = tiles.filter(
          (t) => Math.abs(t.x - gx) <= 6 && Math.abs(t.z - gz) <= 6,
        );
        const buffer = new Float32Array(
          visible.reduce((n, t) => n + t.mesh.length, 0),
        );
        let offset = 0;
        for (const tile of visible) {
          buffer.set(tile.mesh, offset);
          offset += tile.mesh.length;
        }
        terrain = buffer;
        previousCell = key;
      }
      const phase = reduced ? 0 : Math.floor(w.time * 12);
      const fixtureKey = [w.level, ...w.opened, ...w.lift, phase].join("/");
      if (fixtureKey !== priorFixtures) {
        priorFixtures = fixtureKey;
        fittings = fixtures(w, reduced);
      }
      const width = canvas.width,
        height = canvas.height;
      layer.draw(
        {
          x: w.hero.x * TILE,
          y: 1.43 + (reduced ? 0 : Math.sin(w.walked * 7) * 0.037),
          z: w.hero.z * TILE,
          sine: Math.sin(w.yaw),
          cosine: Math.cos(w.yaw),
          pitch: 0.04 + w.pitch,
          focal: Math.min(width * 0.89, height * 1.03),
          w: width,
          h: height,
        },
        { sky: "#313d47", horizon: "#526867", skyStyle: "dusk" },
        terrain,
        fittings,
        empty,
      );
    },
    dispose: () => layer.dispose(),
  };
}
