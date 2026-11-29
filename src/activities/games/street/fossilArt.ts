import { gradient, polygon, ellipse, line, type Brush } from "./art";
import {
  type Street,
  type Dino,
  jumpHeight,
  podAt,
  ZONE_LENGTH,
} from "./fossil";

const YARD = [
  {
    sky: ["#17324b", "#9b7b79", "#ffc27e"],
    haze: "#7b7175",
    dark: "#334857",
    mid: "#445766",
    trim: "#70e8c8",
    deck: "#504d55",
  },
  {
    sky: ["#2a2443", "#986364", "#ffad79"],
    haze: "#805c69",
    dark: "#4e424c",
    mid: "#63515c",
    trim: "#ffb35f",
    deck: "#514554",
  },
  {
    sky: ["#231f46", "#8b485d", "#ff9469"],
    haze: "#724a61",
    dark: "#433548",
    mid: "#59465c",
    trim: "#ff8271",
    deck: "#4b414f",
  },
  {
    sky: ["#252f52", "#699197", "#f6c99a"],
    haze: "#68827c",
    dark: "#355a59",
    mid: "#567a68",
    trim: "#9df6c0",
    deck: "#626863",
  },
];

function backdrop(c: Brush, s: Street) {
  const width = c.canvas.width;
  const t = YARD[s.zone],
    p = s.camera;
  c.fillStyle = gradient(c, 0, 238, ...t.sky);
  c.fillRect(0, 0, width, 410);
  ellipse(c, c.canvas.width * 0.74 - p * 0.022, 78, 40, 40, "#ffdf9c");
  // Distant terrain, stacks and cranes move at different depths.
  const ridge: number[] = [-20, 230];
  for (let x = -20; x <= width + 32; x += 16)
    ridge.push(
      x,
      138 +
        22 * Math.sin((x + p * 0.08) / 64) +
        13 * Math.sin((x + p * 0.08) / 27),
    );
  ridge.push(width + 32, 230);
  polygon(c, t.haze, ridge);
  for (let i = -1; i < Math.ceil(width / 80) + 1; i++) {
    const x = i * 80 - ((p * 0.16) % 80),
      k = i + Math.floor((p * 0.16) / 80) + 2,
      h = 24 + ((k * 37) % 69);
    c.fillStyle = t.dark;
    c.fillRect(x, 206 - h, 67, h + 30);
    if (k % 2) {
      polygon(c, t.dark, [
        x,
        212 - h,
        x + 28,
        190 - h,
        x + 28,
        205 - h,
        x + 51,
        194 - h,
        x + 65,
        208 - h,
      ]);
      c.fillRect(x + 48, 188 - h, 7, 18);
    }
    c.fillStyle = "#eeb180";
    for (let j = 0; j < 3; j++) c.fillRect(x + 8 + j * 17, 215 - h, 6, 4);
  }
  const left = Math.floor((p * 0.43) / 173);
  for (let i = left - 1; i < left + Math.ceil(width / 173) + 1; i++) {
    const x = i * 173 - p * 0.43;
    if (s.zone === 0) {
      line(c, t.dark, 8, [x + 12, 218, x + 14, 68, x + 34, 53, x + 142, 141]);
      line(c, t.mid, 4, [x, 202, x + 32, 66, x + 110, 125]);
      line(c, t.dark, 2, [x + 106, 116, x + 106, 158]);
      line(c, t.dark, 4, [x + 101, 157, x + 107, 163, x + 112, 157]);
      polygon(c, t.mid, [x, 197, x + 52, 197, x + 62, 221, x - 9, 221]);
    } else if (s.zone === 1) {
      // Riveted steel bulkheads with skylights.
      polygon(c, t.dark, [
        x,
        206,
        x,
        129,
        x + 21,
        106,
        x + 135,
        106,
        x + 159,
        130,
        x + 159,
        214,
      ]);
      polygon(c, t.mid, [x + 5, 129, x + 24, 111, x + 132, 111, x + 145, 125]);
      c.fillStyle = "#283943";
      c.fillRect(x + 19, 138, 119, 62);
      for (let j = 0; j < 5; j++)
        line(c, "#806c68", 2, [x + 20, 143 + j * 11, x + 137, 143 + j * 11]);
      c.fillStyle = t.trim;
      c.fillRect(x + 28, 116, 58, 3);
    } else if (s.zone === 3) {
      polygon(c, "#8db8a480", [
        x,
        210,
        x,
        147,
        x + 39,
        92,
        x + 110,
        84,
        x + 158,
        133,
        x + 158,
        209,
      ]);
      line(c, "#9ec8b0", 5, [
        x,
        210,
        x,
        146,
        x + 39,
        92,
        x + 110,
        84,
        x + 158,
        133,
        x + 158,
        210,
      ]);
      line(c, "#667e71", 4, [x + 52, 207, x + 51, 138, x + 66, 90]);
      for (let j = 0; j < 5; j++) {
        const bx = x + j * 29 + 12,
          top = 143 + Math.sin(i + j) * 18;
        polygon(c, "#579b86", [
          bx - 9,
          204,
          bx - 12,
          top + 18,
          bx,
          top,
          bx + 12,
          top + 16,
          bx + 7,
          205,
        ]);
        polygon(c, "#add6ac", [bx - 12, top + 18, bx, top, bx - 1, top + 51]);
      }
    } else {
      polygon(c, t.mid, [x - 10, 213, x + 4, 109, x + 24, 109, x + 41, 213]);
      polygon(c, t.dark, [x + 6, 114, x + 25, 114, x + 36, 211, x + 16, 211]);
      line(c, "#bf756a", 5, [x + 3, 125, x + 26, 125]);
      line(c, t.dark, 6, [x + 15, 106, x + 15, 87, x + 88, 87, x + 98, 99]);
      c.fillStyle = "#564253";
      c.fillRect(x + 57, 165, 99, 50);
      for (let j = 0; j < 5; j++) c.fillRect(x + 58 + j * 18, 155, 6, 12);
    }
  }
  c.fillStyle = "#293c48";
  c.fillRect(0, 210, width, 33);
  const tie = Math.floor((p * 0.7) / 59);
  for (let i = tie - 1; i < tie + Math.ceil(width / 59) + 1; i++) {
    const x = i * 59 - p * 0.7;
    c.fillStyle = t.mid;
    c.fillRect(x, 202, 7, 35);
    line(c, "#9d8f84", 2, [x + 3, 206, x + 61, 212]);
  }
  line(c, t.trim, 3, [0, 239, width, 239]);
  c.fillStyle = gradient(c, 242, 410, t.deck, "#282f40");
  c.fillRect(0, 242, width, 168);
  for (let i = 0; i < 4; i++)
    line(c, "#8f818070", 2, [0, 252 + i * i * 15, width, 252 + i * i * 15]);
  const seam = Math.floor(p / 137);
  for (let i = seam - 3; i < seam + Math.ceil(width / 137) + 3; i++) {
    const x = i * 137 - p;
    line(c, "#262d3b", 3, [
      c.canvas.width / 2 + (x - c.canvas.width / 2) * 0.59,
      241,
      x,
      410,
    ]);
    for (let k = 0; k < 3; k++) {
      const xx = x + k * 28;
      polygon(c, "#97826c", [xx, 391, xx + 12, 391, xx + 5, 398, xx - 7, 398]);
    }
  }
  const gate = ((s.zone + 1) * ZONE_LENGTH - p) * s.zoom;
  if (gate < width + 51 && gate > -40) {
    for (const gx of [gate - 9, gate + 6]) {
      c.fillStyle = "#192c3b";
      c.fillRect(gx, 125, 9, 129);
      c.fillStyle = t.trim;
      c.fillRect(gx + 1, 133, 3, 70);
    }
    c.fillStyle = "#253344";
    c.fillRect(gate - 51, 117, 76, 28);
    line(c, s.clear ? "#99ffcf" : "#ee925e", 5, [
      gate - 32,
      131,
      gate + 7,
      131,
    ]);
    if (s.clear)
      line(c, "#99ffcf", 4, [gate - 3, 123, gate + 7, 131, gate - 3, 139]);
  }
}

