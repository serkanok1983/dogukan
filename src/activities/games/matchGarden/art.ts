import { LANTERN, motif, power, SIDE } from "./garden";

export const INKS = [
  ["#ff9ca0", "#e74c5a", "#87213f"],
  ["#c2ff9a", "#53bd73", "#216650"],
  ["#fff8ad", "#fab93f", "#a05924"],
  ["#abf8ff", "#3dbbdf", "#215687"],
  ["#f1bbff", "#ba75d6", "#67418b"],
] as const;
const TAU = Math.PI * 2;
type Ctx = CanvasRenderingContext2D;
type Pt = [number, number];
function polygon(c: Ctx, points: Pt[], fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
function oval(
  c: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string | CanvasGradient,
) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}
function line(c: Ctx, points: Pt[], color: string, width = 2) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function stone(
  c: Ctx,
  ink: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  c.fillStyle = ink;
  c.fillRect(x, y, w, h);
}

const stamps = new Map<number, HTMLCanvasElement>();
// Each enamel piece is painted once at high resolution. Rendering a moving
// board only composites sprites, including on low-end mobile GPUs.
function stamp(tile: number) {
  const cached = stamps.get(tile);
  if (cached) return cached;
  const buffer = document.createElement("canvas");
  buffer.width = buffer.height = 150;
  const c = buffer.getContext("2d")!;
  c.translate(75, 69);
  c.scale(2, 2);
  const kind = motif(tile),
    [light, mid, dark] = INKS[kind];
  const grad = c.createLinearGradient(-10, -28, 12, 28);
  grad.addColorStop(0, light);
  grad.addColorStop(0.42, mid);
  grad.addColorStop(1, dark);
  c.lineJoin = "round";
  c.lineCap = "round";
  const shape = () => {
    c.beginPath();
    if (kind === 0) {
      c.moveTo(-23, -12);
      c.quadraticCurveTo(-24, 13, -5, 20);
      c.lineTo(0, 24);
      c.lineTo(5, 20);
      c.quadraticCurveTo(23, 12, 24, -15);
      c.lineTo(9, -8);
      c.lineTo(1, -23);
      c.lineTo(-7, -8);
      c.closePath();
    } else if (kind === 1) {
      c.moveTo(-22, 19);
      c.bezierCurveTo(-28, -5, -14, -25, 18, -24);
      c.lineTo(24, -24);
      c.bezierCurveTo(24, 4, 12, 26, -15, 22);
      c.closePath();
    } else if (kind === 2) {
      for (let i = 0; i < 16; i++) {
        const a = (i * TAU) / 16 - Math.PI / 2,
          r = i % 2 ? 18 : 26;
        if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        else c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
    } else if (kind === 3) {
      c.moveTo(0, -29);
      c.bezierCurveTo(8, -17, 22, -4, 21, 8);
      c.bezierCurveTo(20, 31, -20, 31, -21, 8);
      c.bezierCurveTo(-21, -4, -8, -17, 0, -29);
      c.closePath();
    } else {
      c.moveTo(-18, -18);
      c.bezierCurveTo(-30, -12, -26, 0, -19, 4);
      c.bezierCurveTo(-22, 14, -12, 20, -6, 20);
      c.bezierCurveTo(-3, 32, 10, 30, 14, 17);
      c.bezierCurveTo(23, 16, 26, 6, 22, 0);
      c.bezierCurveTo(32, -14, 17, -23, 9, -18);
      c.quadraticCurveTo(-4, -27, -12, -18);
      c.closePath();
    }
  };
  c.save();
  c.translate(0, 3);
  shape();
  c.lineWidth = 4;
  c.strokeStyle = "#153538";
  c.stroke();
  c.fillStyle = dark;
  c.fill();
  c.restore();
  shape();
  c.fillStyle = grad;
  c.fill();
  c.lineWidth = 1.25;
  c.strokeStyle = light;
  c.stroke();
  if (kind === 0) {
    line(
      c,
      [
        [-17, -8],
        [-14, 5],
        [-5, 14],
      ],
      light,
      2,
    );
    line(
      c,
      [
        [-5, -4],
        [1, 10],
        [7, -5],
      ],
      "#af3046",
      1.5,
    );
  } else if (kind === 1) {
    line(
      c,
      [
        [-18, 17],
        [-3, 2],
        [16, -16],
      ],
      light,
      2.4,
    );
    line(
      c,
      [
        [-3, 2],
        [-12, 0],
      ],
      light,
      1.5,
    );
    line(
      c,
      [
        [6, -6],
        [6, -15],
      ],
      light,
      1.5,
    );
  } else if (kind === 2) {
    oval(c, 0, 0, 13, 13, dark);
    oval(c, -1, -2, 11.5, 11.5, mid);
    line(
      c,
      [
        [-8, -3],
        [-5, -8],
        [1, -9],
      ],
      light,
      2.2,
    );
  } else if (kind === 3) {
    c.beginPath();
    c.moveTo(-13, 4);
    c.quadraticCurveTo(-13, -4, -4, -14);
    c.lineWidth = 3;
    c.strokeStyle = light;
    c.stroke();
    polygon(
      c,
      [
        [2, 7],
        [15, 3],
        [11, 15],
        [-1, 20],
      ],
      "#62cfdc",
    );
  } else {
    for (const [x, y] of [
      [-12, -9],
      [4, -10],
      [16, -3],
      [-7, 4],
      [7, 5],
      [3, 16],
    ]) {
      oval(c, x, y, 7, 6, dark);
      oval(c, x - 0.8, y - 1.7, 6.7, 5.5, mid);
      oval(c, x - 2, y - 3.6, 2.3, 1.6, light);
    }
    polygon(
      c,
      [
        [-2, -18],
        [-13, -28],
        [-4, -28],
        [5, -20],
        [12, -25],
        [15, -24],
        [8, -17],
      ],
      "#9edd8c",
    );
  }
  const booster = power(tile);
  if (booster) {
    c.save();
    c.translate(0, 5);
    if (booster === 2) c.rotate(Math.PI / 2);
    if (booster === 3) {
      for (let i = 0; i < 6; i++) {
        c.rotate(TAU / 6);
        oval(c, 0, -7, 4.1, 6.2, "#ffda68");
      }
      oval(c, 0, 0, 5, 5, "#553353");
      oval(c, -0.5, -1, 3.2, 3.2, "#fff8cd");
    } else {
      c.strokeStyle = "#714421";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-16, 0);
      c.lineTo(16, 0);
      c.stroke();
      line(
        c,
        [
          [-16, 0],
          [16, 0],
        ],
        "#fff5b7",
        2.5,
      );
      polygon(
        c,
        [
          [-22, 0],
          [-13, -6],
          [-13, 6],
        ],
        "#ffcf5e",
      );
      polygon(
        c,
        [
          [22, 0],
          [13, -6],
          [13, 6],
        ],
        "#ffcf5e",
      );
    }
    c.restore();
  }
  if (booster) {
    c.fillStyle = "#ffffd0";
    c.beginPath();
    c.moveTo(18, -25);
    c.lineTo(20, -19);
    c.lineTo(25, -17);
    c.lineTo(20, -15);
    c.lineTo(18, -10);
    c.lineTo(17, -15);
    c.lineTo(12, -17);
    c.lineTo(17, -19);
    c.fill();
  }
  stamps.set(tile, buffer);
  return buffer;
}

