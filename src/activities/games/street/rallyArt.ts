import { bend, FINISH, type Race } from "./rally";
import {
  ellipse,
  gradient,
  line,
  polygon,
  VIEW_H,
  VIEW_W,
  type Brush,
} from "./art";

const COURSES = [
  {
    sky: ["#36205b", "#ce647f", "#ffb477"],
    sun: "#ffe199",
    peaks: "#885177",
    foothill: "#483855",
    ground: "#2b4151",
    verge: "#30495b",
    stripe: "#48e5d0",
  },
  {
    sky: ["#242d61", "#996786", "#ffd3a4"],
    sun: "#fff6c6",
    peaks: "#995a69",
    foothill: "#664655",
    ground: "#58454d",
    verge: "#634c51",
    stripe: "#ffae65",
  },
  {
    sky: ["#121c4d", "#4a5693", "#b17d9d"],
    sun: "#e5e7ff",
    peaks: "#595779",
    foothill: "#383954",
    ground: "#2c3452",
    verge: "#313b57",
    stripe: "#bb9dfb",
  },
];
const PAINT = ["#f28a3e", "#64e0cd", "#ad9cfb", "#ffbf57"];

function coupe(
  c: Brush,
  x: number,
  y: number,
  scale: number,
  paint: string,
  tilt = 0,
  nitro = false,
) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  ellipse(c, 0, -3, 62, 9, "#141828ad");
  c.rotate(tilt * 0.11);
  for (const side of [-1, 1]) {
    c.fillStyle = "#101626";
    c.fillRect(side * 45 - 7, -29, 15, 27);
    c.fillStyle = "#636579";
    c.fillRect(side * 45 - 6, -10, 13, 3);
    if (nitro) {
      polygon(c, "#59e6ff", [
        side * 28 - 7,
        -5,
        side * 28 + 7,
        -5,
        side * 28,
        12,
      ]);
      polygon(c, "#ffffff", [
        side * 28 - 3,
        -5,
        side * 28 + 3,
        -5,
        side * 28,
        4,
      ]);
    }
  }
  polygon(
    c,
    "#161b35",
    [
      -56, -10, -59, -28, -41, -39, -27, -57, 24, -59, 42, -41, 57, -32, 55,
      -11, 39, -5, -40, -5,
    ],
  );
  polygon(
    c,
    paint,
    [
      -56, -14, -54, -30, -38, -38, -25, -54, 22, -55, 39, -39, 53, -31, 53,
      -16, 37, -11, -35, -10,
    ],
  );
  polygon(
    c,
    "#17293d",
    [-32, -38, -21, -50, 19, -51, 31, -38, 24, -35, -22, -35],
  );
  polygon(c, "#69b7c6", [-26, -40, -18, -48, 15, -49, 21, -46, -2, -40]);
  polygon(c, "#c6edf2", [-24, -47, -20, -51, 18, -52, 24, -50]);
  polygon(
    c,
    "#ffffff61",
    [-46, -33, -34, -38, 28, -38, 39, -34, 20, -31, -33, -30],
  );
  polygon(
    c,
    "#30283a",
    [-54, -24, -42, -28, 40, -28, 53, -24, 49, -15, -43, -15],
  );
  for (const side of [-1, 1]) {
    c.fillStyle = "#fb635a";
    c.fillRect(side < 0 ? -48 : 23, -23, 25, 6);
    c.fillStyle = "#fff0b8";
    c.fillRect(side < 0 ? -46 : 25, -22, 18, 2);
  }
  c.fillStyle = "#bcd3d1";
  c.fillRect(-9, -19, 18, 5);
  polygon(
    c,
    "#151e2e",
    [-56, -14, -39, -10, 36, -11, 55, -16, 52, -8, 35, -4, -39, -4, -55, -8],
  );
  c.fillStyle = "#c4aeb8";
  c.fillRect(-27, -8, 54, 2);
  c.restore();
}