function hero(c: Brush, s: Street) {
  const x = s.x - s.camera,
    floor = 239 + s.y * 127,
    scale = 0.81 + 0.22 * s.y,
    height = jumpHeight(s);
  const swing = Math.sin(s.stride) * 6,
    arm = s.attack > 0,
    kick = arm && s.move === "kick",
    heavy = arm && s.move === "strike";
  ellipse(c, x, floor, 23 * scale, 6 * scale, "#1218279c");
  c.save();
  c.translate(x, floor - height);
  c.scale(s.face * scale, scale);
  if (s.grace > 0 && Math.cos(s.grace * 32) > 0.3) c.globalAlpha = 0.6;
  line(c, "#1c2a3c", 10, [-5, -35, -11 + swing, -20, -11 + swing, -4]);
  line(c, "#a35c43", 6, [-5, -33, -11 + swing, -20]);
  line(c, "#283442", 11, [4, -35, 11 - swing, -20, 9 - swing, -4]);
  line(c, "#d59053", 7, [4, -34, 11 - swing, -20]);
  if (kick) {
    line(c, "#23364a", 12, [3, -34, 20, -37, 37, -31]);
    line(c, "#e7a353", 7, [3, -34, 20, -36]);
    polygon(c, "#82f6d9", [29, -38, 46, -33, 47, -28, 30, -28]);
  } else {
    polygon(c, "#70c8bd", [
      3 - swing,
      -7,
      14 - swing,
      -7,
      20 - swing,
      -2,
      20 - swing,
      0,
      3 - swing,
      0,
    ]);
  }
  polygon(c, "#31515c", [
    -18 + swing,
    -7,
    -8 + swing,
    -6,
    -2 + swing,
    -2,
    -3 + swing,
    0,
    -19 + swing,
    0,
  ]);
  polygon(
    c,
    "#243349",
    [-14, -56, -7, -64, 11, -62, 15, -51, 7, -33, -9, -32, -15, -45],
  );
  polygon(c, "#dd9256", [-10, -57, -4, -61, 10, -59, 11, -50, 3, -37, -7, -39]);
  polygon(c, "#67d2c0", [-11, -52, 8, -56, 6, -50, -9, -45]);
  polygon(c, "#213748", [-13, -37, 6, -40, 8, -34, -11, -31]);
  polygon(c, "#f7c784", [-6, -75, 9, -76, 12, -68, 7, -62, -5, -64, -9, -70]);
  polygon(
    c,
    "#263c50",
    [
      -13, -72, -12, -79, -5, -84, 7, -82, 12, -75, 16, -73, 6, -71, -3, -74,
      -9, -70,
    ],
  );
  polygon(c, "#6ff4ce", [0, -78, 10, -77, 14, -74, 0, -74]);
  polygon(
    c,
    "#f08059",
    [-14, -65, -8, -63, -15, -54, -25, -53, -19, -58, -29, -59],
  );
  const elbow = arm ? 17 : 13,
    fist = arm ? (heavy ? 50 : 37) : 17,
    fy = arm ? (heavy ? -67 : -55) : -45;
  line(c, "#233849", 11, [0, -56, elbow, -46, fist, fy]);
  line(c, "#d9985b", 7, [0, -57, elbow, -46]);
  line(c, "#aa6547", 5, [elbow, -45, fist, fy]);
  polygon(c, "#5cdbc6", [
    fist - 5,
    fy - 6,
    fist + 5,
    fy - 7,
    fist + 10,
    fy - 2,
    fist + 6,
    fy + 5,
    fist - 5,
    fy + 4,
  ]);
  if (arm)
    line(c, heavy ? "#ffd792" : "#96ffe3", 3, [
      fist + 9,
      fy - 10,
      fist + 15,
      fy - 4,
      fist + 10,
      fy + 6,
    ]);
  c.restore();
}

