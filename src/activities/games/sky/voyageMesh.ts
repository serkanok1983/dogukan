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
import type { SkyWorld, Stage, Vec3 } from "./world";

const ink = "#263947";
const cream = "#fff1c8";
const circle = 2 * Math.PI;

export function turtle(mesh: Mesh, t: number) {
  const nod = Math.sin(t * 1.7) * 0.035;
  oval(mesh, 0, 0.56, -0.2, 0.62, 0.43, 0.73, "#8e709e");
  oval(mesh, 0, 0.49, -0.18, 0.65, 0.12, 0.74, "#e4c48e");
  const plates = [
    [0, 0.99, -0.23, 0.22, 0.27],
    [-0.34, 0.88, -0.23, 0.16, 0.22],
    [0.34, 0.88, -0.23, 0.16, 0.22],
    [0, 0.9, 0.17, 0.18, 0.17],
    [0, 0.88, -0.62, 0.19, 0.16],
  ];
  for (const [x, y, z, w, d] of plates)
    patch(mesh, x, y, z, w, d, "#bb9bc8", 6);
  const glass: Face = (u, v) => [u, 1.008 + 0.04 * v, -0.23 + v];
  star(mesh, glass, 0.27, "#bde7e8");
  for (const s of [-1, 1]) {
    const swish = 0.1 * Math.sin(t * 1.8 + s * 0.5);
    loft(
      mesh,
      ring(s * 0.83, 0.14, 0.3 + swish, 0.065, 0.2, 6),
      ring(s * 0.46, 0.3, 0.12, 0.22, 0.29, 6),
      "#76ad98",
      "#99cdb1",
    );
    oval(mesh, s * 0.47, 0.15, -0.66, 0.15, 0.09, 0.22, "#75a78e");
  }
  oval(mesh, 0, 0.63 + nod, 0.43, 0.31, 0.26, 0.31, "#88ba96");
  oval(mesh, 0, 0.75 + nod, 0.6, 0.35, 0.28, 0.3, "#a3ceac");
  oval(mesh, 0, 0.7 + nod, 0.82, 0.25, 0.14, 0.15, "#b5d9af");
  for (const s of [-1, 1]) {
    oval(mesh, s * 0.215, 0.83 + nod, 0.806, 0.08, 0.1, 0.055, cream);
    oval(mesh, s * 0.215, 0.84 + nod, 0.85, 0.05, 0.065, 0.026, ink);
    box(mesh, s * 0.092, 0.72 + nod, 0.961, 0.032, 0.026, 0.022, "#526b62");
  }
}

export function goat(mesh: Mesh, t: number) {
  const nod = 0.022 * Math.sin(t * 1.8);
  for (const s of [-1, 1])
    for (const z of [-0.31, 0.3]) {
      box(mesh, s * 0.24, 0.11, z, 0.14, 0.4, 0.15, "#bba58a");
      box(mesh, s * 0.24, 0.02, z + 0.025, 0.17, 0.14, 0.21, "#5b514e");
    }
  oval(mesh, 0, 0.67, -0.04, 0.42, 0.34, 0.53, "#bdad95");
  oval(mesh, 0, 0.86, 0.24, 0.3, 0.36, 0.27, "#d7c6a5");
  oval(mesh, 0, 1.18 + nod, 0.33, 0.36, 0.3, 0.29, "#d7c7a7");
  oval(mesh, 0, 1.11 + nod, 0.56, 0.23, 0.14, 0.19, "#e8d6b0");
  box(mesh, 0, 1.13 + nod, 0.707, 0.17, 0.075, 0.046, "#75655f");
  prism(mesh, 0, 0.77 + nod, 0.52, 0.035, 0.28, 0.15, "#eee2c3", 5);
  for (const s of [-1, 1]) {
    beam(
      mesh,
      [s * 0.24, 1.25 + nod, 0.32],
      [s * 0.51, 1.33 + nod, 0.21],
      0.13,
      "#baa994",
    );
    oval(mesh, s * 0.22, 1.27 + nod, 0.535, 0.06, 0.06, 0.043, ink);
    const base: Point = [s * 0.22, 1.39 + nod, 0.29],
      brow: Point = [s * 0.39, 1.71 + nod, 0.26],
      arch: Point = [s * 0.43, 1.86 + nod, 0.02],
      tip: Point = [s * 0.37, 1.63 + nod, -0.26];
    beam(mesh, base, brow, 0.15, "#9d7956");
    beam(mesh, brow, arch, 0.13, "#b18c64");
    beam(mesh, arch, tip, 0.095, "#caa477");
    beam(mesh, tip, [s * 0.31, 1.55 + nod, -0.3], 0.055, "#e4c79b");
  }
  beam(mesh, [0, 0.78, -0.4], [0, 0.88, -0.62], 0.13, "#d6c3a0");
}