export const BOARD_SIZE = 480;
const cell = BOARD_SIZE / SIDE;
export function drawPiece(
  c: Ctx,
  tile: number,
  x: number,
  y: number,
  scale = 1,
) {
  if (tile < 0 || scale <= 0) return;
  const size = cell * 0.99 * scale;
  c.drawImage(stamp(tile), x - size / 2, y - size / 2, size, size);
}
export const center = (i: number): Pt => [
  ((i % SIDE) + 0.5) * cell,
  (Math.floor(i / SIDE) + 0.5) * cell,
];

function lantern(c: Ctx, x: number, y: number, scale: number, glow: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  if (glow > 0) {
    const halo = c.createRadialGradient(0, 0, 2, 0, 0, 53);
    halo.addColorStop(0, `rgba(255,221,120,${glow * 0.9})`);
    halo.addColorStop(1, "rgba(255,206,96,0)");
    oval(c, 0, 0, 53, 53, halo);
  }
  oval(c, 0, 26, 23, 5, "#09242e85");
  polygon(
    c,
    [
      [-18, -14],
      [17, -14],
      [13, 17],
      [0, 25],
      [-13, 18],
    ],
    "#5b402e",
  );
  polygon(
    c,
    [
      [-14, -12],
      [12, -12],
      [9, 14],
      [0, 19],
      [-9, 14],
    ],
    glow ? "#ffdf73" : "#566f77",
  );
  polygon(
    c,
    [
      [-12, -11],
      [-2, -11],
      [-2, 14],
      [-8, 11],
    ],
    glow ? "#fff3aa" : "#93abad",
  );
  line(
    c,
    [
      [1, -12],
      [1, 19],
    ],
    "#ac834a",
    3,
  );
  line(
    c,
    [
      [-18, -14],
      [-12, 17],
      [0, 23],
      [13, 16],
      [17, -14],
    ],
    "#d2a364",
    3.3,
  );
  polygon(
    c,
    [
      [-23, -14],
      [0, -29],
      [23, -14],
      [15, -11],
      [-15, -11],
    ],
    "#ce9654",
  );
  line(
    c,
    [
      [-21, -14],
      [1, -25],
      [16, -16],
    ],
    "#ffe4a1",
    2.4,
  );
  oval(c, 0, -30, 2.8, 4, "#f0c377");
  c.restore();
}

