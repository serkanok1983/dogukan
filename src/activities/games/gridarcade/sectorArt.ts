import { COLS, LAND, ROWS, type Sector } from "./sector";
import { HEIGHT, WIDTH, polygon } from "./types";

const X = 11,
  Y = 11,
  TILE = 17.8;
export function sectorPoint(g: Sector): [number, number] {
  return [
    X + ((g.player % COLS) + 0.5) * TILE,
    Y + (Math.floor(g.player / COLS) + 0.5) * TILE,
  ];
}

const cache = new WeakMap<Sector, { art: HTMLCanvasElement; score: number }>();
function chart(g: Sector): HTMLCanvasElement {
  const old = cache.get(g);
  if (old?.score === g.score) return old.art;
  const art = old?.art ?? document.createElement("canvas");
  art.width = WIDTH;
  art.height = HEIGHT;
  const c = art.getContext("2d")!;
  c.fillStyle = "#070d20";
  c.fillRect(0, 0, WIDTH, HEIGHT);
  const nebula = c.createRadialGradient(275, 172, 15, 195, 153, 300);
  nebula.addColorStop(0, "#41386d");
  nebula.addColorStop(0.56, "#182341");
  nebula.addColorStop(1, "#090c21");
  c.fillStyle = nebula;
  c.fillRect(X, Y, COLS * TILE, ROWS * TILE);
  for (let i = 0; i < 110; i++) {
    c.fillStyle = i % 7 === 0 ? "#b4d8ff" : "#687aa1";
    c.fillRect(
      14 + ((i * 967) % 435),
      13 + ((i * 397) % 331),
      i % 7 === 0 ? 2 : 1,
      1,
    );
  }
  c.save();
  c.translate(295, 139);
  c.rotate(-0.29);
  const planet = c.createRadialGradient(-21, -28, 5, 8, 12, 51);
  planet.addColorStop(0, "#d1a5a4");
  planet.addColorStop(0.27, "#ae818f");
  planet.addColorStop(0.66, "#6a547b");
  planet.addColorStop(1, "#2d294b");
  c.fillStyle = planet;
  c.beginPath();
  c.arc(0, 0, 45, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 9; i++) {
    c.strokeStyle = i % 2 ? "#b093a240" : "#5c496b66";
    c.lineWidth = 2 + ((i * 7) % 5);
    c.beginPath();
    c.ellipse(0, -53 + i * 13, 60, 9, 0, 0, Math.PI);
    c.stroke();
  }
  c.restore();
  c.strokeStyle = "#cc95aa";
  c.lineWidth = 3;
  c.beginPath();
  c.ellipse(0, 3, 70, 14, 0, -0.52, Math.PI + 0.52);
  c.stroke();
  c.strokeStyle = "#796987";
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(0, 4, 76, 17, 0, -0.54, Math.PI + 0.54);
  c.stroke();
  c.restore();
  c.strokeStyle = "#96cdf315";
  c.lineWidth = 0.8;
  for (let col = 0; col <= COLS; col++) {
    c.beginPath();
    c.moveTo(X + col * TILE, Y);
    c.lineTo(X + col * TILE, Y + ROWS * TILE);
    c.stroke();
  }
  for (let row = 0; row <= ROWS; row++) {
    c.beginPath();
    c.moveTo(X, Y + row * TILE);
    c.lineTo(X + COLS * TILE, Y + row * TILE);
    c.stroke();
  }
  for (let i = 0; i < g.cells.length; i++) {
    if (g.cells[i] !== LAND) continue;
    const col = i % COLS,
      row = Math.floor(i / COLS),
      x = X + col * TILE,
      y = Y + row * TILE;
    const edge = !row || !col || row === ROWS - 1 || col === COLS - 1;
    c.fillStyle = edge ? "#17394c" : (row + col) % 3 ? "#215a70" : "#245e74";
    c.fillRect(x, y, TILE + 0.3, TILE + 0.3);
    c.fillStyle = edge ? "#376b79" : "#34788a";
    c.fillRect(x + 1, y + 1, TILE - 2, 1.3);
    c.fillStyle = "#153f58";
    c.fillRect(x + 1, y + TILE - 2.2, TILE - 2, 1.8);
    if (edge && i % 3 === 0) {
      polygon(c, "#6798a1", [
        [x + 4, y + 8],
        [x + 8, y + 4],
        [x + 12, y + 4],
        [x + 8, y + 8],
      ]);
      c.fillStyle = "#d0ba83";
      c.fillRect(x + 4, y + 12, 5, 1.5);
    }
    c.fillStyle = "#86f8e7";
    if (col < COLS - 1 && g.cells[i + 1] !== LAND)
      c.fillRect(x + TILE - 1.5, y, 1.7, TILE);
    if (col > 0 && g.cells[i - 1] !== LAND) c.fillRect(x, y, 1.6, TILE);
    if (row < ROWS - 1 && g.cells[i + COLS] !== LAND)
      c.fillRect(x, y + TILE - 1.7, TILE, 1.7);
    if (row > 0 && g.cells[i - COLS] !== LAND) c.fillRect(x, y, TILE, 1.5);
  }
  c.strokeStyle = "#51909a";
  c.strokeRect(X - 2, Y - 2, COLS * TILE + 4, ROWS * TILE + 4);
  cache.set(g, { art, score: g.score });
  return art;
}

