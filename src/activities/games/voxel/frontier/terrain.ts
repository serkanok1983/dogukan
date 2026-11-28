// The mesh and walker sample the same triangles, including the riverbanks.
export const WORLD_LIMIT = 56;
export const TILE_SIZE = 4;
export const BUILD_GRID = 2;
export const LANDMARKS = {
  grove: { x: -4, z: 12 },
  quarry: { x: 5, z: 8 },
  mine: { x: 24, z: 15 },
  plot: { x: -15, z: 4 },
  bridge: { x: 14, z: 8 },
} as const;
export const SPAWN = { x: 0, z: 0, yaw: 0, pitch: 0.08 };
export function noise(seed: number) {
  const n = Math.sin(seed * 71.93 + 15.32) * 43661.57;
  return n - Math.floor(n);
}
function smooth(t: number) {
  const bounded = Math.max(0, Math.min(1, t));
  return bounded * bounded * (3 - 2 * bounded);
}
export function riverX(z: number) {
  return 14 + Math.sin((z - 8) / 12) * 2.8;
}
function vertexHeight(x: number, z: number) {
  const outskirts = smooth((Math.max(Math.abs(x), Math.abs(z)) - 27) / 26);
  const hills =
    (3.8 + Math.sin(x * 0.11 + z * 0.045) * 2.5 + Math.cos(z * 0.17) * 1.2) *
    outskirts;
  const distance = Math.abs(x - riverX(z));
  return hills - (1 - smooth((distance - 1.8) / 4)) * (1.6 + hills);
}
const heightVertices = new Map<number, number>();
function vertex(x: number, z: number) {
  const key = (x + 128) * 512 + z + 128;
  let value = heightVertices.get(key);
  if (value === undefined) {
    value = vertexHeight(x, z);
    heightVertices.set(key, value);
  }
  return value;
}
export function groundAt(x: number, z: number) {
  const x0 = Math.floor(x / TILE_SIZE) * TILE_SIZE;
  const z0 = Math.floor(z / TILE_SIZE) * TILE_SIZE;
  const u = (x - x0) / TILE_SIZE,
    v = (z - z0) / TILE_SIZE;
  const a = vertex(x0, z0),
    c = vertex(x0 + TILE_SIZE, z0 + TILE_SIZE);
  if (u >= v) return a * (1 - u) + vertex(x0 + TILE_SIZE, z0) * (u - v) + c * v;
  return a * (1 - v) + vertex(x0, z0 + TILE_SIZE) * (v - u) + c * u;
}
export const WATER_Y = -0.67;
export type ResourceKind = "tree" | "stone" | "copper" | "iron";
export type ResourceNode = {
  id: string;
  kind: ResourceKind;
  x: number;
  z: number;
  size: number;
};
const nodes: ResourceNode[] = [];
function node(kind: ResourceKind, x: number, z: number, size = 1) {
  const id = kind + "-" + nodes.length;
  nodes.push({ id, kind, x, z, size });
}
node("tree", 0, 3.2, 1);
node("stone", 4, 4, 1.08);
node("stone", 5.5, 7.5, 1.25);
node("stone", 3.8, 9, 0.87);
node("copper", 21.6, 13, 1.04);
node("iron", 25.9, 18.1, 1.1);
node("copper", 22.1, 21, 0.93);
node("iron", 24, 24.2, 1.1);
node("iron", 27.4, 13.6, 1);
node("copper", 28.8, 12.5, 0.9);
for (const [x, z] of [
  [-3, 6],
  [-5, 9],
  [-2, 12],
  [-6.8, 14],
  [-3.8, 16],
  [1, 13],
  [-8, 19],
  [1, -7],
  [4, -6],
]) {
  node("tree", x, z, 0.82 + noise(x + z) * 0.42);
}
for (let i = 0; i < 120; i++) {
  const x = Math.round((noise(i * 2 + 101) - 0.5) * 106);
  const z = Math.round((noise(i * 2 + 102) - 0.5) * 106);
  if (
    Math.max(Math.abs(x), Math.abs(z)) < 24 ||
    Math.abs(x - riverX(z)) < 6 ||
    (x > 17 && x < 34 && z > 10 && z < 31) ||
    nodes.some((n) => Math.hypot(n.x - x, n.z - z) < 2.7)
  )
    continue;
  const rock = noise(i + 182);
  node(
    rock < 0.7
      ? "tree"
      : rock < 0.86
        ? "stone"
        : rock < 0.95
          ? "copper"
          : "iron",
    x,
    z,
    0.78 + noise(i + 91) * 0.64,
  );
}
export const RESOURCE_NODES: readonly ResourceNode[] = nodes;

