import {
  SIZE,
  SUBDIVISIONS,
  portal,
  type Blueprint,
  type Valley,
} from "./valley";
import { structure } from "./structures";
import { movingPilot, type ValleyMotion } from "./motion";

const skies = [
  {
    sky: ["#8dd5db", "#fbe0a3", "#397b97"],
    sun: "#fff0b8",
    hills: ["#9dbeb6", "#80aca9", "#559199"],
    grass: ["#87c875", "#aa855c", "#786145"],
    tree: ["#83bc72", "#498969", "#396c62"],
    crown: ["#b4d983", "#619c68", "#4a8661"],
    grassDetail: "#5e9f66",
    phase: 0,
    peaks: 1,
  },
  {
    sky: ["#cea6c1", "#ffc588", "#9a675b"],
    sun: "#fff1aa",
    hills: ["#c79a8b", "#ac7a80", "#805f70"],
    grass: ["#ccb56b", "#ac7850", "#7b5848"],
    tree: ["#e39250", "#bd6b40", "#8d4e3f"],
    crown: ["#f2bc6e", "#d18d4e", "#a46247"],
    grassDetail: "#98884f",
    phase: 1.9,
    peaks: 1.6,
  },
  {
    sky: ["#778cc1", "#d3eef1", "#728db0"],
    sun: "#effbff",
    hills: ["#a7baca", "#8b9cb7", "#687a9c"],
    grass: ["#b1d7ca", "#859bb0", "#60788c"],
    tree: ["#729eaa", "#477b91", "#3d627d"],
    crown: ["#d9eee2", "#91c3bd", "#66969f"],
    grassDetail: "#82abb1",
    phase: 3.2,
    peaks: 2.05,
  },
];

