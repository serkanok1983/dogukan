import {
  beam,
  box,
  loft,
  patch,
  polygon,
  prism,
  ring,
  type Mesh,
  type Point,
} from "../sky/geometry";
import {
  creek,
  cottages,
  deckY,
  finds,
  footing,
  land,
  palms,
  piles,
  stoneTop,
  terrainHeight,
  type Hunt,
} from "./island";

const wood = "#845133",
  timber = "#53392c",
  copper = "#c58348",
  cream = "#f6e3b0",
  teal = "#167c80";
const noise = (x: number, z: number) => {
  const v = Math.sin(x * 23.59 + z * 17.23) * 34125;
  return v - Math.floor(v);
};
const shoreColors = ["#e7c88e", "#e9ce97", "#ead29e", "#e0bd83"];
function terrainMesh(mesh: Mesh) {
  for (let x = -22; x < 22; x += 2)
    for (let z = -24; z < 24; z += 2) {
      const pts: Point[] = [
        [x, land(x, z), z],
        [x + 2, land(x + 2, z), z],
        [x + 2, land(x + 2, z + 2), z + 2],
        [x, land(x, z + 2), z + 2],
      ];
      for (const tri of [
        [pts[0], pts[1], pts[2]],
        [pts[0], pts[2], pts[3]],
      ]) {
        const height = tri.reduce((h, p) => h + p[1], 0) / 3;
        const grass =
          height > 1.88 && (z > 6 || (x < -8 && z > -8) || (x > 7 && z < 2));
        const tone =
          height < -0.24
            ? "#76c5b4"
            : grass
              ? height > 2.4
                ? "#82a657"
                : "#a4b970"
              : shoreColors[Math.floor(noise(x, z) * 4)];
        polygon(mesh, tri, tone, 0.98 + noise(x * 0.73, z + 0.1) * 0.035);
      }
    }
  // The sea lies over the seabed. Separate coloured bands keep the lagoon readable from shore.
  for (let i = 0; i < 3; i++) {
    const radius = [115, 35, 23.3][i],
      level = [-0.15, -0.12, -0.09][i];
    polygon(
      mesh,
      ring(0, level, 0, radius, radius * 1.09, 52),
      ["#288c9c", "#31adad", "#4fc2b7"][i],
    );
  }
  for (let i = 0; i < 17; i++) {
    const a = i * 2.39996,
      d = 48 + 12 * noise(i, 0),
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    const rx = 4 + noise(i, 2) * 7,
      rz = 3 + noise(i, 3) * 4;
    loft(
      mesh,
      ring(x, -0.65, z, rx, rz, 8, a),
      ring(x + 1, 1.2, z, rx * 0.77, rz * 0.77, 8, a),
      "#738f90",
      "#829a8e",
    );
    loft(
      mesh,
      ring(x + 1, 1.2, z, rx * 0.77, rz * 0.77, 8, a),
      ring(x + 2, 2.7 + noise(i, 8) * 3, z + 0.7, rx * 0.24, rz * 0.22, 8, a),
      "#7c9988",
      "#9baa87",
    );
  }
}
function palm(mesh: Mesh, x: number, z: number, h: number) {
  const y = terrainHeight(x, z),
    j = noise(x, z),
    tx = x + 0.32,
    tz = z + 0.13;
  beam(mesh, [x, y - 0.05, z], [x + 0.05, y + h * 0.57, z], 0.35, "#986e42");
  beam(mesh, [x + 0.05, y + h * 0.57, z], [tx, y + h, tz], 0.27, "#bb935e");
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + j,
      co = Math.cos(a),
      si = Math.sin(a),
      len = 1.6 + 0.55 * noise(i, x);
    const root: Point = [tx, y + h, tz],
      mid: Point = [tx + co * 0.94, y + h + 0.4, tz + si * 0.94];
    const end: Point = [tx + co * len, y + h - 0.34, tz + si * len],
      left: Point = [mid[0] + si * 0.4, mid[1] - 0.12, mid[2] - co * 0.4],
      right: Point = [mid[0] - si * 0.4, mid[1] - 0.12, mid[2] + co * 0.4];
    polygon(mesh, [root, left, end, mid], i % 2 ? "#27785c" : "#3b9869");
    polygon(mesh, [root, mid, end, right], i % 2 ? "#459a5b" : "#68ad62");
  }
}
function shell(mesh: Mesh, x: number, z: number, a: number) {
  const y = terrainHeight(x, z) + 0.08,
    r = 0.45;
  const p = (ang: number, h: number): Point => [
    x + Math.sin(ang + a) * r,
    y + h,
    z + Math.cos(ang + a) * r,
  ];
  for (let i = 0; i < 6; i++)
    polygon(
      mesh,
      [[x, y, z], p((i - 3) * 0.46, 0.13), p((i - 2) * 0.46, 0.13)],
      i % 2 ? "#f69c85" : "#efc3a5",
    );
}
function landmarks(mesh: Mesh) {
  // A copper chime and a pair of survey sails mark the two bearings on the captain's compass.
  const harpY = terrainHeight(10.4, 10.4);
  for (const x of [9.4, 11.5])
    box(mesh, x, harpY, 10.4, 0.16, 2.15, 0.16, "#73523c");
  box(mesh, 10.45, harpY + 2.08, 10.4, 2.32, 0.15, 0.19, "#b38350");
  for (let i = 0; i < 4; i++) {
    const x = 9.73 + i * 0.46,
      len = 1.28 - i * 0.23;
    box(mesh, x, harpY + 1.72, 10.4, 0.035, 0.4, 0.035, "#554e3f");
    prism(mesh, x, harpY + 1.78 - len, 10.4, 0.095, len, 0.105, "#c88b55", 7);
  }
  for (const [x, ink] of [
    [-13.1, "#d8825c"],
    [-10.9, "#e9ca7a"],
  ] as const) {
    const y = terrainHeight(x, -8.8);
    box(mesh, x, y, -8.8, 0.1, 1.85, 0.1, "#6c5745");
    polygon(
      mesh,
      [
        [x, y + 1.8, -8.8],
        [x + 0.58, y + 0.6, -8.63],
        [x, y + 0.49, -8.8],
      ],
      ink,
    );
  }
  for (const [x, z, h] of palms) palm(mesh, x, z, h);
  const boatY = terrainHeight(10, -8.2);
  loft(
    mesh,
    ring(10, boatY - 0.18, -8.2, 0.7, 1.75, 8),
    ring(10, boatY + 0.48, -8.2, 1.03, 2.15, 8),
    "#2a696c",
    wood,
  );
  beam(mesh, [10, boatY + 0.4, -8.2], [10, boatY + 3.5, -8.2], 0.1, wood);
  polygon(
    mesh,
    [
      [10, boatY + 3.46, -8.2],
      [8.56, boatY + 0.92, -7.91],
      [10, boatY + 0.86, -8.2],
    ],
    "#ce614b",
  );
  polygon(
    mesh,
    [
      [10.12, boatY + 3.16, -8.2],
      [10.12, boatY + 0.94, -8.2],
      [11.09, boatY + 1.02, -8.5],
    ],
    cream,
  );
  for (const x of [7.05, 10.95]) {
    const y = terrainHeight(x, 8.1);
    box(mesh, x, y, 8.1, 1.15, 0.36, 1.3, "#a6a790");
    for (let i = 0; i < 5; i++)
      box(
        mesh,
        x + 0.025 * (i % 2),
        y + 0.36 + i * 0.57,
        8.1,
        0.89,
        0.54,
        0.95,
        i % 2 ? "#c9c0a2" : "#b6b297",
        0,
        "#ded3b0",
      );
  }
  const ay =
    Math.max(terrainHeight(7.05, 8.1), terrainHeight(10.95, 8.1)) + 3.2;
  box(mesh, 9, ay, 8.1, 4.85, 0.55, 1.17, "#b7ad8e", 0, "#eee0b7");
  box(mesh, 9, ay + 0.55, 8.1, 0.68, 0.33, 1.16, "#c4b697");
  const dy = terrainHeight(-1, 15.45);
  prism(mesh, -1, dy, 15.45, 0.88, 0.58, 1.05, "#a8997d", 12);
  polygon(
    mesh,
    [
      [-1, dy + 0.61, 14.65],
      [-1, dy + 1.55, 15.45],
      [-1, dy + 0.61, 15.94],
    ],
    "#c88742",
  );
  patch(mesh, -1, dy + 0.6, 15.45, 0.85, 0.85, cream, 14);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    box(
      mesh,
      -1 + 0.76 * Math.sin(a),
      dy + 0.61,
      15.45 + 0.76 * Math.cos(a),
      0.05,
      0.035,
      0.18,
      wood,
      a,
    );
  }
  const ly = terrainHeight(5.1, 16);
  prism(mesh, 5.1, ly, 16, 1.35, 0.38, 1.2, "#867963", 10);
  let y = ly + 0.38;
  for (let i = 0; i < 5; i++) {
    prism(
      mesh,
      5.1,
      y,
      16,
      1.18 - i * 0.1,
      0.83,
      1.08 - i * 0.1,
      i % 2 ? "#c35843" : "#eee1c1",
      12,
    );
    y += 0.83;
  }
  prism(mesh, 5.1, y, 16, 1.06, 0.2, 1.06, timber, 12);
  prism(mesh, 5.1, y + 0.2, 16, 0.67, 0.83, 0.67, "#ebbd64", 8);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    box(
      mesh,
      5.1 + 0.68 * Math.cos(a),
      y + 0.18,
      16 + 0.68 * Math.sin(a),
      0.1,
      0.9,
      0.1,
      timber,
    );
  }
  prism(mesh, 5.1, y + 1, 16, 1.05, 0.7, 0.09, "#a34a3a", 12);
  box(mesh, 5.1, ly + 0.33, 14.91, 0.55, 0.99, 0.12, teal);
  const wy = terrainHeight(-12.9, -5.15) + 1.3;
  box(mesh, -12.9, wy - 1.3, -5.5, 0.38, 1.68, 0.55, timber);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      b = ((i + 1) * Math.PI) / 5;
    const p: Point = [-12.9 + Math.cos(a), wy + Math.sin(a), -5.15];
    beam(mesh, p, [-12.9 + Math.cos(b), wy + Math.sin(b), -5.15], 0.2, wood);
    if (i % 2 === 0) beam(mesh, p, [-12.9, wy, -5.15], 0.13, copper);
  }
  for (let i = 0; i < 3; i++)
    shell(mesh, -0.72 + i * 0.71, -7.4 + (i % 2) * 0.23, (i - 1) * 0.55);
  for (let i = 0; i < 18; i++) {
    const z = -3.8 + i * 0.45;
    box(
      mesh,
      -5,
      deckY(z) - 0.16,
      z,
      2.12,
      0.16,
      0.427,
      i % 3 ? wood : "#a47048",
    );
    for (const side of [-1, 1]) {
      const x = -5 + side * 1.12;
      if (i % 4 === 0 || i === 17)
        box(mesh, x, deckY(z) - 0.5, z, 0.12, 1.39, 0.12, timber);
      beam(
        mesh,
        [x, deckY(z) + 0.78, z],
        [x, deckY(z + 0.45) + 0.78, z + 0.45],
        0.075,
        "#c6a678",
      );
    }
  }
  piles.forEach((p, i) =>
    loft(
      mesh,
      ring(p.x, -0.35, p.z, p.r + 0.2, p.r + 0.1, 7, i),
      ring(p.x, stoneTop(i), p.z, p.r, p.r, 7, i),
      "#798980",
      "#c8c6a4",
    ),
  );
  for (let i = 0; i < 85; i++) {
    const x = noise(i, 7) * 34 - 17,
      z = noise(i, 83) * 36 - 18,
      y = terrainHeight(x, z);
    if (y < 0.1 || finds.some((t) => Math.hypot(t.x - x, t.z - z) < 2.7))
      continue;
    if (y > 1.9 && i % 3) {
      for (let d = 0; d < 3; d++)
        polygon(
          mesh,
          [
            [x + d * 0.13, y, z],
            [x + 0.18 + d * 0.13, y + 0.35 + noise(i, d) * 0.26, z + 0.12],
            [x + 0.23 + d * 0.13, y, z + 0.1],
          ],
          d % 2 ? "#7c954e" : "#9ea756",
        );
    } else
      patch(
        mesh,
        x,
        y + 0.03,
        z,
        0.16 + noise(i, 8) * 0.11,
        0.09,
        i % 2 ? "#d4b078" : "#c7aa82",
        5,
      );
  }
}
function cottage(
  mesh: Mesh,
  x: number,
  z: number,
  w: number,
  h: number,
  cloth: string,
) {
  const d = w * 0.82,
    y = terrainHeight(x, z);
  box(mesh, x, y - 0.22, z, w, h + 0.22, d, "#d8ccab", 0, "#f0dfb4");
  box(mesh, x, y + h, z, w + 0.16, 0.21, d + 0.16, "#ba986f", 0, "#e2c99c");
  box(
    mesh,
    x - w * 0.19,
    y + 0.03,
    z - d * 0.505,
    0.43,
    h * 0.64,
    0.06,
    "#49706a",
  );
  for (const side of [-1, 1]) {
    box(
      mesh,
      x + side * w * 0.32,
      y + h * 0.58,
      z - d * 0.51,
      0.29,
      0.38,
      0.07,
      "#487879",
    );
    box(
      mesh,
      x + side * w * 0.32,
      y + h * 0.56,
      z - d * 0.53,
      0.055,
      0.36,
      0.04,
      "#c9b783",
    );
    box(
      mesh,
      x + side * w * 0.32,
      y + h * 0.56,
      z - d * 0.53,
      0.27,
      0.052,
      0.04,
      "#c9b783",
    );
  }
  for (let i = 0; i < 6; i++) {
    const left = x - w * 0.48 + w * 0.16 * i,
      right = left + w * 0.16;
    polygon(
      mesh,
      [
        [left, y + h * 0.83, z - d * 0.52],
        [right, y + h * 0.83, z - d * 0.52],
        [right, y + h * 0.62, z - d * 0.52 - 0.65],
        [left, y + h * 0.62, z - d * 0.52 - 0.65],
      ],
      i % 2 ? cloth : "#efdfb1",
    );
  }
}

