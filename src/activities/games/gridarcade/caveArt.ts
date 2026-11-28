import { CAVE_COLS, type Cave } from "./cave";
import { HEIGHT, WIDTH, polygon } from "./types";

const TILE = 34,
  X = 13,
  Y = 12;
export function cavePoint(g: Cave): [number, number] {
  return [
    X + ((g.player % CAVE_COLS) + 0.5) * TILE,
    Y + (Math.floor(g.player / CAVE_COLS) + 0.5) * TILE,
  ];
}
const tiles = new Map<string, HTMLCanvasElement>();
function atlas(symbol: string, variant: number): HTMLCanvasElement {
  const key = symbol + variant;
  const old = tiles.get(key);
  if (old) return old;
  const art = document.createElement("canvas");
  art.width = TILE;
  art.height = TILE;
  const c = art.getContext("2d")!;
  c.fillStyle = "#101d28";
  c.fillRect(0, 0, TILE, TILE);
  c.fillStyle = "#142631";
  c.fillRect(2, 1, 29, 30);
  if (variant === 2) {
    c.strokeStyle = "#203743";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, 21);
    c.lineTo(11, 21);
    c.lineTo(17, 15);
    c.lineTo(34, 15);
    c.stroke();
  }
  if (symbol === "#") {
    c.fillStyle = "#39434a";
    c.fillRect(0, 0, 34, 32);
    polygon(c, "#647078", [
      [0, 3],
      [4, 0],
      [32, 0],
      [28, 4],
      [6, 5],
      [3, 10],
      [0, 11],
    ]);
    polygon(c, "#444e52", [
      [4, 9],
      [8, 5],
      [29, 4],
      [32, 7],
      [30, 24],
      [25, 27],
      [3, 29],
    ]);
    polygon(c, "#242e37", [
      [1, 33],
      [1, 29],
      [25, 26],
      [30, 23],
      [32, 4],
      [34, 3],
      [34, 31],
      [29, 34],
    ]);
    c.fillStyle = "#858682";
    c.fillRect(5, 8, 2, 2);
    c.fillRect(27, 23, 2, 2);
    if (variant === 0) {
      c.fillStyle = "#b08a57";
      c.fillRect(7, 25, 9, 2);
      c.fillRect(18, 25, 4, 2);
    }
    if (variant === 3)
      for (let n = 0; n < 3; n++) {
        c.fillStyle = "#273139";
        c.fillRect(9, 10 + n * 4, 14, 2);
      }
  }
  if (symbol === ".") {
    c.fillStyle = ["#724a37", "#80533d", "#78503b", "#78513f"][variant];
    c.fillRect(0, 0, 34, 34);
    polygon(c, "#956247", [
      [0, 3],
      [14, 1],
      [19, 5],
      [8, 6],
      [4, 11],
      [0, 10],
    ]);
    polygon(c, "#5d4034", [
      [0, 24],
      [9, 21],
      [16, 24],
      [21, 19],
      [30, 21],
      [34, 15],
      [34, 21],
      [28, 25],
      [21, 23],
      [16, 28],
      [8, 25],
      [0, 29],
    ]);
    polygon(c, "#ba8052", [
      [6 + variant, 14],
      [11 + variant, 10],
      [17 + variant, 10],
      [12 + variant, 13],
    ]);
    c.fillStyle = "#c48a59";
    c.fillRect(22, 4 + variant, 3, 2);
    c.fillStyle = "#563b32";
    c.fillRect(25, 11 + variant, 3, 2);
    c.fillRect(9, 30, 4, 2);
  }
  if (symbol === "O") {
    c.fillStyle = "#070e14";
    c.beginPath();
    c.ellipse(17, 29, 14, 4, 0, 0, Math.PI * 2);
    c.fill();
    polygon(c, "#526574", [
      [3, 15],
      [7, 7],
      [16, 3],
      [26, 7],
      [31, 15],
      [29, 24],
      [22, 29],
      [10, 29],
      [3, 23],
    ]);
    polygon(c, "#9babb2", [
      [3, 16],
      [7, 7],
      [16, 3],
      [26, 7],
      [19, 10],
      [12, 11],
      [8, 18],
    ]);
    polygon(c, "#697e8a", [
      [19, 10],
      [26, 7],
      [31, 15],
      [26, 17],
      [21, 14],
      [14, 20],
      [8, 18],
      [12, 11],
    ]);
    polygon(c, "#374c5b", [
      [3, 23],
      [10, 24],
      [17, 21],
      [26, 17],
      [31, 15],
      [29, 24],
      [22, 29],
      [10, 29],
    ]);
    polygon(c, "#cfccc1", [
      [6, 12],
      [8, 7],
      [16, 4],
      [20, 5],
      [13, 7],
    ]);
  }
  if(symbol === "S") {
    polygon(c,"#394e52",[[3,24],[10,19],[27,19],[31,23],[25,29],[8,29]]);
    polygon(c,"#d4b06d",[[6,23],[10,20],[26,20],[28,23],[24,26],[9,26]]);
    c.strokeStyle="#506377"; c.lineWidth=4; c.beginPath(); c.moveTo(15,23);c.lineTo(21,11);c.stroke();
    c.fillStyle="#fcbe65";c.beginPath();c.arc(22,10,4.8,0,Math.PI*2);c.fill();
  }
  if(symbol === "D") {
    c.fillStyle="#55636c";c.fillRect(0,1,34,32);
    for(let i=0;i<4;i++){c.fillStyle="#81909a";c.fillRect(2,3+7*i,30,3);c.fillStyle="#303d48";c.fillRect(2,6+7*i,30,3);}
    polygon(c,"#d4aa61",[[11,14],[16,10],[23,14],[23,21],[16,24],[11,20]]);
    c.fillStyle="#5b4c37";c.fillRect(15,14,3,6);
  }
  if (symbol === "C") {
    const glow = c.createRadialGradient(17, 17, 3, 17, 17, 16);
    glow.addColorStop(0, "#69ffdf80");
    glow.addColorStop(1, "#32adbc00");
    c.fillStyle = glow;
    c.fillRect(0, 0, 34, 34);
    polygon(c, "#4cccc3", [
      [17, 4],
      [26, 12],
      [24, 22],
      [17, 29],
      [8, 20],
      [8, 12],
    ]);
    polygon(c, "#b1fff1", [
      [17, 4],
      [19, 13],
      [10, 16],
      [8, 12],
    ]);
    polygon(c, "#f5ffcb", [
      [17, 4],
      [26, 12],
      [19, 13],
    ]);
    polygon(c, "#268aa0", [
      [26, 12],
      [24, 22],
      [17, 29],
      [19, 13],
    ]);
  }
  if (symbol === "E" || symbol === "open") {
    const open = symbol === "open";
    c.fillStyle = "#9b7045";
    c.fillRect(1, 1, 32, 32);
    c.fillStyle = "#d8ac65";
    c.fillRect(3, 2, 28, 3);
    c.fillStyle = "#1a2833";
    c.fillRect(5, 7, 24, 23);
    c.fillStyle = open ? "#20596b" : "#505961";
    c.fillRect(8, 9, 18, 18);
    if (open) {
      polygon(c, "#a5ffec", [
        [11, 16],
        [17, 10],
        [23, 16],
        [19, 16],
        [19, 23],
        [15, 23],
        [15, 16],
      ]);
    } else {
      c.fillStyle = "#282e35";
      c.fillRect(16, 9, 2, 18);
      c.fillStyle = "#eb9656";
      c.fillRect(11, 15, 3, 3);
      c.fillRect(20, 15, 3, 3);
    }
    c.fillStyle = "#e4ac66";
    for (let i = 0; i < 3; i++) c.fillRect(6 + i * 8, 29, 4, 2);
  }
  tiles.set(key, art);
  return art;
}