function dinosaur(c: Brush, s: Street, e: Dino) {
  const x = e.x - s.camera,
    y = 239 + e.y * 127;
  if (x < -100 || x > c.canvas.width / s.zoom + 100) return;
  const scale =
    (0.71 + 0.26 * e.y) * (e.kind === 2 ? 1.14 : e.kind === 1 ? 0.91 : 1);
  const walk = Math.sin(s.time * (e.kind === 1 ? 11 : 7) + e.id) * 6;
  const shell = ["#56b7ac", "#b78ab6", "#cf9066"][e.kind],
    plate = ["#b9edd2", "#f4bbd8", "#ffcc8a"][e.kind];
  ellipse(c, x, y, 33 * scale, 7 * scale, "#14192a8c");
  if (e.windup > 0) {
    c.strokeStyle = "#ffad61";
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(
      x,
      y,
      40 * scale + (1 - e.windup / 0.66) * 13,
      9,
      0,
      0,
      Math.PI * 2,
    );
    c.stroke();
  }
  if (e.windup > 0 && e.windup <= 0.32) {
    c.fillStyle = "#ffdf76";
    c.beginPath();
    c.moveTo(x, y - 94 * scale);
    c.lineTo(x + 7 * scale, y - 83 * scale);
    c.lineTo(x, y - 72 * scale);
    c.lineTo(x - 7 * scale, y - 83 * scale);
    c.closePath();
    c.fill();
  }
  c.save();
  c.translate(x, y);
  c.scale(scale * e.direction, scale);
  if (!e.health) {
    c.globalAlpha = Math.min(1, e.stun * 4);
    c.rotate(-0.45 * (1 - e.stun));
  } else if (e.stun > 0) c.rotate(-0.11);
  const lift = e.action > 0 ? 9 : e.windup > 0 ? -5 : 0;
  line(c, "#253143", 9, [-9, -30, -17 + walk, -14, -19 + walk, -2]);
  line(c, "#b39780", 4, [-9, -28, -17 + walk, -14]);
  polygon(
    c,
    "#253647",
    [-13, -35, -32, -35, -54, -40, -72, -58, -66, -39, -48, -22, -20, -20],
  );
  polygon(
    c,
    shell,
    [-17, -34, -39, -35, -63, -46, -52, -34, -34, -28, -18, -28],
  );
  polygon(
    c,
    "#233444",
    [-29, -39, -23, -50, -2, -57, 19, -49, 26, -33, 16, -21, -9, -18, -24, -25],
  );
  polygon(
    c,
    shell,
    [-27, -38, -19, -49, 2, -53, 18, -45, 17, -33, 5, -25, -11, -24, -22, -29],
  );
  polygon(c, plate, [-20, -45, -4, -52, 9, -49, 13, -46, -12, -42]);
  for (let i = 0; i < 3; i++)
    polygon(c, plate, [
      -23 + i * 11,
      -46 - i * 2,
      -21 + i * 11,
      -56 - i * 2,
      -14 + i * 11,
      -50 - i * 2,
    ]);
  line(c, "#283949", 10, [1, -29, 8 - walk, -19, 3 - walk, -5, 11 - walk, -3]);
  line(c, shell, 6, [1, -29, 8 - walk, -19, 3 - walk, -6]);
  ellipse(c, 8 - walk, -19, 4, 4, plate);
  polygon(c, "#d6d5b4", [
    -2 - walk,
    -6,
    9 - walk,
    -6,
    15 - walk,
    -1,
    -1 - walk,
    0,
  ]);
  c.translate(lift, e.windup > 0 ? -2 : 0);
  polygon(
    c,
    "#263344",
    [
      10, -41, 16, -56, 28, -64, 45, -60, 56, -52, 57, -41, 47, -35, 31, -36,
      23, -26, 15, -26,
    ],
  );
  polygon(
    c,
    shell,
    [
      14, -42, 19, -54, 30, -60, 44, -57, 52, -51, 53, -44, 40, -43, 35, -48,
      23, -39, 21, -31, 15, -31,
    ],
  );
  polygon(c, plate, [23, -53, 32, -59, 43, -55, 44, -53, 34, -54]);
  polygon(c, "#202e40", [30, -55, 42, -54, 43, -49, 33, -49]);
  c.fillStyle = e.windup > 0 ? "#ff9268" : "#caffd2";
  c.fillRect(35, -53, 6, 2);
  polygon(c, "#d3b99d", [38, -41, 55, -42, 51, -38, 43, -38]);
  if (e.kind === 2) polygon(c, "#fecc83", [39, -55, 56, -70, 47, -54]);
  if (e.kind === 1) polygon(c, "#cf99d1", [21, -57, 13, -73, 34, -58]);
  c.restore();
  if (e.health > 0 && e.health < e.maxHealth) {
    c.fillStyle = "#213346";
    c.fillRect(x - 16, y - 75 * scale, 32, 5);
    c.fillStyle = "#80e9c2";
    c.fillRect(x - 16, y - 75 * scale, (32 * e.health) / e.maxHealth, 5);
  }
}