function roadside(
  c: Brush,
  x: number,
  y: number,
  scale: number,
  zone: number,
  side: number,
  index: number,
) {
  c.save();
  c.translate(x, y);
  c.scale(scale * side, scale);
  if (index % 3 === 0) {
    polygon(c, "#172538", [-5, 0, 5, 0, 4, -65, 0, -76, -3, -66]);
    polygon(c, "#d7ebd4", [-19, -77, 15, -77, 15, -56, -19, -56]);
    polygon(
      c,
      "#ff874c",
      [-17, -75, -7, -75, 2, -66, -7, -59, -17, -59, -7, -66],
    );
  } else if (zone === 0) {
    polygon(c, "#493a45", [-6, 0, 6, 0, 15, -60, 5, -94, 1, -94, 8, -62]);
    for (let i = 0; i < 6; i++) {
      c.save();
      c.translate(4, -93);
      c.rotate((i - 2.5) * 0.53);
      polygon(
        c,
        i % 2 ? "#185251" : "#23656a",
        [0, 0, 18, -14, 38, -13, 53, -2, 26, -7],
      );
      c.restore();
    }
  } else if (zone === 1) {
    polygon(c, "#684855", [-23, 0, -20, -70, -7, -90, 10, -85, 22, -57, 18, 2]);
    polygon(c, "#ba7a6f", [-20, -70, -7, -90, 10, -85, 6, -41, -12, -17]);
    polygon(c, "#774f60", [5, -44, 10, -85, 22, -57, 18, -12]);
  } else {
    line(c, "#27334b", 6, [0, 0, 0, -91, -24, -102, -36, -100]);
    line(c, "#fce5a3", 4, [-38, -100, -27, -101]);
  }
  c.restore();
}

function mountain(
  c: Brush,
  s: Race,
  horizon: number,
  layer: number,
  color: string,
) {
  const points = [-20, horizon + 8];
  const shift = bend(s.distance) * 75 * layer + s.distance * 0.018;
  for (let x = -20; x <= 660; x += 10) {
    const nx = x + shift,
      tooth = Math.abs(Math.sin(nx * 0.024 + layer));
    points.push(
      x,
      horizon -
        11 -
        layer *
          (11 +
            22 * Math.sin(nx * 0.013) +
            13 * tooth +
            8 * Math.sin(nx * 0.037)),
    );
  }
  points.push(660, horizon + 8);
  polygon(c, color, points);
}

