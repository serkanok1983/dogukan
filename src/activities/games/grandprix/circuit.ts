// Survey points in metres around the headland. Distance, driving and drawing all use the same closed centreline.
const survey = [
  [0, 0],
  [0, 100],
  [6, 151],
  [32, 186],
  [80, 201],
  [122, 185],
  [143, 150],
  [125, 115],
  [102, 90],
  [116, 58],
  [165, 52],
  [201, 30],
  [205, -18],
  [180, -60],
  [132, -82],
  [86, -72],
  [57, -50],
  [22, -58],
  [-2, -37],
];
const spline = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 *
  (2 * b +
    (-a + c) * t +
    (2 * a - 5 * b + 4 * c - d) * t * t +
    (-a + 3 * b - 3 * c + d) * t * t * t);
const points = survey.flatMap((b, i) => {
  const at = (offset: number) =>
    survey[(i + offset + survey.length) % survey.length];
  const a = at(-1),
    c = at(1),
    d = at(2);
  return Array.from({ length: 16 }, (_, j) => ({
    x: spline(a[0], b[0], c[0], d[0], j / 16),
    z: spline(a[1], b[1], c[1], d[1], j / 16),
  }));
});
const distances = [0];
for (let i = 0; i < points.length; i++) {
  const a = points[i],
    b = points[(i + 1) % points.length];
  distances.push(distances[i] + Math.hypot(b.x - a.x, b.z - a.z));
}
export const LENGTH = distances[points.length];
export const ROAD = 7.2;
export const circuitMap = points.filter((_, i) => i % 3 === 0);
const wrap = (n: number) => ((n % LENGTH) + LENGTH) % LENGTH;
export const angleDelta = (a: number, b: number) =>
  Math.atan2(Math.sin(a - b), Math.cos(a - b));
const headings = points.map((_, i) => {
  const a = points[(i + points.length - 1) % points.length],
    b = points[(i + 1) % points.length];
  return Math.atan2(b.x - a.x, b.z - a.z);
});
const slopes = headings.map(
  (a, i) =>
    angleDelta(headings[(i + 1) % points.length], a) /
    (distances[i + 1] - distances[i]),
);
export function roadAt(distance: number) {
  const s = wrap(distance);
  let lo = 0,
    hi = points.length;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (distances[mid] <= s) lo = mid;
    else hi = mid;
  }
  const next = (lo + 1) % points.length,
    t = (s - distances[lo]) / (distances[lo + 1] - distances[lo]);
  const a = points[lo],
    b = points[next];
  const yaw = headings[lo] + angleDelta(headings[next], headings[lo]) * t;
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    y:
      3.0 * Math.sin((2 * Math.PI * s) / LENGTH) +
      1.6 * Math.sin((4 * Math.PI * s) / LENGTH),
    yaw,
    nx: Math.cos(yaw),
    nz: -Math.sin(yaw),
    curve: slopes[lo] + (slopes[next] - slopes[lo]) * t,
  };
}