export function icePane(c: Ctx, index: number, melting: number) {
  const [x, y] = center(index);
  c.save();
  c.translate(x, y);
  c.globalAlpha = 1 - melting;
  polygon(
    c,
    [
      [-33, -22],
      [-24, -33],
      [25, -33],
      [34, -22],
      [34, 25],
      [24, 34],
      [-24, 34],
      [-34, 24],
    ],
    "#b3f6ff38",
  );
  line(
    c,
    [
      [-33, 23],
      [-33, -22],
      [-23, -33],
      [25, -33],
      [33, -24],
    ],
    "#d9fcff",
    3.5,
  );
  line(
    c,
    [
      [33, -23],
      [33, 24],
      [23, 33],
      [-23, 33],
      [-32, 25],
    ],
    "#76d7fe",
    3.8,
  );
  polygon(
    c,
    [
      [-29, -23],
      [-22, -29],
      [-1, -29],
      [-29, -5],
    ],
    "#d8fbff87",
  );
  line(
    c,
    [
      [30, 3],
      [21, 9],
      [24, 18],
      [13, 25],
    ],
    "#e7ffff",
    2.2,
  );
  line(
    c,
    [
      [21, 9],
      [12, 7],
    ],
    "#e7ffff",
    1.8,
  );
  c.restore();
}

export function boardBed(
  c: Ctx,
  board: number[],
  moss: number[],
  selected: number | null,
  hint: number[],
  night: boolean,
  lit: number[],
  spark: number,
) {
  c.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
  c.fillStyle = "#183e3e";
  c.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);
  for (let i = 0; i < board.length; i++) {
    const [x, y] = center(i),
      left = x - cell / 2,
      top = y - cell / 2;
    if (board[i] < 0) {
      if (board[i] === LANTERN) {
        stone(c, "#284655", left + 1, top + 1, cell - 2, cell - 2);
        oval(c, x, y + 24, 27, 6, "#192e3a");
        lantern(c, x, y + 3, 1.02, lit.includes(i) ? spark : 0);
        continue;
      }
      stone(c, "#193631", left, top, cell, cell);
      polygon(
        c,
        [
          [x, y - 17],
          [x + 17, y],
          [x, y + 17],
          [x - 17, y],
        ],
        "#285048",
      );
      polygon(
        c,
        [
          [x, y - 11],
          [x + 11, y],
          [x, y + 11],
          [x - 11, y],
        ],
        "#1b3f39",
      );
      continue;
    }
    stone(
      c,
      (i + Math.floor(i / SIDE)) % 2
        ? night
          ? "#365972"
          : "#36625b"
        : night
          ? "#456c80"
          : "#426e65",
      left + 1,
      top + 1,
      cell - 2,
      cell - 2,
    );
    stone(c, "#79a28a55", left + 1, top + 1, cell - 2, 2);
    if (moss.includes(i)) {
      stone(c, "#859b4a", left + 2, top + 2, cell - 4, cell - 4);
      for (let k = 0; k < 7; k++) {
        const u = left + 5 + ((i * 13 + k * 21) % (cell - 15)),
          v = top + 6 + ((i * 7 + k * 13) % (cell - 16));
        oval(c, u, v, 4, 2, "#b7c56b");
        line(
          c,
          [
            [u + 2, v + 3],
            [u + 5, v - 2],
          ],
          "#54754b",
          2,
        );
      }
    }
    if (selected === i || hint.includes(i)) {
      c.strokeStyle = selected === i ? "#fff4bd" : "#fae69c";
      c.lineWidth = selected === i ? 4 : 2.6;
      c.setLineDash(selected === i ? [] : [5, 5]);
      c.strokeRect(left + 4, top + 4, cell - 8, cell - 8);
      c.setLineDash([]);
    }
  }
}