export function polarFox(mesh: Mesh, t: number) {
  const nod = 0.018 * Math.sin(t * 2.1);
  const tail = 0.11 * Math.sin(t * 1.5);
  oval(mesh, 0.37 + tail, 0.43, -0.42, 0.29, 0.27, 0.42, "#d3dcea");
  oval(mesh, 0.6 + tail, 0.61, -0.62, 0.22, 0.26, 0.26, "#f2f2ef");
  for (const s of [-1, 1])
    oval(mesh, s * 0.25, 0.15, 0.24, 0.14, 0.13, 0.23, "#aebfd1");
  oval(mesh, 0, 0.52, 0, 0.4, 0.39, 0.35, "#e6e7e7");
  prism(mesh, 0, 0.78, 0, 0.33, 0.12, 0.3, "#5877a0", 7);
  polygon(
    mesh,
    [
      [-0.24, 0.84, 0.24],
      [0.08, 0.84, 0.3],
      [-0.13, 0.56, 0.33],
    ],
    "#7897c0",
  );
  oval(mesh, 0, 1.04 + nod, 0.04, 0.46, 0.32, 0.32, "#ecece6");
  for (const s of [-1, 1]) {
    const edge: Point = [s * 0.43, 1.22 + nod, 0.13],
      inside: Point = [s * 0.15, 1.24 + nod, 0.15],
      peak: Point = [s * 0.37, 1.6 + nod, 0.03];
    polygon(mesh, [edge, inside, peak], "#dbe2e3");
    polygon(mesh, [edge, peak, [s * 0.42, 1.24 + nod, -0.14]], "#a4b7ca");
    polygon(
      mesh,
      [
        [s * 0.38, 1.29 + nod, 0.133],
        [s * 0.24, 1.29 + nod, 0.14],
        [s * 0.35, 1.49 + nod, 0.065],
      ],
      "#73869e",
    );
    oval(mesh, s * 0.21, 1.1 + nod, 0.31, 0.055, 0.065, 0.037, ink);
  }
  oval(mesh, 0, 0.99 + nod, 0.3, 0.23, 0.13, 0.21, "#f4f1df");
  oval(mesh, 0, 1.02 + nod, 0.496, 0.085, 0.055, 0.046, ink);
}

export function buoy(
  mesh: Mesh,
  mark: Vec3,
  direction: "left" | "right",
  done: boolean,
  ready: boolean,
  time: number,
) {
  const { x, y, z } = mark,
    bob = 0.045 * Math.sin(time * 1.65 + z),
    base = y + 0.23 + bob;
  const stripe = done ? "#37aaa3" : ready ? "#ed7966" : "#a76c67";
  prism(mesh, x, base, z, 0.34, 0.23, 0.53, stripe, 8);
  prism(mesh, x, base + 0.23, z, 0.53, 0.17, 0.48, cream, 8);
  prism(mesh, x, base + 0.4, z, 0.48, 0.27, 0.24, stripe, 8);
  prism(mesh, x, base + 0.66, z, 0.11, 0.35, 0.1, "#56686a", 7);
  const cy = base + 1.08,
    s = direction === "left" ? -1 : 1;
  box(mesh, x, cy - 0.22, z, 0.98, 0.43, 0.13, "#31505d");
  const face: Face = (u, v) => [x + s * u, cy + v, z - 0.078];
  polygon(
    mesh,
    [
      face(-0.35, -0.064),
      face(0.09, -0.064),
      face(0.09, 0.064),
      face(-0.35, 0.064),
    ],
    cream,
  );
  polygon(mesh, [face(0.03, -0.17), face(0.34, 0), face(0.03, 0.17)], cream);
  prism(
    mesh,
    x,
    cy + 0.21,
    z,
    0.1,
    0.13,
    0.1,
    done ? "#b2ffe7" : ready ? "#ffdb77" : "#69858b",
    7,
  );
}