export function drawSector(
  c: CanvasRenderingContext2D,
  g: Sector,
  reduced = false,
) {
  c.drawImage(chart(g), 0, 0);
  for(const i of g.relays) {
    const x=X+(i%COLS+.5)*TILE, y=Y+(Math.floor(i/COLS)+.5)*TILE;
    c.save(); c.translate(x,y);
    c.fillStyle="#765329";c.strokeStyle="#ffe6a2";c.lineWidth=1.8;
    c.beginPath();c.moveTo(0,-8);c.lineTo(7,-3);c.lineTo(7,4);c.lineTo(0,8);c.lineTo(-7,4);c.lineTo(-7,-3);c.closePath();c.fill();c.stroke();
    polygon(c,"#fff4b8",[[1,-5],[-4,1],[0,1],[-1,5],[4,-1],[1,-1]]);
    c.restore();
  }
  if (g.frostCell !== null) {
    const x = X + ((g.frostCell % COLS) + 0.5) * TILE,
      y = Y + (Math.floor(g.frostCell / COLS) + 0.5) * TILE;
    c.save();
    c.translate(x, y);
    c.fillStyle = "#193849";
    c.strokeStyle = "#afeaff";
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, 0, TILE * 0.59, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    for (let j = 0; j < 6; j++) {
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -6);
      c.moveTo(-2, -4);
      c.lineTo(0, -3);
      c.lineTo(2, -4);
      c.stroke();
      c.rotate(Math.PI / 3);
    }
    c.restore();
  }
  if (g.trail.length) {
    c.lineJoin = "round";
    c.lineCap = "round";
    c.beginPath();
    for (const [idx, cell] of [g.anchor, ...g.trail].entries()) {
      const px = X + ((cell % COLS) + 0.5) * TILE,
        py = Y + (Math.floor(cell / COLS) + 0.5) * TILE;
      if (idx === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.strokeStyle = "#f48c2270";
    c.lineWidth = 8;
    c.stroke();
    c.strokeStyle = "#ffda71";
    c.lineWidth = 3;
    c.stroke();
    c.strokeStyle = "#fff7ca";
    c.lineWidth = 1;
    c.stroke();
  }
  for (const [n, e] of g.enemies.entries()) {
    const x = X + e.x * TILE,
      y = Y + e.y * TILE;
    c.save();
    c.translate(x, y);
    const aura = c.createRadialGradient(0, 0, 2, 0, 0, 22);
    aura.addColorStop(0, "#ff6992cc");
    aura.addColorStop(1, "#fb3f8100");
    c.fillStyle = aura;
    c.fillRect(-22, -22, 44, 44);
    if (g.freeze > 0) {
      c.strokeStyle = "#c8ffff";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 0, 15, 0, Math.PI * 2);
      c.stroke();
    }
    c.rotate(
      reduced || g.freeze > 0 ? Math.PI / 4 : g.clock * (n % 2 ? -1.8 : 1.6),
    );
    for (let j = 0; j < 3; j++) {
      polygon(c, g.freeze > 0 ? "#90d6f5" : "#ef648d", [
        [3, -4],
        [14, -9],
        [12, 0],
        [5, 6],
        [8, -2],
      ]);
      polygon(c, "#ffb39a", [
        [6, -5],
        [14, -9],
        [9, -4],
      ]);
      c.rotate((Math.PI * 2) / 3);
    }
    c.fillStyle = "#35152f";
    c.beginPath();
    c.arc(0, 0, 5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#ffe3ad";
    c.beginPath();
    c.arc(0, 0, 2.8, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  const [px, py] = sectorPoint(g);
  c.save();
  c.translate(px, py);
  c.rotate(
    { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[g.facing],
  );
  polygon(c, "#071529", [
    [0, -11],
    [9, 8],
    [3, 6],
    [0, 9],
    [-8, 8],
  ]);
  polygon(c, "#ffcc73", [
    [-4, 4],
    [0, 12 + 2 * (reduced ? 0 : Math.sin(g.clock * 22))],
    [4, 4],
  ]);
  polygon(c, "#d6fff3", [
    [0, -13],
    [3, -4],
    [9, 7],
    [1, 3],
    [-8, 7],
    [-3, -5],
  ]);
  polygon(c, "#569dab", [
    [0, -12],
    [0, 3],
    [9, 7],
    [4, -2],
  ]);
  polygon(c, "#102e50", [
    [0, -7],
    [3, 1],
    [0, 3],
    [-3, 1],
  ]);
  c.fillStyle = "#67e6ff";
  c.fillRect(-1, -4, 2, 4);
  c.restore();
  if (g.shield > 0) {
    c.strokeStyle = "#f7dfa0";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(px, py, 12 + g.shield * 5, 0, Math.PI * 2);
    c.stroke();
  }
}