export function gleam(c: Ctx, index: number, t: number, ink: string) {
  const [x, y] = center(index);
  c.save();
  c.globalAlpha = 1 - t;
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.125) * TAU) / 8 + index * 0.6,
      radius = 12 + t * 36;
    c.save();
    c.translate(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
    c.rotate(a + t);
    polygon(
      c,
      [
        [0, -4],
        [2.3, 0],
        [0, 4],
        [-2.3, 0],
      ],
      i % 2 ? ink : "#fff4cb",
    );
    c.restore();
  }
  c.restore();
}

function shrub(c: Ctx, x: number, y: number, r: number, shade: string) {
  oval(c, x + 3, y + 3, r * 1.1, r * 0.26, "#27493a55");
  oval(c, x, y - r * 0.39, r, r * 0.55, shade);
  oval(c, x - r * 0.23, y - r * 0.55, r * 0.68, r * 0.33, "#629069");
}
function masonry(c: Ctx, x: number, y: number, w: number, h: number) {
  stone(c, "#ad9679", x + 3, y + 2, w, h);
  stone(c, "#dec8a2", x, y, w, h);
  stone(c, "#eedcb6", x - 2, y - 2, w + 4, 4);
  stone(c, "#9c8469", x, y + h - 3, w, 3);
}
function dome(c: Ctx, x: number, y: number, w: number, h: number, ink: string) {
  c.beginPath();
  c.moveTo(x - w, y);
  c.bezierCurveTo(
    x - w * 0.84,
    y - h * 0.72,
    x - w * 0.16,
    y - h * 0.65,
    x,
    y - h,
  );
  c.bezierCurveTo(
    x + w * 0.16,
    y - h * 0.65,
    x + w * 0.84,
    y - h * 0.72,
    x + w,
    y,
  );
  c.fillStyle = ink;
  c.fill();
}