type P = [number, number];
type Hit = { id: number; top: P; sides: P[][] };
function poly(c: CanvasRenderingContext2D, p: P[], fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
export function paint(
  c: CanvasRenderingContext2D,
  s: Valley,
  turn: number,
  selected: number,
  glow: number,
  motion?: ValleyMotion,
  preview?: { plan: Blueprint; sites: Set<number>; cell: number },
): Hit[] {
  const w = c.canvas.width,
    h = c.canvas.height,
    t = Math.min(w / 15.6, h / 12.7),
    half = t * 0.51,
    block = t * 0.57;
  const biome = skies[(s.level - 1) % skies.length];
  const walker = movingPilot(motion);
  const grad = c.createLinearGradient(0, 0, w * 0.45, h);
  grad.addColorStop(0, biome.sky[0]);
  grad.addColorStop(0.46, biome.sky[1]);
  grad.addColorStop(1, biome.sky[2]);
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);
  const sunX = w * 0.79,
    sunY = h * 0.18;
  c.fillStyle = biome.sun;
  c.beginPath();
  c.arc(sunX, sunY, t * 1.22, 0, 2 * Math.PI);
  c.fill();
  for (let layer = 0; layer < 3; layer++) {
    const base = h * (0.35 + layer * 0.11);
    const ridge: P[] = [[0, h]];
    for (let j = 0; j <= 22; j++) {
      const x = (w * j) / 22;
      const y =
        base -
        t *
          (1 +
            Math.sin(j * 1.27 + layer + biome.phase) * 0.53 * biome.peaks +
            Math.cos(j * 0.72 - layer + biome.phase) * 0.39 * biome.peaks);
      ridge.push([x, y]);
    }
    ridge.push([w, h]);
    poly(c, ridge, biome.hills[layer]);
  }
  const cubes = (
    x: number,
    y: number,
    a: number,
    b: number,
    z: number,
    colors: string[],
  ) => {
    const top: P[] = [
      [x, y - b],
      [x + a, y],
      [x, y + b],
      [x - a, y],
    ];
    const l: P[] = [top[3], top[2], [x, y + b + z], [x - a, y + z]];
    const r: P[] = [top[2], top[1], [x + a, y + z], [x, y + b + z]];
    poly(c, l, colors[1]);
    poly(c, r, colors[2]);
    poly(c, top, colors[0]);
    return [top, l, r];
  };
  function project(col: number, row: number) {
    let xx = col - 3,
      yy = row - 3;
    for (let n = 0; n < turn; n++) [xx, yy] = [-yy, xx];
    return {
      z: xx + yy,
      x: w * 0.5 + (xx - yy) * t,
      y: h * 0.57 + (xx + yy) * half,
    };
  }
  const sorted = s.cells
    .map((cell, id) => ({
      cell,
      id,
      ...project(id % SIZE, Math.floor(id / SIZE)),
    }))
    .sort((a, b) => a.z - b.z);
  const blocksByCell = new Map<
    number,
    { x: number; y: number; z: number; layer: number }[]
  >();
  for (const b of s.bricks ?? []) {
    const id =
      Math.floor(b.z / SUBDIVISIONS) * SIZE + Math.floor(b.x / SUBDIVISIONS);
    const point = project(
      (b.x + 0.5) / SUBDIVISIONS - 0.5,
      (b.z + 0.5) / SUBDIVISIONS - 0.5,
    );
    const row = blocksByCell.get(id) ?? [];
    row.push({ ...point, layer: b.y });
    blocksByCell.set(id, row);
  }
  const hits: Hit[] = [];
  for (const { cell, id, x, y } of sorted) {
    const surface = y - cell.h * block;
    const water = cell.h === 0;
    if (cell.cap === "bridge") {
      cubes(x, y, t + 0.35, half + 0.35, block * 0.28, [
        "#60caca",
        "#338c9d",
        "#277986",
      ]);
    }
    const sides = cubes(
      x,
      surface,
      t + 0.35,
      half + 0.35,
      water
        ? block * 0.28
        : cell.cap === "bridge"
          ? block * 0.16
          : block * cell.h + block * 0.45,
      water
        ? ["#60caca", "#338c9d", "#277986"]
        : cell.cap === "bridge"
          ? ["#e3b478", "#9d6846", "#704938"]
          : cell.cap === "sand"
            ? ["#e8ce83", "#b58355", "#806343"]
            : cell.cap === "rock" || cell.cap === "ore" || cell.cap === "quarry"
              ? ["#91a8a5", "#657c7c", "#4d646d"]
              : biome.grass,
    );
    hits.push({ id, top: [x, surface], sides });
    if (water) {
      poly(
        c,
        [
          [x - t * 0.47, surface],
          [x - t * 0.14, surface - half * 0.23],
          [x + t * 0.17, surface - half * 0.1],
          [x - t * 0.12, surface],
        ],
        "#a4e7d5",
      );
    } else if (
      cell.cap === "bridge" ||
      cell.cap === "stairs" ||
      cell.cap === "workshop" ||
      cell.cap === "crane"
    ) {
      const placing = motion?.chips.find(
        (chip) => chip.kind === "build" && chip.id === id,
      );
      if (placing) {
        const phase = Math.min(1, placing.age / 0.36);
        const rise = 1 - (1 - phase) ** 3;
        c.save();
        c.translate(x, surface);
        c.scale(1, 0.42 + 0.58 * rise + 0.09 * Math.sin(phase * Math.PI));
        structure(c, cell.cap, 0, 0, t, turn);
        c.restore();
      } else structure(c, cell.cap, x, surface, t, turn);
    } else if (cell.cap === "quarry") {
      for (const offset of [-0.35, 0.08, 0.44]) {
        cubes(
          x + t * offset,
          surface - half * (offset + 0.35),
          t * 0.22,
          half * 0.24,
          block * 0.32,
          ["#e1cba2", "#a39075", "#6f777e"],
        );
      }
    } else {
      for (let j = 0; j < 3; j++) {
        const k = ((id * 7 + j * 11) % 17) / 22 - 0.35;
        const q = ((id * 11 + j * 3) % 13) / 22 - 0.25;
        c.fillStyle = cell.cap === "rock" ? "#657e81" : biome.grassDetail;
        c.fillRect(x + t * k, surface + half * q, t * 0.115, t * 0.045);
      }
    }
    if (cell.cap === "tree" && cell.h > 0) {
      cubes(x, surface - block * 0.64, t * 0.19, half * 0.2, block * 0.66, [
        "#a87947",
        "#835f45",
        "#674c3d",
      ]);
      cubes(
        x,
        surface - block * 1.1,
        t * 0.55,
        half * 0.56,
        block * 0.55,
        biome.tree,
      );
      cubes(
        x - t * 0.03,
        surface - block * 1.44,
        t * 0.37,
        half * 0.37,
        block * 0.38,
        biome.crown,
      );
    }
    if (cell.cap === "ore") {
      for (const [dx, dh] of [
        [-0.32, 0.68],
        [0, 1.1],
        [0.31, 0.48],
      ])
        cubes(
          x + t * dx,
          surface - block * dh,
          t * 0.14,
          half * 0.17,
          block * dh,
          ["#c9ffef", "#39e1d2", "#248baa"],
        );
    }
    const bricks = blocksByCell.get(id);
    if (bricks) {
      bricks.sort((a, b) => a.layer - b.layer || a.z - b.z);
      for (const b of bricks)
        cubes(
          b.x,
          b.y - (b.layer + 1) * block,
          t / SUBDIVISIONS,
          half / SUBDIVISIONS,
          block,
          ["#d8ac71", "#aa8056", "#886341"],
        );
    }
    if (id === portal) {
      cubes(x, surface - block * 0.26, t * 0.58, half * 0.58, block * 0.3, [
        "#ffe5a4",
        "#be8752",
        "#936344",
      ]);
      cubes(x, surface - block * 1.18, t * 0.23, half * 0.23, block * 0.92, [
        "#fff1bb",
        "#c78c52",
        "#ab6b48",
      ]);
      cubes(x, surface - block * 1.44, t * 0.32, half * 0.34, block * 0.28, [
        s.crystals === 2 ? "#e4ffdd" : "#ffd486",
        "#f7ae55",
        "#d08446",
      ]);
    }
    if (id === selected) {
      c.strokeStyle = glow > 0 ? "#ffe6a1" : "#fff2ca";
      c.lineWidth = Math.max(2, t * 0.07);
      c.beginPath();
      sides[0].forEach(([x1, y1], i) =>
        i ? c.lineTo(x1, y1) : c.moveTo(x1, y1),
      );
      c.closePath();
      c.stroke();
    }
    if (preview?.sites.has(id)) {
      c.save();
      c.strokeStyle = "#a8ffe0";
      c.lineWidth = Math.max(1.3, t * 0.075);
      c.beginPath();
      c.moveTo(x - t * 0.17, surface);
      c.lineTo(x + t * 0.17, surface);
      c.moveTo(x, surface - half * 0.3);
      c.lineTo(x, surface + half * 0.3);
      c.stroke();
      if (id === preview.cell) {
        c.globalAlpha = 0.62;
        structure(
          c,
          preview.plan,
          x,
          surface - (preview.plan === "bridge" ? block : 0),
          t,
          turn,
        );
      }
      c.restore();
    }
    if (id === (walker?.anchor ?? s.pilot)) {
      const ground = walker ? project(walker.col, walker.row) : { x, y };
      const floor = walker ? ground.y - walker.height * block : surface;
      const a = ground.x + t * 0.16,
        b = floor - half * 0.04 - (walker?.bounce ?? 0) * block;
      c.fillStyle = "#343b414d";
      c.beginPath();
      c.ellipse(a, floor, t * 0.28, half * 0.22, 0, 0, Math.PI * 2);
      c.fill();
      cubes(a, b - block * 0.65, t * 0.25, half * 0.27, block * 0.63, [
        "#ed9c48",
        "#c65f37",
        "#994b38",
      ]);
      cubes(a, b - block * 1.14, t * 0.31, half * 0.31, block * 0.52, [
        "#f2c288",
        "#ce9268",
        "#945e51",
      ]);
      cubes(a, b - block * 1.28, t * 0.38, half * 0.36, block * 0.18, [
        "#f67b53",
        "#cb4e42",
        "#943e3a",
      ]);
      c.fillStyle = "#352e39";
      c.fillRect(a + t * 0.08, b - block * 0.91, t * 0.08, t * 0.085);
    }
  }
  for (const dust of motion?.chips ?? []) {
    const center = project(dust.id % SIZE, Math.floor(dust.id / SIZE));
    const f = dust.age / 0.44,
      y = center.y - dust.height * block;
    c.save();
    c.globalAlpha = 1 - f;
    for (let n = 0; n < 8; n++) {
      const angle = (n * Math.PI) / 4 + dust.id,
        pull = dust.kind === "build" ? 1 - f : f;
      const px = center.x + Math.cos(angle) * t * pull * 0.94;
      const py =
        y +
        Math.sin(angle) * half * pull -
        Math.sin(f * Math.PI) * block * ((n % 3) + 1) * 0.48;
      const radius = t * (n % 2 ? 0.09 : 0.13);
      poly(
        c,
        [
          [px, py - radius],
          [px + radius, py],
          [px, py + radius * 0.72],
          [px - radius, py],
        ],
        dust.crystal
          ? n % 2
            ? "#56f7ea"
            : "#d7fff5"
          : dust.kind === "build"
            ? "#ffe8a2"
            : n % 2
              ? "#b58b59"
              : "#edc190",
      );
    }
    c.restore();
  }
  return hits;
}
function containsPoint(face: P[], x: number, y: number): boolean {
  let inside = false;
  for (let a = 0, b = face.length - 1; a < face.length; b = a++) {
    const [xa, ya] = face[a],
      [xb, yb] = face[b];
    if (ya > y !== yb > y && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa)
      inside = !inside;
  }
  return inside;
}