export function drawRace(c: Brush, s: Race) {
  const theme = COURSES[s.stage],
    horizon = 147 + Math.sin(s.distance / 170) * 13;
  c.fillStyle = gradient(c, 0, horizon, ...theme.sky);
  c.fillRect(0, 0, VIEW_W, VIEW_H);
  const sunX = 464 - bend(s.distance) * 28;
  c.save();
  c.beginPath();
  c.arc(sunX, horizon - 73, 37, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = theme.sun;
  c.fillRect(sunX - 38, horizon - 111, 76, 58);
  for (let t = 0; t < 5; t++)
    c.fillRect(sunX - 38, horizon - 51 + t * 4, 76, 3 - t * 0.4);
  c.restore();
  mountain(c, s, horizon, 1.5, theme.peaks);
  mountain(c, s, horizon, 0.7, theme.foothill);
  c.fillStyle = theme.ground;
  c.fillRect(0, horizon, 640, 410 - horizon);
  const curvature = bend(s.distance + 64);
  const view = (z: number) => {
    const p = 32 / (32 + z);
    return {
      p,
      x: 320 + curvature * 190 * (1 - p) ** 2 - s.lateral * 50 * p,
      y: horizon + (385 - horizon) * p,
      w: 326 * p,
    };
  };
  // Nearer bands cover the compressed, distant strips at the horizon.
  for (let i = 72; i >= -1; i--) {
    const z = i * 6 - (s.distance % 6),
      a = view(Math.max(-4, z + 6)),
      b = view(Math.max(-4, z));
    const seg = Math.floor((s.distance + z + 0.1) / 6),
      stripe = ((seg % 4) + 4) % 4 < 2;
    c.fillStyle = stripe ? theme.ground : theme.verge;
    c.fillRect(0, a.y, 640, b.y - a.y + 1);
    polygon(c, stripe ? "#f7e9d1" : "#d96a74", [
      a.x - a.w * 1.085,
      a.y,
      a.x + a.w * 1.085,
      a.y,
      b.x + b.w * 1.085,
      b.y + 1,
      b.x - b.w * 1.085,
      b.y + 1,
    ]);
    polygon(c, stripe ? "#34394c" : "#363b4e", [
      a.x - a.w,
      a.y,
      a.x + a.w,
      a.y,
      b.x + b.w,
      b.y + 1,
      b.x - b.w,
      b.y + 1,
    ]);
    if (stripe)
      for (const lane of [-1 / 3, 1 / 3])
        polygon(c, "#d2cfcc", [
          a.x + a.w * (lane - 0.009),
          a.y,
          a.x + a.w * (lane + 0.009),
          a.y,
          b.x + b.w * (lane + 0.009),
          b.y + 1,
          b.x + b.w * (lane - 0.009),
          b.y + 1,
        ]);
  }
  const mid = view(0);
  const objects: { z: number; draw: () => void }[] = [];
  for (let i = 0; i < 13; i++) {
    const index = Math.floor(s.distance / 30) + i + 1,
      z = index * 30 - s.distance,
      at = view(z);
    for (const side of [-1, 1])
      objects.push({
        z,
        draw: () =>
          roadside(
            c,
            at.x + side * at.w * (1.26 + 0.18 * (index % 2)),
            at.y,
            at.p * 1.6,
            s.stage,
            side,
            index + (side > 0 ? 2 : 0),
          ),
      });
  }
  for (const obj of s.traffic) {
    const z = obj.at - s.distance,
      at = view(z);
    if (z < 0 || z > 400) continue;
    const x = at.x + obj.lane * at.w * 0.64;
    objects.push({
      z,
      draw: () => {
        if (obj.kind === "rival") {
          if (z < 60) {
            c.strokeStyle =
              obj.wake === 1 ? "#ffe388" : obj.wake ? "#82ffed" : "#76d6e390";
            c.lineWidth = 2.5;
            for (const side of [-1, 1]) {
              c.beginPath();
              c.moveTo(x + side * at.w * 0.12, at.y + 4);
              c.lineTo(x + side * at.w * 0.19, at.y + 19);
              c.stroke();
            }
          }
          coupe(c, x, at.y, at.p, PAINT[obj.paint]);
          return;
        }
        c.save();
        c.translate(x, at.y - 17 * at.p);
        c.scale(at.p, at.p);
        ellipse(c, 0, 16, 15, 4, "#1920308a");
        const color =
          obj.kind === "star"
            ? "#ffdb6f"
            : obj.kind === "shield"
              ? "#c5a6ff"
              : "#70f9dc";
        polygon(
          c,
          "#132a43",
          [0, -39, 19, -28, 19, -5, 0, 7, -19, -5, -19, -28],
        );
        polygon(c, color, [0, -35, 15, -26, 15, -7, 0, 3, -15, -7, -15, -26]);
        if (obj.kind === "star") {
          const star: number[] = [];
          for (let i = 0; i < 10; i++) {
            const a = (i * Math.PI) / 5 - Math.PI / 2,
              r = i % 2 ? 5 : 12;
            star.push(Math.cos(a) * r, -16 + Math.sin(a) * r);
          }
          polygon(c, "#62404c", star);
        } else if (obj.kind === "shield")
          polygon(
            c,
            "#584a81",
            [-9, -24, 0, -27, 9, -24, 8, -14, 0, -7, -8, -14],
          );
        else
          polygon(
            c,
            "#286166",
            [1, -30, -8, -15, -2, -15, -4, -5, 8, -20, 2, -20],
          );
        c.restore();
      },
    });
  }
  const toFinish = FINISH - s.distance;
  if (toFinish >= 0 && toFinish < 360) {
    const f = view(toFinish);
    objects.push({
      z: toFinish,
      draw: () => {
        const w = f.w * 2.14,
          h = f.p * 98,
          x = f.x - w / 2;
        c.fillStyle = "#243044";
        c.fillRect(x, f.y - h, 6 * f.p, h);
        c.fillRect(x + w - 6 * f.p, f.y - h, 6 * f.p, h);
        for (let i = 0; i < 20; i++)
          for (let j = 0; j < 2; j++) {
            c.fillStyle = (i + j) % 2 ? "#24283e" : "#fff0cf";
            c.fillRect(
              x + (i * w) / 20,
              f.y - h + j * f.p * 9,
              w / 20 + 0.4,
              9 * f.p,
            );
          }
      },
    });
  }
  objects.sort((a, b) => b.z - a.z).forEach((obj) => obj.draw());
  const carX = mid.x + s.lateral * mid.w * 0.64;
  if (s.shield) {
    c.strokeStyle = "#b7a7ff";
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(carX, 361, 71, 35, 0, 0, Math.PI * 2);
    c.stroke();
  }
  if (s.boost > 0)
    for (let i = 0; i < 12; i++) {
      const phase = (s.elapsed * 2 + i * 0.081) % 1,
        side = i % 2 ? -1 : 1;
      const x = 320 + side * (135 + phase * 230),
        y = 195 + phase * 180;
      line(c, "#9eeaff69", 1 + phase * 2, [
        x,
        y,
        x + side * phase * 23,
        y + phase * 26,
      ]);
    }
  coupe(c, carX, 385, 1.09, "#ef7455", s.tilt, s.boost > 0);
  if (s.flash > 0) {
    c.strokeStyle = "#ff8a70";
    c.lineWidth = s.flash * 24;
    c.strokeRect(3, 3, 634, 404);
  }
  c.fillStyle = "#121c32";
  c.fillRect(0, 402, 640, 8);
  c.fillStyle = theme.stripe;
  c.fillRect(0, 402, (640 * s.distance) / FINISH, 8);
}