// The second courtyard is built along a canal. Each repair changes the skyline
// or its reflection so children can see their progress between boards.
export function paintMoonCourt(c: Ctx, repairs: number) {
  const sky = c.createLinearGradient(0, 0, 0, 182);
  sky.addColorStop(0, "#172d50");
  sky.addColorStop(0.58, "#668793");
  sky.addColorStop(1, "#aabca1");
  c.fillStyle = sky;
  c.fillRect(0, 0, 680, 182);
  for (let k = 0; k < 50; k++) {
    const x = (k * 89 + 51) % 680,
      y = (k * 23 + 5) % 63;
    oval(c, x, y, k % 6 ? 0.9 : 1.5, k % 6 ? 0.9 : 1.5, "#f9e4b9");
  }
  oval(c, 402, 31, 17, 17, "#ffe4ad");
  oval(c, 407, 26, 15, 15, "#314c69");
  for (let i = 0; i < 22; i++) {
    const x = i * 33 - 18,
      y = 72 + Math.cos(i * 2.7) * 10;
    stone(c, "#456476", x, y, 32, 28);
    dome(c, x + 16, y, 18, 14 + (i % 3) * 3, "#496b7c");
  }
  polygon(
    c,
    [
      [0, 92],
      [680, 82],
      [680, 182],
      [0, 182],
    ],
    "#405e5d",
  );
  polygon(
    c,
    [
      [0, 116],
      [680, 88],
      [680, 105],
      [0, 163],
    ],
    "#76a4a0",
  );
  polygon(
    c,
    [
      [0, 138],
      [680, 100],
      [680, 126],
      [0, 182],
    ],
    "#346479",
  );
  for (let k = 0; k < 40; k++) {
    const x = (k * 91) % 683,
      y = 145 - x * 0.068 + (k % 5) * 4;
    line(
      c,
      [
        [x, y],
        [x + 5 + (k % 19), y],
      ],
      k % 4 ? "#6faaa9" : "#a5bfad",
      1.4,
    );
  }
  for (let k = 0; k < 7; k++) {
    const x = 80 + k * 48,
      y = 124 - k * 2.6;
    const lit = repairs > 0;
    stone(c, "#344e4b", x - 2, y - (lit ? 19 : 3), 4, lit ? 20 : 4);
    stone(c, "#c6ae87", x - 5, y, 10, 3);
    if (lit) {
      lantern(c, x, y - 24, 0.29, 1);
      line(
        c,
        [
          [x - 3, y + 15],
          [x + 4, y + 15],
        ],
        "#ecd58a",
        2.5,
      );
    }
  }
  // Stone ablution fountain, finished with scalloped roof and falling water.
  for (const x of [223, 273])
    masonry(c, x, repairs > 1 ? 73 : 96, 5, repairs > 1 ? 35 : 12);
  oval(c, 250, 108, 36, 6, "#d2bb94");
  oval(c, 250, 106, 29, 4, repairs > 1 ? "#7ed7d4" : "#817d71");
  if (repairs > 1) {
    dome(c, 250, 72, 38, 29, "#89b3ad");
    line(
      c,
      [
        [212, 73],
        [288, 73],
      ],
      "#f4d7a1",
      3,
    );
    masonry(c, 247, 87, 5, 18);
    oval(c, 250, 87, 14, 3, "#f0dabb");
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(250, 87);
      c.quadraticCurveTo(250 + s * 13, 77, 250 + s * 17, 104);
      c.strokeStyle = "#b9eff0";
      c.lineWidth = 2;
      c.stroke();
    }
  }
  const waterline = 124;
  masonry(c, 375, waterline - 6, 17, 11);
  masonry(c, 461, waterline - 13, 17, 11);
  if (repairs > 2) {
    c.beginPath();
    c.moveTo(384, waterline);
    c.quadraticCurveTo(420, 83, 469, waterline - 8);
    c.strokeStyle = "#e0c69e";
    c.lineWidth = 8;
    c.stroke();
    for (let i = 0; i < 7; i++) {
      const t = i / 6,
        x = 384 + t * 85,
        y = waterline - 8 * t - Math.sin(Math.PI * t) * 16;
      line(
        c,
        [
          [x, y],
          [x, y - 8],
        ],
        "#e2cca6",
        2.5,
      );
      oval(c, x, y - 8, 2, 2, "#ffe5aa");
    }
    for (const x of [395, 408, 443, 459]) {
      oval(c, x, 136 - (x % 5), 6, 2.2, "#76af96");
      oval(c, x, 132 - (x % 5), 2.5, 2.7, "#f2a3a9");
    }
  }
  masonry(c, 525, 95, 53, 7);
  if (repairs > 3) {
    masonry(c, 535, 47, 32, 49);
    stone(c, "#344b60", 544, 58, 13, 20);
    dome(c, 551, 47, 23, 23, "#89a2ad");
    line(
      c,
      [
        [551, 24],
        [551, 14],
      ],
      "#f4d495",
      2,
    );
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(551, 14);
      c.rotate((i * Math.PI) / 2);
      polygon(
        c,
        [
          [0, -7],
          [2, 0],
          [0, 3],
          [-2, 0],
        ],
        "#ffe5a9",
      );
      c.restore();
    }
    line(
      c,
      [
        [539, 67],
        [562, 67],
      ],
      "#bf9e77",
      2,
    );
  } else masonry(c, 538, 85, 27, 12);
  for (const x of [18, 50, 614, 656]) {
    const y = 120 - (x % 3) * 7;
    polygon(
      c,
      [
        [x - 15, y],
        [x - 9, y - 30],
        [x, y - 58],
        [x + 9, y - 30],
        [x + 15, y],
      ],
      "#2c5154",
    );
    line(
      c,
      [
        [x - 8, y - 6],
        [x, y - 43],
      ],
      "#577b73",
      2,
    );
  }
  for (let k = 0; k < 18; k++)
    shrub(c, k * 42 - 10, 186 + (k % 3) * 2, 15 + ((k * 7) % 16), "#395e59");
}