function coveDetails(mesh: Mesh) {
  for (const c of cottages) cottage(mesh, c.x, c.z, c.w, c.h, c.cloth);
  for (let i = 0; i < 4; i++) {
    const x = -6.5 + i * 0.96,
      z = 12.2,
      y = terrainHeight(x, z);
    box(mesh, x, y, z, 0.91, 0.44, 0.35, "#baaa88", 0, "#e6cf9d");
    if (i % 2 === 0)
      box(mesh, x + 0.12, y + 0.44, z, 0.68, 0.23, 0.33, "#c7b793");
  }
  for (const [x, z] of [
    [-3, -11.4],
    [-4.05, -12.4],
    [8.75, -9.65],
    [5.7, 12.7],
    [-3.2, 11.9],
  ]) {
    const y = terrainHeight(x, z);
    prism(mesh, x, y, z, 0.34, 0.72, 0.35, "#9d7149", 10);
    prism(mesh, x, y + 0.15, z, 0.35, 0.074, 0.35, "#5c6860", 10);
    prism(mesh, x, y + 0.55, z, 0.354, 0.067, 0.354, "#5c6860", 10);
  }
  for (const [x, z, k] of [
    [-9, 4.6, 1.2],
    [12.7, 0.1, 1.2],
    [7.7, 15.2, 0.9],
    [-7.8, -11.3, 0.9],
    [-12.6, 3.3, 1.1],
    [-2, 16.8, 1],
    [13, -2.6, 1.4],
  ]) {
    const y = terrainHeight(x, z);
    for (let i = 0; i < 4; i++) {
      const a = i * 2.4,
        dx = Math.cos(a) * 0.55 * k,
        dz = Math.sin(a) * 0.46 * k;
      const base = ring(x + dx, y - 0.16, z + dz, 0.55 * k, 0.48 * k, 6, a),
        crown = ring(
          x + dx + 0.12,
          y + (0.25 + noise(i, x) * 0.51) * k,
          z + dz,
          0.33 * k,
          0.28 * k,
          6,
          a,
        );
      loft(
        mesh,
        base,
        crown,
        i % 2 ? "#a59d88" : "#b6a389",
        i % 2 ? "#c9bea4" : "#dac5a5",
      );
    }
  }
  // Short tufts, tiny coastal flowers and broken fans grow in groups along the banks.
  for (let i = 0; i < 22; i++) {
    const x = -14 + noise(i, 91) * 28,
      z = -13 + noise(i, 41) * 28,
      y = terrainHeight(x, z);
    if (y < 0.6 || finds.some((t) => Math.hypot(x - t.x, z - t.z) < 1.6))
      continue;
    for (let blade = 0; blade < 7; blade++) {
      const a = blade * 2.399 + noise(i, 9),
        dx = Math.sin(a),
        dz = Math.cos(a),
        len = 0.36 + noise(i, blade) * 0.44;
      const root: Point = [x, y, z],
        mid: Point = [x + dx * len * 0.45, y + len * 0.47, z + dz * len * 0.45],
        tip: Point = [x + dx * len, y + len * 0.62, z + dz * len];
      polygon(
        mesh,
        [root, [mid[0] + dz * 0.12, mid[1], mid[2] - dx * 0.12], tip, mid],
        blade % 2 ? "#56996e" : "#76a064",
      );
      polygon(
        mesh,
        [root, mid, tip, [mid[0] - dz * 0.12, mid[1], mid[2] + dx * 0.12]],
        "#4f8866",
      );
    }
    if (i % 3 === 0)
      prism(mesh, x + 0.08, y + 0.48, z, 0.075, 0.12, 0.09, "#d88469", 5);
  }
  for (let i = 0; i < 32; i++) {
    const a = i * 2.39996,
      r = 1.025 + noise(i, 5) * 0.045,
      x = 17.8 * r * Math.cos(a),
      z = 0.2 + 19.9 * r * Math.sin(a);
    if (terrainHeight(x, z) > -0.16) continue;
    patch(mesh, x, -0.064, z, 0.42 + noise(i, 7) * 0.46, 0.074, "#a1dbcb", 6);
  }
}
export function islandMesh() {
  const mesh: Mesh = [];
  terrainMesh(mesh);
  landmarks(mesh);
  coveDetails(mesh);
  return new Float32Array(mesh);
}
function fox(mesh: Mesh, s: Hunt) {
  const local: Mesh = [],
    step = Math.sin(s.stride),
    walking = Math.min(1, Math.hypot(s.vx, s.vz) / 3);
  const swing = s.dig > 0 ? Math.sin((s.dig / 0.56) * Math.PI) : 0;
  const y = s.y + 0.04 + (s.grounded ? Math.abs(step) * 0.036 * walking : 0);
  loft(
    local,
    ring(0, 0.4, 0, 0.324, 0.27, 7),
    ring(0, 0.87, 0, 0.328, 0.236, 7),
    teal,
    "#5b9b8b",
  );
  loft(
    local,
    ring(0, 0.37, 0, 0.27, 0.195, 7),
    ring(0, 0.48, 0, 0.327, 0.25, 7),
    "#3a6660",
  );
  polygon(
    local,
    [
      [-0.19, 0.84, -0.23],
      [-0.06, 0.86, -0.26],
      [-0.24, 0.55, -0.34],
      [-0.31, 0.54, -0.29],
    ],
    "#db9d48",
  );
  beam(local, [0.27, 0.86, -0.11], [-0.23, 0.52, -0.22], 0.062, "#a77c4d");
  for (const side of [-1, 1]) {
    const leg = step * walking * side * 0.21;
    beam(
      local,
      [0.16 * side, 0.44, 0],
      [0.17 * side, 0.07, leg],
      0.17,
      "#915536",
    );
    box(local, 0.17 * side, 0.03, leg + 0.05, 0.21, 0.12, 0.29, timber);
  }
  box(local, 0, 0.89, 0, 0.58, 0.13, 0.47, "#f3b749");
  const jaw = ring(0, 1.025, 0.055, 0.25, 0.205, 8, Math.PI / 8),
    cheek = ring(0, 1.22, 0.045, 0.372, 0.28, 8, Math.PI / 8),
    crown = ring(0, 1.45, 0.015, 0.285, 0.219, 8, Math.PI / 8);
  loft(local, jaw, cheek, "#de9356");
  loft(local, cheek, crown, "#c87843", "#dc9154");
  polygon(
    local,
    [
      [-0.32, 1.15, 0.07],
      [-0.27, 1.18, 0.235],
      [-0.125, 1.08, 0.29],
      [-0.24, 1.065, 0.16],
    ],
    "#efc799",
  );
  polygon(
    local,
    [
      [0.32, 1.15, 0.07],
      [0.27, 1.18, 0.235],
      [0.125, 1.08, 0.29],
      [0.24, 1.065, 0.16],
    ],
    "#efc799",
  );

  for (const side of [-1, 1]) {
    const x = side * 0.21;
    polygon(
      local,
      [
        [x - 0.13, 1.44, 0.13],
        [x + 0.13, 1.44, 0.13],
        [x + 0.12 * side, 1.79, 0.01],
      ],
      "#b96639",
    );
    polygon(
      local,
      [
        [x - 0.13, 1.44, -0.12],
        [x + 0.13, 1.44, -0.12],
        [x + 0.12 * side, 1.79, 0.01],
      ],
      "#bd7044",
    );
    polygon(
      local,
      [
        [x - 0.13, 1.44, -0.12],
        [x - 0.13, 1.44, 0.13],
        [x + 0.12 * side, 1.79, 0.01],
      ],
      "#e28a4b",
    );
    polygon(
      local,
      [
        [x + 0.13, 1.44, -0.12],
        [x + 0.13, 1.44, 0.13],
        [x + 0.12 * side, 1.79, 0.01],
      ],
      "#e28a4b",
    );
    box(local, side * 0.19, 1.2, 0.277, 0.084, 0.095, 0.035, "#262e2d");
    const arm = (side === 1 ? -swing * 0.45 : 0) - step * walking * side * 0.14;
    beam(
      local,
      [side * 0.34, 0.84, 0],
      [side * 0.38, 0.53 + swing * 0.09, arm],
      0.17,
      "#bb713f",
    );
  }
  box(local, 0, 1.04, 0.3, 0.38, 0.14, 0.22, cream);
  box(local, 0, 1.12, 0.42, 0.14, 0.07, 0.08, "#302f2e");
  beam(local, [0, 0.49, -0.18], [0.11, 0.65, -0.62], 0.25, "#b76a3f");
  beam(local, [0.11, 0.65, -0.62], [0.15, 0.76, -0.81], 0.19, cream);
  box(local, -0.21, 0.49, -0.17, 0.28, 0.32, 0.27, "#b58a4d");
  box(local, -0.21, 0.67, -0.311, 0.29, 0.091, 0.04, "#a66e3f");
  box(local, -0.21, 0.61, -0.334, 0.052, 0.085, 0.025, "#e6b957");
  beam(
    local,
    [0.39, 0.39, 0.13 - swing * 0.58],
    [0.39, 1.06, -0.37 + swing * 1.03],
    0.073,
    "#b98b52",
  );
  box(local, 0.39, 1.01, -0.37 + swing * 1.03, 0.23, 0.25, 0.09, "#90acaa");
  const si = Math.sin(s.facing),
    co = Math.cos(s.facing);
  for (let i = 0; i < local.length; i += 6) {
    const x = local[i],
      z = local[i + 2];
    mesh.push(
      s.x + x * co + z * si,
      y + local[i + 1],
      s.z + z * co - x * si,
      local[i + 3],
      local[i + 4],
      local[i + 5],
    );
  }
}
function chest(mesh: Mesh, x: number, z: number, open: number) {
  const y = footing(x, z);
  box(mesh, x, y + 0.03, z, 0.89, 0.43, 0.65, wood, 0, "#613d2d");
  for (const side of [-1, 1])
    box(mesh, x + side * 0.31, y + 0.05, z, 0.084, 0.42, 0.67, "#e2af53");
  const angle = -open * 1.57;
  const at = (dx: number, dy: number, dz: number): Point => [
    x + dx,
    y + 0.49 + dy * Math.cos(angle) + dz * Math.sin(angle),
    z + 0.32 + dz * Math.cos(angle) - dy * Math.sin(angle),
  ];
  const profile = [
    [-0.64, 0],
    [-0.56, 0.135],
    [-0.39, 0.21],
    [-0.24, 0.21],
    [-0.075, 0.135],
    [0, 0],
  ];
  for (const side of [-1, 1])
    polygon(
      mesh,
      profile.map(([dz, dy]) => at(side * 0.455, dy, dz)),
      "#945e36",
    );
  for (let i = 1; i < profile.length; i++) {
    const [z0, h0] = profile[i - 1],
      [z1, h1] = profile[i];
    for (const [left, right, paint] of [
      [-0.455, -0.352, wood],
      [-0.352, -0.27, "#d5a24a"],
      [-0.27, 0.27, "#ae7340"],
      [0.27, 0.352, "#d5a24a"],
      [0.352, 0.455, wood],
    ] as const) {
      polygon(
        mesh,
        [
          at(left, h0, z0),
          at(right, h0, z0),
          at(right, h1, z1),
          at(left, h1, z1),
        ],
        paint,
      );
    }
  }
  polygon(
    mesh,
    [
      at(-0.455, 0, -0.64),
      at(0.455, 0, -0.64),
      at(0.455, 0, 0),
      at(-0.455, 0, 0),
    ],
    "#6e4e35",
  );
  for (let i = 0; i < 3; i++)
    prism(
      mesh,
      x - 0.25 + i * 0.23,
      y + 0.446,
      z,
      0.09,
      0.05,
      0.09,
      "#ffce65",
      8,
    );
}
export function openedChests(count: number) {
  const mesh: Mesh = [];
  for (const t of finds.slice(0, count)) chest(mesh, t.x, t.z, 1);
  return new Float32Array(mesh);
}
export function movingIsland(s: Hunt) {
  const mesh: Mesh = [];
  fox(mesh, s);
  patch(
    mesh,
    s.x,
    Math.max(-0.065, footing(s.x, s.z)) + 0.022,
    s.z,
    0.35,
    0.26,
    "#9a916a",
  );
  if (s.lastFound >= 0 && s.time - s.foundTime < 0.5) {
    const t = finds[s.lastFound];
    chest(mesh, t.x, t.z, (s.time - s.foundTime) * 2);
  }
  const target = finds[s.count];
  if (target && Math.hypot(s.x - target.x, s.z - target.z) < 5) {
    const y = footing(target.x, target.z) + 0.07;
    for (const side of [-1, 1])
      beam(
        mesh,
        [target.x - 0.35, y, target.z - 0.28 * side],
        [target.x + 0.35, y, target.z + 0.28 * side],
        0.105,
        "#ac643a",
      );
  }
  const since = s.time - s.foundTime;
  if (s.lastFound >= 0 && since < 1.85) {
    const t = finds[s.lastFound],
      y = footing(t.x, t.z) + 1.1 + Math.sin((since / 1.85) * Math.PI) * 0.52;
    prism(mesh, t.x, y, t.z, 0.22, 0.22, 0.13, "#ffd76b", 6, s.time * 3);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + s.time * 0.4,
        r = 0.23 + since * 0.52;
      const px = t.x + Math.sin(a) * r,
        pz = t.z + Math.cos(a) * r;
      prism(
        mesh,
        px,
        y + Math.sin(since * 3 + i) * 0.17,
        pz,
        0.055,
        0.11,
        0,
        "#ffdc85",
        4,
      );
    }
  }
  if (s.dig > 0.04 && s.dig < 0.44) {
    const f = (0.44 - s.dig) / 0.4;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      box(
        mesh,
        s.lastDigX + Math.sin(a) * f * 0.77,
        footing(s.lastDigX, s.lastDigZ) + Math.sin(f * Math.PI) * 0.57,
        s.lastDigZ + Math.cos(a) * f * 0.77,
        0.1,
        0.09,
        0.09,
        "#c5a26c",
        a,
      );
    }
  }
  for (let i = 0; i < 11; i++) {
    const x = -14 + i * 2.8,
      z = creek(x) + Math.sin(s.time * 0.8 + i) * 0.34;
    if (terrainHeight(x, z) < -0.1)
      patch(
        mesh,
        x,
        -0.065,
        z,
        0.29 + 0.07 * Math.sin(s.time + i),
        0.05,
        "#a4e7d6",
        5,
      );
  }
  for (let i = 0; i < 3; i++) {
    const a = s.time * 0.16 + i * 1.8,
      x = Math.sin(a) * 10 + i * 2 - 2,
      z = Math.cos(a) * 8 + 10,
      y = 6.7 + i * 0.7;
    const lift = 0.17 + 0.19 * Math.sin(s.time * 4 + i);
    for (const side of [-1, 1])
      polygon(
        mesh,
        [
          [x, y, z],
          [x + side * 0.66, y + lift, z - 0.1],
          [x + side * 0.24, y + 0.04, z + 0.18],
        ],
        cream,
      );
  }
  return new Float32Array(mesh);
}
