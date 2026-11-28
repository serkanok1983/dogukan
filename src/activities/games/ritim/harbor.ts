import { PADS, PASSAGES, type Lane, type Voyage } from "./chart";

type Ink = CanvasRenderingContext2D;
type Point = readonly [number, number];
const nights = [
  ["#171936", "#b75965", "#ffb873", "#603b51"],
  ["#112843", "#336c84", "#b8f0d2", "#254851"],
  ["#1f1a40", "#674e89", "#ffd09a", "#4c3a61"],
  ["#132d47", "#287575", "#ffc985", "#24505d"],
  ["#37214c", "#b26069", "#ffe598", "#594c66"],
];

function polygon(c: Ink, points: Point[], fill: string) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
function line(
  c: Ink,
  x: number,
  y: number,
  x2: number,
  y2: number,
  color: string,
  width: number,
) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x2, y2);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function oval(
  c: Ink,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  c.fillStyle = color;
  c.fill();
}
function laneX(w: number, lane: number, depth: number) {
  return w * (0.5 + (lane - 1) * (0.036 + depth * 0.305));
}
function laneY(h: number, depth: number) {
  return h * (0.345 + 0.52 * depth);
}

export function buildHarbor(w: number, h: number, stage: number) {
  const image = document.createElement("canvas");
  image.width = w;
  image.height = h;
  const c = image.getContext("2d");
  if (!c) return image;
  const [night, dusk, sun, water] = nights[stage];
  const sky = c.createLinearGradient(0, 0, 0, h * 0.34);
  sky.addColorStop(0, night);
  sky.addColorStop(0.75, dusk);
  sky.addColorStop(1, sun);
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h * 0.37);
  for (let i = 0; i < 31; i++) {
    const x = (((i * 53) % 101) / 101) * w,
      y = (((i * 17) % 97) / 97) * h * 0.16;
    oval(
      c,
      x,
      y,
      Math.max(0.7, w * 0.0017),
      Math.max(0.7, w * 0.0017),
      "#fff6cd8c",
    );
  }
  const lightX = w * (0.29 + stage * 0.13),
    lightY = h * 0.21,
    radius = Math.min(w * 0.084, h * 0.099);
  const glow = c.createRadialGradient(
    lightX,
    lightY,
    radius / 2,
    lightX,
    lightY,
    radius * 2.1,
  );
  glow.addColorStop(0, sun + "a0");
  glow.addColorStop(1, sun + "00");
  c.fillStyle = glow;
  c.fillRect(
    lightX - radius * 2.1,
    lightY - radius * 2.1,
    radius * 4.2,
    radius * 4.2,
  );
  oval(c, lightX, lightY, radius, radius, sun);
  const sea = c.createLinearGradient(0, h * 0.3, 0, h);
  sea.addColorStop(0, water);
  sea.addColorStop(0.3, "#20404f");
  sea.addColorStop(1, "#0c1c2b");
  c.fillStyle = sea;
  c.fillRect(0, h * 0.3, w, h * 0.7);
  for (let i = 0; i < 35; i++) {
    const x = (i * w) / 34,
      height = h * (0.012 + ((i * 19) % 17) / 310);
    c.fillStyle = i % 2 ? "#323143" : "#414153";
    c.fillRect(x, h * 0.31 - height, w / 31, height);
    if (i % 3 === 0) {
      c.fillStyle = sun;
      c.fillRect(
        x + w * 0.005,
        h * 0.297 - height / 2,
        w * 0.009,
        Math.max(1, h * 0.002),
      );
    }
  }
  for (let i = 0; i < 98; i++) {
    const t = (i + 1) / 98,
      x = (((i * 37) % 97) / 97) * w;
    const y = h * (0.317 + t * t * 0.64);
    line(
      c,
      x,
      y,
      x + (0.008 + t * 0.055) * w,
      y,
      Math.abs(x - lightX) < radius * (1 + t) ? sun + "83" : "#6ba5a835",
      Math.max(1, h * 0.002),
    );
  }
  // Low freighter, painted cargo and a lighted wheelhouse on the inside of the bay.
  polygon(
    c,
    [
      [0, h * 0.355],
      [w * 0.235, h * 0.355],
      [w * 0.196, h * 0.395],
      [w * 0.026, h * 0.395],
    ],
    "#18232f",
  );
  polygon(
    c,
    [
      [w * 0.002, h * 0.371],
      [w * 0.223, h * 0.368],
      [w * 0.2, h * 0.384],
      [w * 0.015, h * 0.385],
    ],
    "#a95348",
  );
  for (let i = 0; i < 5; i++) {
    const x = w * (0.015 + i * 0.033),
      y = h * (i === 4 ? 0.295 : 0.326);
    c.fillStyle = ["#a76a50", "#707a71", "#ba805d", "#5d7776", "#f2c79e"][i];
    c.fillRect(x, y, w * 0.03, h * 0.028);
    for (let j = 1; j < 5; j++)
      line(
        c,
        x + j * w * 0.005,
        y + h * 0.004,
        x + j * w * 0.005,
        y + h * 0.024,
        "#252b3e73",
        Math.max(1, w * 0.0013),
      );
    if (i === 4) {
      c.fillStyle = "#233541";
      c.fillRect(x + w * 0.002, y + h * 0.005, w * 0.026, h * 0.007);
    }
  }
  line(
    c,
    w * 0.178,
    h * 0.295,
    w * 0.178,
    h * 0.259,
    "#282b37",
    Math.max(1, w * 0.003),
  );
  // Two portal cranes and their hanging spreaders.
  for (const [base, size] of [
    [0.86, 1],
    [0.72, 0.65],
  ]) {
    const x = w * base,
      bottom = h * 0.338,
      top = bottom - h * 0.22 * size;
    const steel = "#283340",
      trim = "#efa773";
    line(c, x, bottom, x + w * 0.018 * size, top, steel, w * 0.011 * size);
    line(
      c,
      x + w * 0.071 * size,
      bottom,
      x + w * 0.027 * size,
      top,
      steel,
      w * 0.012 * size,
    );
    line(
      c,
      x - w * 0.107 * size,
      top + h * 0.028 * size,
      x + w * 0.08 * size,
      top - h * 0.02 * size,
      steel,
      w * 0.011 * size,
    );
    line(
      c,
      x - w * 0.107 * size,
      top + h * 0.028 * size,
      x + w * 0.021 * size,
      top - h * 0.038 * size,
      trim,
      w * 0.003 * size,
    );
    line(
      c,
      x + w * 0.021 * size,
      top - h * 0.038 * size,
      x + w * 0.074 * size,
      top - h * 0.019 * size,
      steel,
      w * 0.004 * size,
    );
    line(
      c,
      x - w * 0.062 * size,
      top + h * 0.017 * size,
      x - w * 0.062 * size,
      top + h * 0.09 * size,
      steel,
      Math.max(1, w * 0.0018),
    );
    c.fillStyle = "#986955";
    c.fillRect(
      x - w * 0.08 * size,
      top + h * 0.09 * size,
      w * 0.037 * size,
      h * 0.019 * size,
    );
    oval(
      c,
      x + w * 0.021 * size,
      top - h * 0.038 * size,
      w * 0.004,
      w * 0.004,
      sun,
    );
  }

  // Each berth has a different landmark to sail towards.
  if (stage === 3) {
    c.save();
    c.scale(w, h);
    c.lineCap = "round";
    for (const x of [0.19, 0.75]) {
      line(c, x, 0.23, x, 0.39, "#234f53", 0.012);
      for (const offset of [-0.14, -0.07, 0.07, 0.14])
        line(c, x, 0.24, x + offset, 0.34, "#ffd99d", 0.004);
    }
    line(c, 0.02, 0.342, 0.98, 0.342, "#365853", 0.015);
    c.restore();
  }
  if (stage === 4) {
    c.save();
    c.scale(w, h);
    for (const x of [0.17, 0.74]) {
      line(c, x, 0.38, x + 0.024, 0.20, "#61434f", 0.017);
      line(c, x + 0.024, 0.20, x + 0.18, 0.25, "#724b52", 0.018);
      line(c, x + 0.15, 0.245, x + 0.15, 0.307, "#463642", 0.004);
      c.fillStyle = "#db9678";
      c.fillRect(x + 0.118, 0.304, 0.068, 0.031);
    }
    c.restore();
  }
  if (stage === 1) {
    const x = w * 0.34,
      y = h * 0.339;
    polygon(
      c,
      [
        [x - w * 0.07, y + h * 0.005],
        [x + w * 0.062, y],
        [x + w * 0.03, y - h * 0.018],
        [x - w * 0.044, y - h * 0.019],
      ],
      "#293c47",
    );
    polygon(
      c,
      [
        [x - w * 0.017, y],
        [x + w * 0.016, y],
        [x + w * 0.007, y - h * 0.112],
        [x - w * 0.006, y - h * 0.112],
      ],
      "#e4c8a0",
    );
    polygon(
      c,
      [
        [x - w * 0.011, y - h * 0.059],
        [x + w * 0.011, y - h * 0.059],
        [x + w * 0.009, y - h * 0.082],
        [x - w * 0.009, y - h * 0.082],
      ],
      "#a65f48",
    );
    polygon(
      c,
      [
        [x, y - h * 0.121],
        [x + w * 0.015, y - h * 0.107],
        [x - w * 0.015, y - h * 0.107],
      ],
      "#383b4d",
    );
    c.fillStyle = "#ffebaa";
    c.fillRect(x - w * 0.006, y - h * 0.108, w * 0.012, h * 0.012);
    polygon(
      c,
      [
        [x + w * 0.004, y - h * 0.099],
        [x + w * 0.26, y - h * 0.12],
        [x + w * 0.25, y - h * 0.045],
      ],
      "#ffdda423",
    );
  }
  if (stage === 2) {
    const x = w * 0.73,
      y = h * 0.412;
    polygon(
      c,
      [
        [x - w * 0.09, y],
        [x + w * 0.09, y - h * 0.003],
        [x + w * 0.064, y + h * 0.025],
        [x - w * 0.065, y + h * 0.025],
      ],
      "#152938",
    );
    polygon(
      c,
      [
        [x - w * 0.06, y],
        [x + w * 0.06, y],
        [x + w * 0.043, y - h * 0.039],
        [x - w * 0.048, y - h * 0.039],
      ],
      "#c5b59e",
    );
    for (let i = 0; i < 7; i++) {
      c.fillStyle = i % 3 === 0 ? "#fff0b6" : "#57737b";
      c.fillRect(
        x + w * (-0.047 + i * 0.014),
        y - h * 0.029,
        w * 0.009,
        h * 0.013,
      );
    }
    c.fillStyle = "#55384e";
    c.fillRect(x + w * 0.027, y - h * 0.06, w * 0.012, h * 0.023);
    line(
      c,
      x - w * 0.074,
      y + h * 0.008,
      x + w * 0.072,
      y + h * 0.006,
      "#ed966b",
      Math.max(1, h * 0.005),
    );
  }

  // Reflections, guards and mooring bollards sit outside the playable rails.
  for (const side of [-1, 1])
    for (const depth of [0.17, 0.37, 0.64, 0.95]) {
      const x = laneX(w, 1 + side * 1.75, depth),
        y = laneY(h, depth);
      const radius = (0.002 + 0.012 * depth) * w,
        postHeight = h * (0.011 + 0.047 * depth);
      line(
        c,
        x,
        y + h * 0.008,
        x,
        y + h * 0.04 * depth,
        "#ffc97046",
        Math.max(1, radius * 0.69),
      );
      oval(c, x, y, radius * 1.6, radius * 0.53, "#102839");
      c.fillStyle = "#29353d";
      c.fillRect(x - radius * 0.68, y - postHeight, radius * 1.36, postHeight);
      c.fillStyle = "#b27644";
      c.fillRect(
        x - radius * 0.68,
        y - postHeight * 0.7,
        radius * 1.36,
        postHeight * 0.16,
      );
      const lamp = c.createRadialGradient(
        x,
        y - postHeight,
        0,
        x,
        y - postHeight,
        radius * 2.8,
      );
      lamp.addColorStop(0, "#ffc67b9c");
      lamp.addColorStop(1, "#ffc67b00");
      c.fillStyle = lamp;
      c.fillRect(
        x - radius * 2.8,
        y - postHeight - radius * 2.8,
        radius * 5.6,
        radius * 5.6,
      );
      oval(c, x, y - postHeight, radius, radius * 0.46, "#ffcf8a");
    }
  const near = 1.36;
  polygon(
    c,
    [
      [laneX(w, -0.5, 0), laneY(h, 0)],
      [laneX(w, 2.5, 0), laneY(h, 0)],
      [laneX(w, 2.5, near), laneY(h, near)],
      [laneX(w, -0.5, near), laneY(h, near)],
    ],
    "#1b323b",
  );
  // Graded inlays keep the three instrument tracks readable even with the sound off.
  for (let lane = 0; lane < 3; lane++) {
    polygon(
      c,
      [
        [laneX(w, lane - 0.44, 0), laneY(h, 0)],
        [laneX(w, lane + 0.44, 0), laneY(h, 0)],
        [laneX(w, lane + 0.44, near), laneY(h, near)],
        [laneX(w, lane - 0.44, near), laneY(h, near)],
      ],
      ["#26383c", "#204046", "#313844"][lane],
    );
    for (const depth of [0.14, 0.28, 0.46, 0.69, 0.9, 1.14]) {
      const y = laneY(h, depth),
        d = w * (0.0014 + 0.003 * depth);
      for (const side of [-1, 1])
        oval(
          c,
          laneX(w, lane + side * 0.398, depth),
          y,
          d,
          d * 0.68,
          "#d9e4d579",
        );
    }
  }
  for (let row = 0; row < 24; row++) {
    const d = (row / 21) ** 2;
    line(
      c,
      laneX(w, -0.5, d),
      laneY(h, d),
      laneX(w, 2.5, d),
      laneY(h, d),
      row % 3 ? "#102732" : "#5b6665",
      Math.max(1, w * (0.001 + d * 0.004)),
    );
  }
  for (const boundary of [-0.5, 0.5, 1.5, 2.5]) {
    const edge = boundary === -0.5 || boundary === 2.5;
    line(
      c,
      laneX(w, boundary, 0),
      laneY(h, 0),
      laneX(w, boundary, near),
      laneY(h, near),
      edge ? "#ddb379" : "#6a9494",
      Math.max(2, w * (edge ? 0.008 : 0.003)),
    );
  }
  for (const depth of [0.21, 0.36, 0.54, 0.75, 0.98]) {
    for (const edge of [-0.5, 2.5]) {
      const y = laneY(h, depth),
        x = laneX(w, edge, depth);
      line(
        c,
        x,
        y,
        laneX(w, edge, depth + 0.045),
        laneY(h, depth + 0.045),
        "#fff0b9",
        Math.max(1, w * 0.008 * depth),
      );
    }
  }
  for (let i = 0; i < 3; i++) {
    const x = laneX(w, i, 1),
      y = laneY(h, 1);
    line(
      c,
      laneX(w, i - 0.46, 1),
      y,
      laneX(w, i + 0.46, 1),
      y,
      PADS[i].color,
      w * 0.012,
    );
    oval(c, x, y + h * 0.014, w * 0.09, h * 0.021, "#142832");
    oval(c, x, y, w * 0.083, h * 0.017, PADS[i].color);
    oval(c, x, y, w * 0.064, h * 0.011, "#25404a");
  }
  return image;
}