export type Volume = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
};
export type Timbers = Volume & { color: string; lid?: string };
function block(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  lid?: string,
): Timbers {
  return { x, y, z, w, h, d, color, lid };
}
// x/z are box centres and y is the bottom, matching the shared geometry helpers.
const fixtures: Timbers[] = [
  // Gravel aprons carry both riverbanks up to the planks at an oblique approach.
  block(8.05, -0.37, 8, 2.2, 0.45, 4.45, "#9d9173", "#b0a482"),
  block(19.95, -0.37, 8, 2.2, 0.45, 4.45, "#9d9173", "#b0a482"),
  block(14, -0.02, 8, 13, 0.26, 3.6, "#875a38", "#c49154"),
  block(20.1, 0, 21.4, 3.1, 3.5, 13, "#53656b", "#83947e"),
  block(28.5, 0, 22.4, 3.5, 4.3, 15, "#495d67", "#83927b"),
  block(24.4, 0, 26.9, 8, 3.8, 2.4, "#4a5863", "#748575"),
  block(24, 3.65, 22.3, 8.4, 1.9, 11.7, "#657679", "#7b8f74"),
  block(23, 5.55, 24.4, 7.6, 1.9, 9.3, "#78887d", "#96a275"),
  block(31.1, 0, 23.8, 4.6, 2.8, 10.4, "#6b7a77", "#8a9b72"),
  block(17.9, 0, 23.7, 2, 1.75, 7.2, "#687b79", "#88a073"),
];
for (const z of [15.7, 20.1, 24.7]) {
  fixtures.push(
    block(21.95, 0, z, 0.38, 3.56, 0.49, "#835037"),
    block(26.48, 0, z, 0.38, 3.56, 0.49, "#835037"),
    block(24.2, 3.1, z, 5.26, 0.52, 0.62, "#ba8552"),
  );
}
for (const z of [6.2, 9.8]) {
  fixtures.push(block(14, 1.09, z, 10.8, 0.13, 0.14, "#b88e62"));
  for (const x of [8.7, 12.2, 15.8, 19.3])
    fixtures.push(block(x, -1.6, z, 0.23, 3.05, 0.23, "#886344", "#cfa36a"));
}
export const FIXTURES: readonly Timbers[] = fixtures;

export type PartKind = "floor" | "wall" | "window" | "door" | "roof";
export type Part = {
  kind: PartKind;
  gx: number;
  gz: number;
  rotation: 0 | 1 | 2 | 3;
  open?: boolean;
};
export const gridAt = (x: number, z: number) => ({
  gx: Math.floor(x / BUILD_GRID),
  gz: Math.floor(z / BUILD_GRID),
});
export const gridCenter = (gx: number, gz: number) => ({
  x: (gx + 0.5) * BUILD_GRID,
  z: (gz + 0.5) * BUILD_GRID,
});
export function canBuildAt(gx: number, gz: number) {
  const { x, z } = gridCenter(gx, gz);
  return x >= -24 && x <= -8 && z >= -6 && z <= 12;
}
// The floor and roof occupy the cell. Walls run along the selected edge, with a
// genuine full-height gap in the doorway and an open sight line in the window.
export function partVolumes(p: Part): Timbers[] {
  const { x, z } = gridCenter(p.gx, p.gz);
  const y = groundAt(x, z);
  const angle = ((p.rotation % 4) * Math.PI) / 2;
  const sin = Math.round(Math.sin(angle)),
    cos = Math.round(Math.cos(angle));
  function local(
    u: number,
    v: number,
    elevation: number,
    w: number,
    h: number,
    d: number,
    color: string,
    lid?: string,
  ) {
    return block(
      x + u * cos + v * sin,
      y + elevation,
      z - u * sin + v * cos,
      sin ? d : w,
      h,
      sin ? w : d,
      color,
      lid,
    );
  }
  if (p.kind === "floor")
    return [local(0, 0, 0, 2, 0.18, 2, "#865d43", "#bd986a")];
  if (p.kind === "roof")
    return [local(0, 0, 2.58, 2.04, 0.22, 2.04, "#713e38", "#b65b43")];
  const v = 0.92;
  const brown = "#a5764e",
    frame = "#624836";
  const pieces = [
    local(-0.91, v, 0.17, 0.18, 2.41, 0.16, frame),
    local(0.91, v, 0.17, 0.18, 2.41, 0.16, frame),
    local(0, v, 2.34, 1.76, 0.24, 0.17, frame, "#a57a4d"),
  ];
  if (p.kind === "wall")
    pieces.push(local(0, v, 0.17, 1.66, 2.17, 0.15, brown));
  if (p.kind === "window")
    pieces.push(
      local(0, v, 0.17, 1.66, 0.84, 0.15, brown),
      local(0, v, 1.01, 1.8, 0.13, 0.28, "#d6ad76"),
      local(0, v, 2.03, 1.66, 0.31, 0.15, brown),
      local(0, v, 1.14, 0.055, 0.89, 0.08, "#8a674c"),
    );
  if (p.kind === "door")
    pieces.push(
      local(-0.715, v, 0.17, 0.22, 2.17, 0.17, brown),
      local(0.715, v, 0.17, 0.22, 2.17, 0.17, brown),
      local(0, v, 2.11, 1.4, 0.23, 0.23, "#b78255"),
    );
  if (p.kind === "door") {
    pieces.push(
      p.open
        ? local(-0.54, v - 0.54, 0.18, 0.095, 1.93, 1.09, "#a77b51")
        : local(0, v, 0.18, 1.19, 1.93, 0.1, "#a77b51"),
    );
  }
  return pieces;
}