export function paintGarden(c: Ctx, repairs: number, chapter: number) {
  const w = 680,
    h = 182;
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, chapter % 2 ? "#99b8b4" : "#8fbab5");
  sky.addColorStop(0.64, "#f3d6a4");
  sky.addColorStop(1, "#d2ae76");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  oval(c, 119, 32, 16, 16, "#fff1bd");
  for (let i = 0; i < 9; i++) {
    const x = (i * 103 + 24) % 730;
    oval(c, x, 31 + (i % 4) * 8, 30 + (i % 3) * 7, 3, "#f3e4bd91");
  }
  polygon(
    c,
    [
      [0, 87],
      [0, 66],
      [83, 44],
      [152, 67],
      [227, 47],
      [310, 71],
      [405, 40],
      [480, 55],
      [532, 46],
      [620, 59],
      [680, 42],
      [680, 95],
    ],
    "#88a496",
  );
  for (let i = 0; i < 12; i++) {
    const x = i * 63 - 12,
      y = 54 + Math.cos(i) * 9;
    masonry(c, x, y + 10, 33, 30);
    dome(c, x + 16, y + 10, 19, 15, "#819d92");
  }
  for (let i = 0; i < 25; i++)
    shrub(c, i * 29, 91 + (i % 3) * 2, 18 + ((i * 7) % 12), "#496b56");
  polygon(
    c,
    [
      [0, 100],
      [680, 97],
      [680, h],
      [0, h],
    ],
    "#82a570",
  );
  polygon(
    c,
    [
      [302, 99],
      [330, 98],
      [426, h],
      [170, h],
    ],
    "#c4a47d",
  );
  polygon(
    c,
    [
      [311, 98],
      [325, 98],
      [385, h],
      [225, h],
    ],
    "#e5c297",
  );
  polygon(
    c,
    [
      [0, 151],
      [680, 128],
      [680, 141],
      [0, 174],
    ],
    "#d0af84",
  );
  for (let k = 0; k < 5; k++) {
    const x = 14 + k * 140;
    polygon(
      c,
      [
        [x, 145],
        [x + 81, 140],
        [x + 115, 153],
        [x + 12, 161],
      ],
      "#496e51",
    );
    polygon(
      c,
      [
        [x, 142],
        [x + 81, 137],
        [x + 115, 150],
        [x + 12, 158],
      ],
      "#70926b",
    );
    for (let j = 0; j < 12; j++)
      oval(
        c,
        x + 10 + ((j * 19) % 79),
        144 + ((j * 7) % 8),
        1.7,
        1.4,
        j % 2 ? "#efb0a0" : "#ffe1a0",
      );
  }
  // A ruined basin becomes a working two-tier fountain.
  oval(c, 292, 129, 47, 10, "#978b69");
  oval(c, 290, 126, 48, 10, "#e9d5a7");
  oval(c, 290, 125, 40, 7, repairs > 0 ? "#84c5bc" : "#ab9b79");
  if (repairs > 0) {
    masonry(c, 286, 98, 7, 26);
    oval(c, 290, 102, 19, 4, "#edddb8");
    oval(c, 290, 91, 9, 3, "#e0c89a");
    for (const d of [-1, 1]) {
      c.beginPath();
      c.moveTo(290, 96);
      c.quadraticCurveTo(290 + d * 23, 60, 290 + d * 29, 122);
      c.strokeStyle = "#d9f6e2";
      c.lineWidth = 2;
      c.stroke();
    }
    line(
      c,
      [
        [290, 96],
        [290, 78],
      ],
      "#f0ffe9",
      2,
    );
  } else
    for (let i = 0; i < 4; i++)
      masonry(c, 267 + i * 11, 120 - (i % 2) * 4, 8, 4);
  // The arch and climbing roses return after the second repair.
  for (const x of [126, 178])
    masonry(c, x, repairs > 1 ? 66 : 95, 9, repairs > 1 ? 52 : 23);
  if (repairs > 1) {
    c.beginPath();
    c.arc(156, 69, 26, Math.PI, TAU);
    c.lineWidth = 7;
    c.strokeStyle = "#cfb58b";
    c.stroke();
    for (let i = 0; i < 19; i++) {
      const a = Math.PI + (i * Math.PI) / 18,
        x = 156 + Math.cos(a) * 28,
        y = 69 + Math.sin(a) * 28;
      oval(c, x, y, 5, 5, "#577949");
      if (i % 2) oval(c, x - 1, y - 2, 2.4, 2.4, "#ed8b87");
    }
  }
  // Glasshouse with painted ribs and transparent panes.
  masonry(c, 403, 112, 92, 6);
  if (repairs > 2) {
    polygon(
      c,
      [
        [400, 95],
        [418, 73],
        [475, 73],
        [498, 94],
        [494, 111],
        [402, 111],
      ],
      "#7eb6ae",
    );
    polygon(
      c,
      [
        [400, 95],
        [418, 73],
        [475, 73],
        [454, 96],
      ],
      "#b9d8bd",
    );
    for (let k = 0; k < 7; k++) {
      const x = 403 + k * 14;
      line(
        c,
        [
          [x, 110],
          [x, 94],
          [Math.min(x + 15, 475), 74],
        ],
        "#d5d8ba",
        2,
      );
    }
    line(
      c,
      [
        [399, 95],
        [499, 94],
      ],
      "#4f766a",
      3,
    );
  } else {
    line(
      c,
      [
        [405, 110],
        [424, 98],
        [444, 111],
      ],
      "#a39173",
      3,
    );
    line(
      c,
      [
        [458, 112],
        [471, 101],
        [491, 112],
      ],
      "#ac987b",
      3,
    );
  }
  masonry(c, 533, 109, 79, 6);
  if (repairs > 3) {
    for (let k = 0; k < 4; k++) masonry(c, 535 + k * 23, 71, 7, 37);
    masonry(c, 530, 65, 86, 7);
    dome(c, 574, 65, 47, 36, "#638e82");
    stone(c, "#e1ba70", 572, 24, 3, 9);
    oval(c, 574, 24, 3, 3, "#f8d68c");
  } else {
    masonry(c, 540, 96, 9, 13);
    masonry(c, 592, 100, 10, 9);
  }
  for (const [x, y, s] of [
    [28, 129, 25],
    [69, 113, 14],
    [644, 129, 27],
    [627, 105, 13],
    [355, 108, 10],
    [206, 117, 11],
  ]) {
    stone(c, "#795c47", x - 2, y - s * 0.65, 4, s * 0.7);
    c.beginPath();
    c.moveTo(x, y - s * 2.2);
    c.bezierCurveTo(
      x - s * 0.16,
      y - s * 1.6,
      x - s * 0.69,
      y - s * 0.7,
      x - s * 0.52,
      y - s * 0.4,
    );
    c.quadraticCurveTo(x, y - s * 0.12, x + s * 0.52, y - s * 0.4);
    c.bezierCurveTo(
      x + s * 0.69,
      y - s * 0.7,
      x + s * 0.16,
      y - s * 1.6,
      x,
      y - s * 2.2,
    );
    c.fillStyle = "#396451";
    c.fill();
    line(
      c,
      [
        [x - s * 0.23, y - s * 0.69],
        [x, y - s * 1.64],
      ],
      "#668968",
      1.6,
    );
  }
  for (let k = 0; k < 18; k++)
    shrub(c, k * 42 - 15, 181 + (k % 3) * 3, 16 + ((k * 9) % 18), "#3d604a");
}