function marker(c: Ink, x: number, y: number, width: number, lane: Lane) {
  const half = width * 0.62,
    height = width * 0.57,
    lip = Math.max(2, width * 0.2);
  function face(yOffset: number, fill: string) {
    if (lane === 0) oval(c, x, y + yOffset, half, height * 0.65, fill);
    else if (lane === 1)
      polygon(
        c,
        [
          [x, y - height + yOffset],
          [x + half, y + yOffset],
          [x, y + height + yOffset],
          [x - half, y + yOffset],
        ],
        fill,
      );
    else
      polygon(
        c,
        [
          [x, y - height + yOffset],
          [x + half, y + height * 0.55 + yOffset],
          [x - half, y + height * 0.55 + yOffset],
        ],
        fill,
      );
  }
  face(lip + 1, "#0a242e");
  face(lip, ["#ae611d", "#16786c", "#b55477"][lane]);
  face(0, PADS[lane].color);
  c.save();
  c.translate(x, y);
  c.scale(0.39, 0.39);
  c.translate(-x, -y);
  face(0, "#18333c");
  c.restore();
}

export function paint(
  c: Ink,
  backdrop: HTMLCanvasElement,
  v: Voyage,
  time: number,
  reduced: boolean,
) {
  const w = backdrop.width,
    h = backdrop.height;
  c.drawImage(backdrop, 0, 0);
  const pass = PASSAGES[v.passage],
    lead = Math.min(2.35, pass.beat * 3.5);
  const beat = (time - pass.start) / pass.beat,
    phase = beat - Math.floor(beat);
  if (!reduced) {
    for (let i = 0; i < 3; i++) {
      const y = laneY(h, 1),
        glow = Math.max(0, 1 - phase * 2);
      c.globalAlpha = 0.19 * glow;
      oval(c, laneX(w, i, 1), y, w * 0.1, h * 0.033, PADS[i].color);
    }
    c.globalAlpha = 1;
  }
  for (let i = pass.notes.length - 1; i >= 0; i--) {
    const n = pass.notes[i],
      remaining = n.at - time;
    if (v.notes[i] !== null || remaining > lead || remaining < -0.28) continue;
    const depth = Math.min(1.2, 1 - remaining / lead) ** 1.5;
    const x = laneX(w, n.lane, depth),
      y = laneY(h, depth),
      width = w * (0.022 + 0.112 * depth);
    if (!reduced) {
      c.globalAlpha = 0.22;
      polygon(
        c,
        [
          [x - width * 0.48, y],
          [laneX(w, n.lane, Math.max(0, depth - 0.14)), y - h * 0.085],
          [x + width * 0.48, y],
        ],
        PADS[n.lane].color,
      );
      c.globalAlpha = 1;
    }
    oval(c, x, y + h * 0.024 * depth, width * 0.69, width * 0.16, "#051825a6");
    marker(c, x, y - h * 0.013, width, n.lane);
  }
  if (v.last) {
    const age = time - v.last.at;
    if (age >= 0 && age < 0.42) {
      const good = v.last.grade === "perfect" || v.last.grade === "hit";
      const k = age / 0.42,
        x = laneX(w, v.last.lane, 1),
        y = laneY(h, 1);
      c.globalAlpha = 1 - k;
      c.strokeStyle = good ? "#fff8d6" : PADS[v.last.lane].color;
      c.lineWidth = Math.max(2, w * 0.008);
      c.beginPath();
      c.ellipse(
        x,
        y,
        w * (reduced ? 0.085 : 0.07 + 0.085 * k),
        h * (reduced ? 0.025 : 0.025 + 0.035 * k),
        0,
        0,
        Math.PI * 2,
      );
      c.stroke();
      if (good && !reduced) {
        for (let i = 0; i < 9; i++) {
          const a = (-Math.PI * (i + 0.5)) / 9,
            reach = w * (0.04 + k * 0.1);
          line(
            c,
            x + Math.cos(a) * reach,
            y + Math.sin(a) * reach,
            x + Math.cos(a) * (reach + w * 0.019),
            y + Math.sin(a) * (reach + w * 0.019),
            PADS[v.last.lane].color,
            w * 0.006,
          );
        }
      }
      c.globalAlpha = 1;
    }
  }
}
