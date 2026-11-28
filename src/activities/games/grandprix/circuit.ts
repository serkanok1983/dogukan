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
export const angleDelta = (a: number, b: number) =>
  Math.atan2(Math.sin(a - b), Math.cos(a - b));

const salt = [
  [0, 0],
  [0, 96],
  [-12, 165],
  [-57, 203],
  [-125, 213],
  [-167, 179],
  [-175, 115],
  [-169, 42],
  [-183, -26],
  [-155, -86],
  [-87, -104],
  [-31, -84],
  [-5, -47],
];
const viaduct = [
  [0, 0],
  [0, 86],
  [30, 131],
  [86, 145],
  [122, 171],
  [158, 161],
  [171, 116],
  [152, 78],
  [111, 48],
  [82, 23],
  [93, -9],
  [130, -38],
  [122, -78],
  [78, -98],
  [26, -88],
  [-8, -61],
];
const shipyard = [
  [0, 0],
  [0, 132],
  [-11, 175],
  [-51, 194],
  [-90, 178],
  [-104, 141],
  [-138, 128],
  [-165, 150],
  [-204, 151],
  [-223, 118],
  [-218, 74],
  [-183, 45],
  [-180, 11],
  [-203, -25],
  [-188, -62],
  [-131, -81],
  [-51, -80],
  [-12, -56],
];
const plateau = [
  [0, 0],
  [0, 95],
  [24, 160],
  [85, 203],
  [154, 206],
  [201, 179],
  [206, 141],
  [174, 117],
  [118, 106],
  [92, 78],
  [113, 48],
  [173, 40],
  [218, 7],
  [224, -43],
  [182, -87],
  [113, -99],
  [52, -79],
  [12, -47],
];
export const CIRCUIT_IDS = [
  "fener",
  "tuz",
  "kemer",
  "tersane",
  "yayla",
] as const;
export type CircuitId = (typeof CIRCUIT_IDS)[number];
export const CIRCUIT_NAMES: Record<CircuitId, string> = {
  fener: "Fener Burnu",
  tuz: "Tuz Ovası",
  kemer: "Kemer Vadisi",
  tersane: "Gece Tersanesi",
  yayla: "Balon Yaylası",
};
export const CIRCUIT_HINT: Record<CircuitId, string> = {
  fener: "Kıyı virajları",
  tuz: "Geniş oval ve uzun düzlük",
  kemer: "Kemerlerin altında çift viraj",
  tersane: "Vinçleri geç, zikzakta gazı bırak",
  yayla: "Sırta tırman, balonlarda içe dön",
};
function mapCircuit(survey: number[][], elevation: number) {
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
  const LENGTH = distances[points.length];
  const wrap = (n: number) => ((n % LENGTH) + LENGTH) % LENGTH;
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
  function roadAt(distance: number) {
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
        elevation * Math.sin((2 * Math.PI * s) / LENGTH) +
        elevation * 0.53 * Math.sin((4 * Math.PI * s) / LENGTH),
      yaw,
      nx: Math.cos(yaw),
      nz: -Math.sin(yaw),
      curve: slopes[lo] + (slopes[next] - slopes[lo]) * t,
    };
  }

  const map = points.filter((_, i) => i % 3 === 0);
  const xs = map.map((p) => p.x),
    ys = map.map((p) => -p.z);
  const xmin = Math.min(...xs) - 15,
    ymin = Math.min(...ys) - 15;
  const viewBox = [
    xmin,
    ymin,
    Math.max(...xs) - xmin + 15,
    Math.max(...ys) - ymin + 15,
  ].join(" ");
  return {
    length: LENGTH,
    roadAt,
    map,
    viewBox,
    outline: map.map((p) => p.x.toFixed(1) + "," + (-p.z).toFixed(1)).join(" "),
  };
}
export const CIRCUITS = {
  fener: mapCircuit(survey, 3),
  tuz: mapCircuit(salt, 0.7),
  kemer: mapCircuit(viaduct, 4.8),
  tersane: mapCircuit(shipyard, 0.65),
  yayla: mapCircuit(plateau, 8.1),
};
export const LENGTH = CIRCUITS.fener.length;
export const ROAD = 7.2;
export const roadAt = CIRCUITS.fener.roadAt;
