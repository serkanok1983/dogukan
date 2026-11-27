export type Point = [number, number, number];
export type Mesh = number[];
type Color = [number, number, number];

const colors = new Map<string, Color>();
export function rgb(hex: string): Color {
  let color = colors.get(hex);
  if (!color) {
    const value = Number.parseInt(hex.slice(1), 16);
    color = [
      ((value >> 16) & 255) / 255,
      ((value >> 8) & 255) / 255,
      (value & 255) / 255,
    ];
    colors.set(hex, color);
  }
  return color;
}

export function polygon(mesh: Mesh, points: Point[], hex: string, shade = 1) {
  const [r, g, b] = rgb(hex);
  for (let i = 1; i < points.length - 1; i++) {
    for (const p of [points[0], points[i], points[i + 1]])
      mesh.push(p[0], p[1], p[2], r * shade, g * shade, b * shade);
  }
}

export function rotated(
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  yaw: number,
): Point {
  return [
    x + dx * Math.cos(yaw) + dz * Math.sin(yaw),
    y + dy,
    z + dz * Math.cos(yaw) - dx * Math.sin(yaw),
  ];
}

// A ring may taper or twist at the next elevation. The faces have fixed light in world space.
export function loft(
  mesh: Mesh,
  bottom: Point[],
  top: Point[],
  side: string,
  lid = side,
) {
  polygon(mesh, top, lid);
  for (let i = 0; i < bottom.length; i++) {
    const j = (i + 1) % bottom.length;
    const dx = top[j][0] - top[i][0];
    const dz = top[j][2] - top[i][2];
    const len = Math.hypot(dx, dz) || 1;
    const light = 0.76 + ((dz / len) * 0.13 - (dx / len) * 0.08);
    polygon(mesh, [bottom[i], bottom[j], top[j], top[i]], side, light);
  }
}

export function box(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  yaw = 0,
  lid = color,
) {
  const ring = (dy: number) =>
    [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ].map(([a, b]) => rotated(x, y, z, (a * w) / 2, dy, (b * d) / 2, yaw));
  loft(mesh, ring(0), ring(h), color, lid);
}

export function ring(
  x: number,
  y: number,
  z: number,
  rx: number,
  rz: number,
  n: number,
  yaw = 0,
): Point[] {
  return Array.from({ length: n }, (_, i) => [
    x + Math.sin((i / n) * Math.PI * 2 + yaw) * rx,
    y,
    z + Math.cos((i / n) * Math.PI * 2 + yaw) * rz,
  ]);
}

export function prism(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  r: number,
  height: number,
  top: number,
  color: string,
  sides = 6,
  yaw = 0,
) {
  loft(
    mesh,
    ring(x, y, z, r, r, sides, yaw),
    ring(x, y + height, z, top, top, sides, yaw),
    color,
  );
}

export function patch(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  width: number,
  depth: number,
  color: string,
  n = 7,
) {
  polygon(mesh, ring(x, y, z, width, depth, n, 0.2), color);
}

// A square section perpendicular to the segment lets limbs and rock holds turn
// in all three axes while preserving the block-built silhouette.
export function beam(
  mesh: Mesh,
  a: Point,
  b: Point,
  width: number,
  color: string,
) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz);
  if (length < 0.0001) return;
  const horizontal = Math.hypot(dx, dz);
  const ux = horizontal > 0.001 ? dz / horizontal : 1,
    uz = horizontal > 0.001 ? -dx / horizontal : 0;
  const vx = (dy * uz) / length,
    vy = (dz * ux - dx * uz) / length,
    vz = (-dy * ux) / length;
  const face = (p: Point): Point[] =>
    [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ].map(([u, v]) => [
      p[0] + width * 0.5 * (u * ux + v * vx),
      p[1] + width * 0.5 * v * vy,
      p[2] + width * 0.5 * (u * uz + v * vz),
    ]);
  loft(mesh, face(a), face(b), color);
  polygon(mesh, face(a), color, 0.77);
}

// Flattened polygonal solids retain their silhouette when the player circles a friend.
export function oval(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
) {
  const layer = (dy: number, r: number) =>
    ring(x, y + dy * h, z, w * r, d * r, 8, Math.PI / 8);
  const belly = layer(-0.15, 1),
    crown = layer(0.62, 0.84);
  loft(mesh, layer(-1, 0.45), belly, color);
  loft(mesh, belly, crown, color);
  loft(mesh, crown, layer(1, 0.46), color);
}

export type Face = (u: number, v: number) => Point;
export function disk(
  mesh: Mesh,
  face: Face,
  radius: number,
  color: string,
  sides = 12,
) {
  polygon(
    mesh,
    Array.from({ length: sides }, (_, i) =>
      face(
        radius * Math.cos((i * (2 * Math.PI)) / sides),
        radius * Math.sin((i * (2 * Math.PI)) / sides),
      ),
    ),
    color,
  );
}