const pipPositions = {
  one: [[0, 0]],
  two: [
    [-0.23, 0],
    [0.23, 0],
  ],
  three: [
    [-0.26, -0.12],
    [0.26, -0.12],
    [0, 0.24],
  ],
} as const;

export function drum(
  mesh: Mesh,
  mark: Vec3,
  symbol: keyof typeof pipPositions,
  done: boolean,
  ready: boolean,
) {
  const { x, y, z } = mark;
  const face: Face = (u, v) => [x + u, y + 1.02 + v * 0.43, z + v * 0.9];
  const hoop = (r: number, height: number): Point[] =>
    Array.from({ length: 12 }, (_, i) => {
      const p = face(
        Math.cos((i * circle) / 12) * r,
        Math.sin((i * circle) / 12) * r,
      );
      return [p[0], p[1] + height, p[2]];
    });
  const foot = ring(x, y + 0.18, z, 0.49, 0.47, 12);
  const waist = hoop(0.64, -0.24),
    rim = hoop(0.68, -0.06),
    head = hoop(0.68, 0);
  loft(mesh, foot, waist, done ? "#438b85" : "#995f49");
  loft(mesh, waist, rim, done ? "#4aada1" : "#ac7155");
  for (let i = 0; i < 12; i += 2) {
    beam(mesh, foot[i], rim[(i + 1) % 12], 0.048, "#e3bc88");
    beam(mesh, rim[(i + 1) % 12], foot[(i + 2) % 12], 0.048, "#e3bc88");
  }
  loft(
    mesh,
    rim,
    head,
    done ? "#94e4c9" : "#d8ac72",
    done ? "#365d61" : "#3e4c63",
  );
  for (const [u, v] of pipPositions[symbol]) {
    const lower: Face = (a, b) => face(u + a, v + b);
    const raised: Face = (a, b) => {
      const p = lower(a, b);
      return [p[0], p[1] + 0.045, p[2] - 0.024];
    };
    const r = 0.14,
      n = 8;
    const circleAt = (at: Face) =>
      Array.from({ length: n }, (_, i) =>
        at(r * Math.cos((i * circle) / n), r * Math.sin((i * circle) / n)),
      );
    loft(
      mesh,
      circleAt(lower),
      circleAt(raised),
      "#ad8466",
      done ? "#b4f3d9" : ready ? "#fff1b7" : "#dee2da",
    );
  }
}

export function starGong(
  mesh: Mesh,
  mark: Vec3,
  done: boolean,
  ready: boolean,
  time: number,
) {
  const { x, y, z } = mark;
  for (const s of [-1, 1])
    beam(
      mesh,
      [x + s * 0.75, y + 0.14, z + 0.17],
      [x + s * 0.65, y + 1.98, z + 0.16],
      0.13,
      "#627d9e",
    );
  box(mesh, x, y + 1.94, z + 0.16, 1.55, 0.14, 0.19, "#a0b6c9");
  for (const s of [-1, 1])
    beam(
      mesh,
      [x + s * 0.28, y + 2.01, z + 0.16],
      [x + s * 0.27, y + 1.74, z],
      0.045,
      cream,
    );
  const sway = done ? 0.03 * Math.sin(time * 2.2) : 0;
  const face =
    (depth: number): Face =>
    (u, v) => [x + u, y + 1.13 + v, z + depth + sway * v];
  disk(
    mesh,
    face(0),
    0.69,
    done ? "#71cbb9" : ready ? "#d7ad5f" : "#8d97ab",
    14,
  );
  disk(mesh, face(-0.017), 0.6, done ? "#387b7e" : "#384967", 14);
  star(
    mesh,
    face(-0.034),
    0.49,
    done ? "#b6f6dd" : ready ? "#ffdf8b" : "#bec9d7",
  );
}