export function drawCave(
  c: CanvasRenderingContext2D,
  g: Cave,
  reduced = false,
) {
  c.fillStyle = "#20272d";
  c.fillRect(0, 0, WIDTH, HEIGHT);
  c.fillStyle = "#0a141c";
  c.fillRect(X - 5, Y - 5, CAVE_COLS * TILE + 10, 10 * TILE + 12);
  for (const [i, tile] of g.cells.entries()) {
    const display = tile === "E" && g.cores === g.needed ? "open" : tile;
    const px = X + (i % CAVE_COLS) * TILE,
      py = Y + Math.floor(i / CAVE_COLS) * TILE;
    c.drawImage(
      atlas(display, (i * 7 + Math.floor(i / CAVE_COLS)) % 4),
      px,
      py,
    );
    if (g.falling.has(i - CAVE_COLS) && (tile === " " || i === g.player)) {
      c.fillStyle = "#d6794055";
      c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      c.strokeStyle = "#ffe5a3";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(px + 8, py + 9);
      c.lineTo(px + TILE * 0.5, py + 17);
      c.lineTo(px + TILE - 8, py + 9);
      c.stroke();
    }
    if (!reduced && tile === "C" && (g.clock + i) % 2.6 < 0.45) {
      const pulse = Math.sin((Math.PI * ((g.clock + i) % 2.6)) / 0.45);
      c.strokeStyle = "#eefff4";
      c.beginPath();
      c.moveTo(px + 21 - 4 * pulse, py + 9);
      c.lineTo(px + 21 + 4 * pulse, py + 9);
      c.moveTo(px + 21, py + 9 - 4 * pulse);
      c.lineTo(px + 21, py + 9 + 4 * pulse);
      c.stroke();
    }
  }
  const [px, py] = cavePoint(g);
  if (g.dodgeUntil > g.clock) {
    c.strokeStyle = "#ffdd75";
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(px, py + 4, 17, 13, 0, 0, 2 * Math.PI);
    c.stroke();
  }
  c.save();
  c.translate(px, py);
  const facing = {
    right: 0,
    down: Math.PI / 2,
    left: Math.PI,
    up: -Math.PI / 2,
  }[g.facing];
  c.save();
  c.rotate(facing);
  const light = c.createLinearGradient(0, 0, 56, 0);
  light.addColorStop(0, "#ffe6a866");
  light.addColorStop(1, "#ffe6a800");
  c.fillStyle = light;
  c.beginPath();
  c.moveTo(6, -7);
  c.lineTo(60, -22);
  c.lineTo(60, 10);
  c.closePath();
  c.fill();
  c.restore();
  c.fillStyle = "#080d14";
  c.beginPath();
  c.ellipse(1, 11, 13, 5, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#384c5a";
  c.fillRect(-10, 5, 8, 8);
  c.fillRect(3, 5, 7, 8);
  c.fillStyle = "#dca466";
  c.fillRect(-11, -3, 5, 8);
  c.fillRect(7, -3, 5, 8);
  polygon(c, "#cb7342", [
    [-8, -4],
    [7, -5],
    [9, 4],
    [5, 8],
    [-6, 8],
    [-9, 4],
  ]);
  c.fillStyle = "#f6b569";
  c.fillRect(-5, 0, 11, 3);
  c.fillStyle = "#233e50";
  c.fillRect(-2, 0, 4, 4);
  polygon(c, "#edd2a0", [
    [-10, -8],
    [-8, -14],
    [-3, -17],
    [5, -16],
    [10, -11],
    [10, -5],
    [5, -1],
    [-6, -1],
  ]);
  polygon(c, "#48657a", [
    [-8, -10],
    [-4, -12],
    [5, -12],
    [8, -9],
    [6, -5],
    [-5, -5],
    [-8, -7],
  ]);
  c.fillStyle = "#92eef3";
  c.fillRect(-4, -11, 5, 2);
  c.fillStyle = "#fff1b3";
  c.fillRect(g.facing === "left" ? -11 : 6, -13, 5, 3);
  c.restore();
  c.strokeStyle = "#8a7253";
  c.lineWidth = 1;
  c.strokeRect(X - 3.5, Y - 3.5, CAVE_COLS * TILE + 7, 10 * TILE + 7);
}