export function pickCell(hits: Hit[], x: number, y: number): number {
  // Tops overlap on steep steps. Prefer the center closest to the finger
  // before considering the front faces of either column.
  let nearest = -1,
    bestDistance = Infinity;
  for (const hit of hits) {
    if (!containsPoint(hit.sides[0], x, y)) continue;
    const distance = (hit.top[0] - x) ** 2 + (hit.top[1] - y) ** 2;
    if (distance <= bestDistance) {
      nearest = hit.id;
      bestDistance = distance;
    }
  }
  if (nearest >= 0) return nearest;
  for (let i = hits.length - 1; i >= 0; i--) {
    const hit = hits[i];
    if (hit.sides.slice(1).some((face) => containsPoint(face, x, y)))
      return hit.id;
  }
  return -1;
}

export function drawLens(
  c: CanvasRenderingContext2D,
  hits: Hit[],
  x: number,
  y: number,
  scale: number,
) {
  const el = c.canvas,
    id = pickCell(hits, x, y),
    hit = hits.find((cell) => cell.id === id);
  if (hit) {
    const face = hit.sides[0];
    poly(c, face, "#ffe79545");
    c.strokeStyle = "#ffed99";
    c.lineWidth = 2 * scale;
    c.stroke();
  }
  const radius = Math.min(50 * scale, el.width * 0.18, el.height * 0.3);
  const cx =
    x > el.width / 2 ? radius + scale * 7 : el.width - radius - scale * 7;
  const cy = el.height - radius - scale * 7;
  const sourceRadius = radius / 2.5;
  c.save();
  c.beginPath();
  c.arc(cx, cy, radius, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = "#172f37";
  c.fillRect(cx - radius, cy - radius, 2 * radius, 2 * radius);
  c.drawImage(
    el,
    x - sourceRadius,
    y - sourceRadius,
    sourceRadius * 2,
    sourceRadius * 2,
    cx - radius,
    cy - radius,
    radius * 2,
    radius * 2,
  );
  c.restore();
  c.beginPath();
  c.arc(cx, cy, radius, 0, Math.PI * 2);
  c.strokeStyle = "#1c393d";
  c.lineWidth = 7 * scale;
  c.stroke();
  c.strokeStyle = "#ffed99";
  c.lineWidth = 3 * scale;
  c.stroke();
  c.beginPath();
  c.arc(cx, cy, 3.5 * scale, 0, Math.PI * 2);
  c.fillStyle = "#153846";
  c.fill();
  c.strokeStyle = "#fff8d2";
  c.lineWidth = 1.5 * scale;
  c.stroke();
}