function star(mesh: Mesh, face: Face, radius: number, color: string) {
  for (let k = 0; k < 10; k++) {
    const a = Math.PI / 2 + (k * circle) / 10,
      b = a + circle / 10;
    const r = radius * (k % 2 ? 0.44 : 1),
      next = radius * (k % 2 ? 1 : 0.44);
    polygon(
      mesh,
      [
        face(0, 0),
        face(r * Math.cos(a), r * Math.sin(a)),
        face(next * Math.cos(b), next * Math.sin(b)),
      ],
      color,
    );
  }
}

export function coralFan(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  h: number,
  color: string,
) {
  const pt = (u: number, v: number, d: number): Point => [
    x + u * h,
    y + v * h,
    z + d * h,
  ];
  beam(mesh, pt(0, 0, 0), pt(-0.03, 0.69, 0), 0.14 * h, color);
  beam(mesh, pt(-0.03, 0.63, 0), pt(0.09, 0.95, 0.04), 0.1 * h, color);
  for (const s of [-1, 1]) {
    beam(mesh, pt(0, 0.28, 0), pt(s * 0.32, 0.52, -0.025), 0.12 * h, color);
    beam(
      mesh,
      pt(s * 0.32, 0.52, -0.025),
      pt(s * 0.39, 0.85, 0.02),
      0.085 * h,
      color,
    );
    beam(
      mesh,
      pt(s * 0.3, 0.53, -0.025),
      pt(s * 0.51, 0.65, -0.03),
      0.064 * h,
      color,
    );
  }
}

const tower = { x: 9, z: 53 };
export function voyageLandmark(mesh: Mesh, stage: Stage) {
  if (stage.biome === "reef") {
    for (const [x, z, h, c] of [
      [-8, 37, 6.2, "#d88273"],
      [6, 46, 9.2, "#c37178"],
      [12, 50, 6, "#b08aa5"],
    ] as const) {
      loft(
        mesh,
        ring(x, -4, z, 0.85, 1.1, 7),
        ring(x, 0.5, z, 2.75, 2.15, 7),
        "#7a9990",
        "#c4c196",
      );
      coralFan(mesh, x, 0.4, z, h, c);
    }
  } else if (stage.biome === "basalt") {
    for (let i = 0; i < 9; i++) {
      const x = 7.3 + (i - 4) * 1.22,
        z = 51 + 0.55 * Math.abs(i - 4),
        h = [3.5, 4.8, 6.4, 5.6, 8.8, 9.6, 7.9, 5.1, 3.8][i];
      prism(
        mesh,
        x,
        -4,
        z,
        0.91,
        h + 4,
        0.88,
        i % 2 ? "#5e6068" : "#777275",
        6,
      );
      prism(mesh, x, h - 0.26, z, 0.9, 0.26, 0.9, "#aa8c7a", 6);
    }
  } else if (stage.biome === "aurora") {
    const { x, z } = tower;
    loft(
      mesh,
      ring(x, -5, z, 1.8, 2.0, 7),
      ring(x, 0.45, z, 4.9, 3.4, 7),
      "#6a83a2",
      "#bdcdd4",
    );
    prism(mesh, x, 0.45, z, 2.15, 1.0, 1.7, "#8093a2", 8);
    prism(mesh, x, 1.45, z, 1.47, 2.15, 1.22, "#cbd2cf", 8);
    prism(mesh, x, 3.6, z, 1.23, 1.43, 1.1, "#697fa0", 8);
    prism(mesh, x, 5.03, z, 1.1, 1.72, 0.92, "#d3d8d1", 8);
    prism(mesh, x, 6.75, z, 1.35, 0.4, 1.3, "#66768b", 8);
    for (const s of [-1, 1])
      for (const d of [-1, 1])
        box(
          mesh,
          x + s * 0.59,
          7.15,
          z + d * 0.59,
          0.11,
          1.46,
          0.11,
          "#687d91",
        );
    prism(mesh, x, 8.61, z, 1.21, 0.89, 0.25, "#697b9a", 8);
    prism(mesh, x, 9.49, z, 0.12, 0.42, 0, "#c1cbd3", 6);
  }
}

