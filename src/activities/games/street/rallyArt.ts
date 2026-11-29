import { bend, JUMP_TIME, nextGate, trackAt, type Race } from "./rally";
import { CARS, sectionAt, TRACKS, type CarId } from "./garage";
import {
  expeditionCar,
  expeditionHorizon,
  expeditionMarker,
} from "./rallyExpeditionArt";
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
  {
    sky: ["#294c64", "#79a7a6", "#ffe0af"],
    sun: "#fff2ca",
    peaks: "#527679",
    foothill: "#294d50",
    ground: "#38564c",
    verge: "#405e53",
    stripe: "#83ed98",
  },
  {
    sky: ["#304671", "#84bacb", "#f5d9c0"],
    sun: "#fff6d7",
    peaks: "#92b7ca",
    foothill: "#6390aa",
    ground: "#aac9d5",
    verge: "#b6d8df",
    stripe: "#8aeaff",
  },
  {
    sky: ["#422a54", "#eb8364", "#ffc98d"],
    sun: "#ffdf88",
    peaks: "#ac5a56",
    foothill: "#85434a",
    ground: "#a66851",
    verge: "#b57656",
    stripe: "#ffce61",
  },
  {
    sky: ["#334a77", "#93c2ca", "#f9d7a8"],
    sun: "#ffebbc",
    peaks: "#97a698",
    foothill: "#698f85",
    ground: "#d2c9a6",
    verge: "#dbcfae",
    stripe: "#70d3cc",
  },
  {
    sky: ["#595575", "#af9aac", "#f1d0ae"],
    sun: "#f9dfab",
    peaks: "#9b9294",
    foothill: "#7d8575",
    ground: "#999579",
    verge: "#ac9e80",
    stripe: "#f5b96b",
  },
  {
    sky: ["#352b4f", "#a95d6c", "#ffb879"],
    sun: "#ffd491",
    peaks: "#90596a",
    foothill: "#583e50",
    ground: "#5e4d53",
    verge: "#6b565a",
    stripe: "#ffad66",
  },
  {
    sky: ["#304a65", "#88aaa9", "#f8e3be"],
    sun: "#ffe8b6",
    peaks: "#91aaa4",
    foothill: "#678a84",
    ground: "#71948e",
    verge: "#799b94",
    stripe: "#ffe39c",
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
  car: CarId = "mercan",
  height = 0,
) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  ellipse(
    c,
    0,
    -3,
    62 - height * 0.25,
    9 - height * 0.04,
    height > 0 ? "#1418286b" : "#141828ad",
  );
  c.translate(0, -height);
  c.rotate(tilt * 0.11);
  if (car === "vasak" || car === "kirlangic") {
    expeditionCar(c, car, paint, nitro);
    c.restore();
    return;
  }
  if (car === "kartal") c.scale(1.13, 0.77);
  if (car === "bora") c.scale(0.92, 1.07);
  if (car === "poyraz") c.scale(1.07, 0.79);
  if (car === "kaya") c.scale(0.96, 1.16);
  if (car === "simsek") c.scale(0.87, 1.03);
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
  if (car === "poyraz") {
    polygon(
      c,
      "#172738",
      [
        -56, -21, -63, -39, -50, -38, -25, -27, 25, -27, 50, -38, 63, -39, 56,
        -21,
      ],
    );
    line(c, "#c0fbff", 2, [-54, -31, -33, -20, 32, -20, 54, -31]);
    line(c, "#d3edf3", 4, [-57, -43, 57, -43]);
  } else if (car === "simsek") {
    polygon(
      c,
      paint,
      [-37, -38, -33, -62, -22, -68, 26, -66, 37, -55, 39, -38],
    );
    polygon(
      c,
      "#22394d",
      [-30, -42, -27, -59, -18, -62, 22, -60, 30, -53, 32, -43],
    );
    line(c, "#e9efd6", 3, [-32, -61, 26, -61]);
    line(c, "#283240", 5, [-43, -63, 39, -63]);
    for (const x of [-43, 33]) c.fillRect(x, -13, 10, 12);
  } else if (car === "kaya") {
    polygon(
      c,
      "#22323b",
      [-49, -18, -48, -57, -36, -70, 33, -70, 48, -58, 49, -20],
    );
    polygon(
      c,
      paint,
      [-46, -20, -45, -57, -33, -67, 30, -67, 44, -55, 46, -20],
    );
    polygon(
      c,
      "#25434d",
      [-39, -44, -38, -54, -29, -62, 27, -62, 37, -53, 38, -44],
    );
    line(c, "#e0d7a0", 4, [-35, -68, 33, -68]);
    ellipse(c, 5, -30, 16, 16, "#172429");
    ellipse(c, 5, -30, 9, 9, "#758f84");
    for (const x of [-42, 33]) {
      c.fillStyle = "#ff956f";
      c.fillRect(x, -34, 8, 12);
    }
  } else if (car === "kartal") {
    for (const side of [-1, 1])
      polygon(c, paint, [
        side * 40,
        -10,
        side * 60,
        -14,
        side * 64,
        -43,
        side * 54,
        -47,
        side * 47,
        -29,
      ]);
    polygon(c, "#223b47", [-67, -48, 65, -48, 63, -40, -64, -40]);
    for (const dx of [-55, 47]) {
      c.fillStyle = "#2f4854";
      c.fillRect(dx, -41, 6, 17);
    }
    line(c, "#b9fff7", 3, [-64, -48, 63, -48]);
    polygon(c, "#ebf6e9", [-4, -61, 3, -61, 7, -27, -6, -27]);
  } else if (car === "bora") {
    polygon(
      c,
      paint,
      [-40, -31, -37, -62, -23, -73, 26, -73, 41, -58, 42, -31],
    );
    polygon(
      c,
      "#284350",
      [-33, -42, -30, -60, -20, -66, 23, -66, 33, -55, 34, -43],
    );
    for (const x of [-27, -9, 9, 27]) {
      ellipse(c, x, -72, 6, 5, "#344340");
      ellipse(c, x, -73, 4, 3, "#ffe5a4");
    }
    line(c, "#382f30", 6, [-44, -60, 44, -60]);
    for (const x of [-50, 40]) {
      c.fillStyle = "#472f2e";
      c.fillRect(x, -17, 11, 16);
    }
  }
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
  stage: number,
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
  } else if (zone === 8 || zone === 9) {
    expeditionMarker(c, zone, index, stage);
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
  } else if (zone === 3 && index % 8 === 1) {
    // The ranger cabin has a lit gable and timber supports above the switchback.
    for (const dx of [-28, 22]) {
      c.fillStyle = "#413d37";
      c.fillRect(dx, -28, 7, 28);
    }
    polygon(c, "#a3744c", [-36, -22, -36, -56, 0, -78, 36, -55, 36, -22]);
    polygon(c, "#5c5344", [5, -23, 5, -72, 36, -55, 36, -22]);
    polygon(
      c,
      "#244640",
      [-45, -55, 0, -87, 45, -56, 37, -51, 0, -76, -38, -48],
    );
    c.fillStyle = "#ffe4a6";
    c.fillRect(-25, -51, 16, 14);
    line(c, "#654837", 2, [-17, -52, -17, -36]);
  } else if (zone === 3) {
    c.fillStyle = "#664737";
    c.fillRect(-4, -37, 8, 37);
    polygon(
      c,
      "#183f3e",
      [
        -31, -16, -12, -49, -24, -46, -9, -75, -17, -70, 0, -107, 16, -72, 10,
        -75, 23, -48, 13, -50, 31, -16,
      ],
    );
    polygon(
      c,
      "#467b66",
      [
        -31, -16, -12, -49, -24, -46, -9, -75, -17, -70, 0, -107, -3, -65, -9,
        -38,
      ],
    );
  } else if (zone === 4 && index % 7 === 1) {
    polygon(c, "#7d5751", [-37, 0, -37, -30, -10, -40, 32, -31, 32, -1]);
    polygon(
      c,
      "#e4efed",
      [-45, -29, -21, -53, 21, -56, 41, -30, 12, -30, -20, -38],
    );
    c.fillStyle = "#ffd78c";
    c.fillRect(-19, -25, 15, 12);
    line(c, "#384657", 3, [23, -41, 23, -63, 33, -63]);
  } else if (zone === 4) {
    polygon(
      c,
      "#5f8ea9",
      [-26, 0, -16, -49, -5, -40, 5, -85, 18, -78, 24, -18, 37, -24, 30, 1],
    );
    polygon(
      c,
      "#d9fbfa",
      [-26, 0, -16, -49, -11, -36, -16, -7, 5, -85, 12, -78, 4, -16],
    );
    polygon(c, "#a3d3df", [5, -85, 18, -78, 20, -52, 12, -64]);
  } else if (zone === 6) {
    polygon(c, "#c4c5af", [-6, 0, -3, -93, 3, -93, 6, 0]);
    const angle = index * 1.37;
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(0, -92);
      c.rotate(angle + (Math.PI * i * 2) / 3);
      polygon(c, "#f6eed5", [-2, 0, -3, -26, 1, -45, 3, -13]);
      c.restore();
    }
    ellipse(c, 0, -92, 5, 4, "#617987");
  } else if (zone === 7) {
    polygon(
      c,
      "#756e67",
      [-23, 0, -19, -72, -27, -78, -27, -88, 23, -88, 23, -78, 16, -72, 20, 0],
    );
    polygon(c, "#c2ad88", [-23, 0, -19, -72, -27, -78, 1, -78, -1, 0]);
    for (const yy of [-17, -35, -54, -70])
      line(c, "#998873", 2, [-19, yy, 16, yy + 1]);
  } else if (zone === 5) {
    polygon(
      c,
      "#763b3d",
      [-28, 0, -21, -26, -13, -35, -15, -83, 13, -85, 20, -71, 11, -44, 29, 0],
    );
    polygon(
      c,
      "#e19a67",
      [
        -21, -26, -13, -35, -15, -83, 13, -85, 10, -70, -3, -66, -4, -43, -10,
        -32,
      ],
    );
    line(c, "#ad5d48", 4, [-13, -60, 6, -58, 15, -61]);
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
  const shift = bend(s.distance, trackAt(s)) * 75 * layer + s.distance * 0.018;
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

export function drawRace(c: Brush, s: Race, reduceMotion = false) {
  const track = trackAt(s);
  const scenery = TRACKS[track].scenery;
  const theme = COURSES[scenery];
  const section = sectionAt(track, s.distance);
  const height = c.canvas.height;
  const playerY = height - 25;
  const horizon =
    height * (147 / VIEW_H) +
    Math.sin(s.distance / (track === "cam" ? 82 : 170)) *
      (track === "buz" ? 4 : 13);
  c.fillStyle = gradient(c, 0, horizon, ...theme.sky);
  c.fillRect(0, 0, VIEW_W, height);
  const sunX = 464 - bend(s.distance, track) * 28;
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
  if (track === "lav" || track === "bogaz") {
    expeditionHorizon(c, track, s.distance, horizon, s.stage);
  } else if (track === "buz") {
    for (let i = -1; i < 6; i++) {
      const x = i * 138 - ((s.distance * 0.045) % 138);
      const height = 70 + 23 * Math.sin(i + 1);
      polygon(c, "#83a3bd", [
        x - 95,
        horizon + 1,
        x,
        horizon - height,
        x + 82,
        horizon + 1,
      ]);
      polygon(c, "#e4f6f6", [
        x - 39,
        horizon - height * 0.58,
        x,
        horizon - height,
        x + 34,
        horizon - height * 0.61,
        x + 13,
        horizon - height * 0.67,
        x + 4,
        horizon - height * 0.6,
        x - 8,
        horizon - height * 0.76,
      ]);
    }
  } else if (track === "kemer") {
    const shift = (s.distance * 0.13) % 120;
    c.save();
    c.lineWidth = 8;
    c.strokeStyle = "#998d81";
    for (let i = -1; i < 8; i++) {
      const x = i * 120 - shift,
        y = horizon + 12;
      c.beginPath();
      c.arc(x, y, 56, Math.PI, 2 * Math.PI);
      c.stroke();
      c.fillStyle = "#a89985";
      c.fillRect(x - 61, y - 63, 121, 10);
      c.fillRect(x + 55, y - 59, 10, 65);
    }
    c.restore();
  } else if (track === "kanyon") {
    for (let i = -1; i < 5; i++) {
      const x = i * 180 - ((s.distance * 0.09) % 180);
      polygon(c, "#ad6056", [
        x - 42,
        horizon,
        x - 30,
        horizon - 27,
        x - 23,
        horizon - 57,
        x + 28,
        horizon - 57,
        x + 35,
        horizon - 26,
        x + 57,
        horizon,
      ]);
      polygon(c, "#ce7b60", [
        x - 23,
        horizon - 57,
        x + 28,
        horizon - 57,
        x + 25,
        horizon - 50,
        x - 20,
        horizon - 48,
      ]);
    }
  }
  mountain(c, s, horizon, 0.7, theme.foothill);
  c.fillStyle = theme.ground;
  c.fillRect(0, horizon, 640, height - horizon);
  const curvature = bend(s.distance + 64, track);
  const view = (z: number) => {
    const p = 32 / (32 + z);
    return {
      p,
      x: 320 + curvature * 190 * (1 - p) ** 2 - s.lateral * 50 * p,
      y: horizon + (playerY - horizon) * p,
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
    const asphalt =
      track === "buz"
        ? stripe
          ? "#759da9"
          : "#7da3ad"
        : track === "cam" || section?.surface === "gravel"
          ? stripe
            ? "#6b6156"
            : "#70665b"
          : track === "kanyon" || section?.surface === "sand"
            ? stripe
              ? "#8b6152"
              : "#8e6555"
            : stripe
              ? "#34394c"
              : "#363b4e";
    polygon(c, asphalt, [
      a.x - a.w,
      a.y,
      a.x + a.w,
      a.y,
      b.x + b.w,
      b.y + 1,
      b.x - b.w,
      b.y + 1,
    ]);
    if (track === "buz") {
      // Long pearly reflections run parallel to the ice, broken by fine seams.
      const glint = 0.62 + Math.sin(seg * 0.28) * 0.06;
      polygon(c, "#e6ffff36", [
        a.x + a.w * glint,
        a.y,
        a.x + a.w * (glint + 0.07),
        a.y,
        b.x + b.w * (glint + 0.09),
        b.y + 1,
        b.x + b.w * (glint - 0.02),
        b.y + 1,
      ]);
      if (seg % 8 === 3) {
        line(c, "#ddf8f48f", Math.max(0.5, a.p * 1.5), [
          a.x - a.w * 0.88,
          a.y,
          b.x - b.w * 0.69,
          b.y,
          b.x - b.w * 0.57,
          b.y - 2 * a.p,
        ]);
      }
    } else if (
      (track === "cam" ||
        track === "kanyon" ||
        section?.surface === "gravel" ||
        section?.surface === "sand") &&
      seg % 4 !== 0
    ) {
      for (const rut of [-0.71, -0.58, 0.57, 0.7]) {
        polygon(c, "#382f3038", [
          a.x + a.w * rut,
          a.y,
          a.x + a.w * (rut + 0.018),
          a.y,
          b.x + b.w * (rut + 0.018),
          b.y + 1,
          b.x + b.w * rut,
          b.y + 1,
        ]);
      }
    }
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
            scenery,
            side,
            index + (side > 0 ? 2 : 0),
            s.stage,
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
        if (obj.kind === "rock") {
          c.save();
          c.translate(x, at.y);
          c.scale(at.p, at.p);
          ellipse(c, 0, 0, 36, 6, "#231f32a8");
          polygon(
            c,
            "#574958",
            [
              -31, -1, -26, -12, -13, -24, 2, -21, 12, -7, 22, -13, 30, -5, 32,
              0,
            ],
          );
          polygon(
            c,
            "#ba8a81",
            [-26, -12, -13, -24, 2, -21, -3, -16, -11, -17, -21, -10],
          );
          c.restore();
          return;
        }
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
  const gate = nextGate(s);
  if (gate && gate.at - s.distance < 410) {
    const z = gate.at - s.distance,
      v = view(z);
    objects.push({
      z,
      draw: () => {
        c.save();
        c.translate(v.x + v.w * gate.lane * 0.64, v.y);
        c.scale(v.p, v.p);
        if (gate.style === "ramp") {
          polygon(c, "#352f41", [-58, 6, -52, -30, 51, -30, 58, 6]);
          polygon(c, "#ab7657", [-55, 2, -50, -25, 49, -25, 54, 2]);
          for (const y of [-15, -3])
            line(c, "#fff0b2", 4, [-20, y, 0, y - 8, 20, y]);
          line(c, "#ffae64", 4, [-54, 3, -50, -27, 50, -27, 55, 3]);
          c.restore();
          return;
        }
        if (gate.style === "beacon") {
          for (const dx of [-52, 52]) {
            polygon(c, "#254a59", [
              dx - 9,
              0,
              dx - 4,
              -42,
              dx + 5,
              -42,
              dx + 10,
              0,
            ]);
            line(c, "#fff1bf", 4, [dx - 5, -19, dx + 5, -19]);
            ellipse(c, dx, -47, 10, 10, "#243b4d");
            ellipse(c, dx, -47, 7, 7, gate.second ? "#ffdc72" : "#8ff4ed");
            if (gate.second) ellipse(c, dx, -63, 5, 5, "#ffdc72");
          }
          line(c, "#fff3b8", 3, [-42, -2, 43, -2]);
          c.restore();
          return;
        }
        const ink =
          gate.style === "cam"
            ? "#96ffa4"
            : gate.style === "buz"
              ? "#95fbff"
              : "#ffda72";
        polygon(c, "#152f3e", [-61, 1, -46, -10, 46, -10, 61, 1]);
        for (const dx of [-30, 0, 30]) {
          polygon(c, ink, [dx - 11, -2, dx, -9, dx + 11, -2, dx, -5]);
        }
        if (gate.style !== "buz") {
          for (const dx of [-54, 54]) {
            line(c, "#22383e", 7, [dx, 0, dx, -57]);
            line(c, ink, 4, [dx, -2, dx, -54]);
            polygon(c, ink, [dx, -58, dx + Math.sign(-dx) * 20, -55, dx, -42]);
          }
          if (gate.style === "kanyon") {
            line(c, ink, 3, [-54, -58, 54, -58]);
            ellipse(c, 0, -58, 13, 13, "#203543");
            ellipse(c, 0, -58, 10, 10, ink);
            line(c, "#523e38", 2, [0, -66, 0, -58, 6, -55]);
          }
        }
        c.restore();
      },
    });
  }
  const toFinish = s.finish - s.distance;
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
  if (s.gateFlash > 0) {
    const age = 1 - s.gateFlash / 1.1;
    c.save();
    c.globalAlpha = 0.65 * (1 - age);
    c.strokeStyle = theme.stripe;
    for (let echo = 0; echo < 2; echo++) {
      const spread = 55 + (reduceMotion ? 18 : age * 75) + echo * 13;
      c.lineWidth = 3 - echo;
      c.beginPath();
      c.ellipse(carX, playerY - 7, spread, spread * 0.18, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  }
  if (s.shield) {
    c.strokeStyle = "#b7a7ff";
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(carX, playerY - 24, 71, 35, 0, 0, Math.PI * 2);
    c.stroke();
  }
  if (s.draft > 0.12 && !reduceMotion) {
    // Rüzgâr koridoru çizgileri: öndeki rakibin arkasında nitro dolarken hava akışını gösterir.
    c.save();
    c.globalAlpha = Math.min(0.75, 0.2 + s.draft * 0.55);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const flow = ((s.elapsed * 3.4 + k * 0.33) % 1);
        const y0 = playerY - 96 + flow * 68;
        line(
          c,
          s.draft > 0.75 ? "#ffe388" : "#82ffed",
          1.5 + s.draft * 1.5,
          [
            carX + side * (22 + flow * 28),
            y0,
            carX + side * (34 + flow * 36),
            y0 + 18,
          ],
        );
      }
    }
    c.restore();
  }
  if (Math.abs(s.tilt) > 0.16 && s.air <= 0 && !reduceMotion) {
    // Sert şerit geçişinde arka lastik tozu / dumanı.
    for (const side of [-1, 1]) {
      ellipse(
        c,
        carX + side * 44 - s.tilt * 10,
        playerY - 3,
        8 + Math.abs(s.tilt) * 8,
        4 + Math.abs(s.tilt) * 3,
        "#e2e8f055",
      );
    }
  }
  if (s.boost > 0 && !reduceMotion)
    for (let i = 0; i < 16; i++) {
      const phase = (s.elapsed * 2.4 + i * 0.062) % 1,
        side = i % 2 ? -1 : 1;
      const x = 320 + side * (128 + phase * 240),
        y = horizon + (0.18 + phase * 0.78) * (playerY - horizon);
      line(c, i % 3 === 0 ? "#ffe58f88" : "#9eeaff78", 1.2 + phase * 2.4, [
        x,
        y,
        x + side * phase * 28,
        y + phase * 30,
      ]);
    }
  coupe(
    c,
    carX,
    playerY,
    1.09,
    CARS[s.car].paint,
    reduceMotion ? 0 : s.tilt,
    s.boost > 0,
    s.car,
    Math.sin((Math.PI * s.air) / JUMP_TIME) * (reduceMotion ? 14 : 52),
  );
  if (s.flash > 0) {
    c.strokeStyle = "#ff8a70";
    c.lineWidth = s.flash * 24;
    c.strokeRect(3, 3, 634, height - 6);
  }
  c.fillStyle = "#121c32";
  c.fillRect(0, height - 8, 640, 8);
  c.fillStyle = theme.stripe;
  c.fillRect(0, height - 8, (640 * s.distance) / s.finish, 8);
}