function amberPod(c: Brush, s: Street) {
  const pod = podAt(s);
  if (!pod) return;
  c.save();
  c.translate(pod.x - s.camera, 239 + pod.y * 127);
  ellipse(c, 0, 1, 26, 6, "#142e386b");
  polygon(
    c,
    "#8e5943",
    [-23, -4, -29, -28, -12, -57, 8, -66, 26, -42, 23, -12, 13, -3],
  );
  polygon(c, "#f1b459", [-22, -7, -25, -27, -10, -53, 6, -60, 3, -26, -4, -8]);
  polygon(c, "#ffdb85", [5, -56, 11, -46, 7, -31, 22, -41, 20, -23, 6, -10]);
  ellipse(c, -2, -29, 12, 7, "#607d65");
  ellipse(c, 8, -35, 8, 7, "#607d65");
  ellipse(c, 11, -36, 2, 2, "#e8fbb6");
  c.restore();
}
function companion(c: Brush, s: Street) {
  if (!s.companion) return;
  c.save();
  c.translate(
    s.x - s.camera - s.face * 37,
    239 + s.y * 127 - 10 + Math.sin(s.time * 5) * 4,
  );
  c.scale(s.face, 1);
  polygon(
    c,
    "#529b8e",
    [-17, -4, -31, -15, -24, -14, -10, -10, 0, -15, 8, -9, 11, -4],
  );
  ellipse(c, -4, -10, 14, 9, "#7fceb9");
  ellipse(c, 9, -18, 10, 8, "#a2e3c0");
  polygon(c, "#dba368", [-6, -17, -4, -27, 2, -17, 4, -26, 8, -20]);
  ellipse(c, 12, -20, 2, 2, "#26474c");
  for (const x of [-10, 1]) line(c, "#90c8ae", 4, [x, -4, x - 1, 1, x + 3, 1]);
  if (s.pulseFlash > 0) {
    c.strokeStyle = "#adffe9";
    c.lineWidth = 2.5;
    c.beginPath();
    c.ellipse(15, -16, (0.43 - s.pulseFlash) * 200 + 8, 14, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}

export function drawStreet(c: Brush, s: Street, motion = true) {
  c.save();
  if (motion && s.shake > 0)
    c.translate(Math.sin(s.time * 96) * s.shake * 11, 0);
  backdrop(c, s);
  c.save();
  c.translate(0, 239 * (1 - s.zoom));
  c.scale(s.zoom, s.zoom);
  amberPod(c, s);
  companion(c, s);
  const actors = [...s.enemies].sort((a, b) => a.y - b.y);
  let drawn = false;
  for (const e of actors) {
    if (!drawn && e.y >= s.y) {
      hero(c, s);
      drawn = true;
    }
    dinosaur(c, s, e);
  }
  if (!drawn) hero(c, s);
  if (motion && (s.counterFlash > 0.55 || (s.attack > 0.14 && s.move !== "jab"))) {
    const prog =
      s.counterFlash > 0.55
        ? 1 - (s.counterFlash - 0.55) / 0.45
        : 1 - (s.attack - 0.14) / 0.2;
    const rx = s.x - s.camera + s.face * 42;
    const ry = 239 + s.y * 127 - 34 - jumpHeight(s);
    c.save();
    c.globalAlpha = Math.max(0, 0.72 * (1 - prog));
    c.strokeStyle = s.counterFlash > 0.55 ? "#ffe380" : "#99ffea";
    c.lineWidth = 3.2 - prog * 2;
    c.beginPath();
    c.ellipse(rx, ry, 14 + prog * 42, 10 + prog * 22, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
  for (const p of s.sparks) {
    const x = p.x - s.camera;
    c.globalAlpha = Math.min(1, p.life * 6);
    line(c, p.color, 3, [x, p.y, x - p.vx * 0.045, p.y - p.vy * 0.045]);
  }
  c.restore();
  if (s.clear) {
    const x = c.canvas.width - 51 + Math.sin(s.time * 5) * 4;
    polygon(c, "#183632", [x - 20, 24, x + 26, 24, x + 26, 59, x - 20, 59]);
    line(c, "#91ffd0", 6, [x - 10, 41, x + 14, 41]);
    line(c, "#91ffd0", 5, [x + 3, 31, x + 15, 41, x + 3, 51]);
  }
  c.restore();
}