export function skiff(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  scale: number,
  sail: string,
  heading: number,
) {
  const p = (u: number, v: number, d: number): Point => [
    x + scale * (Math.cos(heading) * u + Math.sin(heading) * d),
    y + scale * v,
    z + scale * (Math.cos(heading) * d - Math.sin(heading) * u),
  ];
  const profile = [
    [-1.22, 0],
    [-0.8, 0.48],
    [0.6, 0.48],
    [1.45, 0],
    [0.6, -0.48],
    [-0.8, -0.48],
  ];
  loft(
    mesh,
    profile.map(([u, d]) => p(u * 0.68, -0.28, d * 0.75)),
    profile.map(([u, d]) => p(u, 0.14, d)),
    "#855e52",
    "#cfa77d",
  );
  beam(mesh, p(-0.11, 0.12, 0), p(-0.11, 1.62, 0), 0.075 * scale, "#725950");
  polygon(
    mesh,
    [p(-0.07, 1.58, 0), p(0.95, 0.43, -0.06), p(-0.07, 0.35, -0.08)],
    sail,
  );
}
export function voyageSignals(
  mesh: Mesh,
  world: SkyWorld,
  active: number,
  time: number,
) {
  if (world.stage.biome === "reef") {
    const course = [
      [10.8, 22],
      [7.8, 26],
      [12.3, 31],
      [7.7, 39],
    ];
    const [x, z] = course[active] ?? course[0];
    skiff(
      mesh,
      x,
      -0.85 + Math.sin(time * 1.25) * 0.12,
      z,
      1.5,
      "#eac691",
      active === 2 ? 0.35 : -0.25,
    );
    for (let i = 0; i < active; i++) {
      const x = 6 + (i - 1) * 1.65 + Math.sin(time * 0.6 + i) * 0.45,
        y = 2.45 + i * 0.4,
        z = 42.6;
      oval(mesh, x, y, z, 0.48, 0.2, 0.18, "#f1cc88");
      polygon(
        mesh,
        [
          [x - 0.38, y, z],
          [x - 0.77, y + 0.21, z],
          [x - 0.77, y - 0.22, z],
        ],
        "#eaac84",
      );
    }
  } else if (world.stage.biome === "basalt") {
    for (let i = 0; i < active; i++) {
      const x = 7.3 + (i - 1) * 1.22,
        z = 51 + 0.55 * Math.abs(i - 1),
        y = [5.6, 8.8, 9.6][i];
      prism(mesh, x, y - 0.9, z, 0.91, 0.42, 0.91, "#efb674", 6);
    }
  } else if (world.stage.biome === "aurora") {
    const { x, z } = tower;
    const returnTrip =
      active === 3
        ? world.won
          ? 1
          : 0.35 + (0.6 * world.built) / world.stage.bridge.length
        : 0;
    for (let i = 0; i < 3; i++) {
      const departX = [-13, -7.5, 13][i],
        berthX = [-7.7, -4.7, 2.1][i];
      const advance = Math.max(0, Math.min(1, returnTrip * 1.3 - i * 0.15));
      const bx = departX + (berthX - departX) * advance;
      const bz = 64 + i * 3 - (7 + i * 2) * advance;
      skiff(
        mesh,
        bx,
        1.22 + 0.11 * Math.sin(time * 1.2 + i),
        bz,
        1.36,
        ["#d6c8aa", "#a9ced1", "#ccb9d1"][i],
        i === 2 ? 0.52 : -0.44,
      );
    }
    prism(
      mesh,
      x,
      7.22,
      z,
      0.8,
      1.26,
      0.8,
      ["#536982", "#74949f", "#b7c4a2", "#ffe8a5"][active] ?? cream,
      8,
    );
    if (active === 3) {
      const a = time * 0.22,
        dx = Math.cos(a),
        dz = Math.sin(a);
      polygon(
        mesh,
        [
          [x, 7.83, z],
          [x + 6 * dx, 7.4, z + 6 * dz],
          [x + 6 * dx, 8.28, z + 6 * dz],
        ],
        "#eed7a5",
      );
    }
  }
}
