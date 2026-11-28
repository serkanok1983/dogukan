import { VECTORS, type Direction, type GridState, type Signal } from "./types";

export const COLS = 25;
export const ROWS = 19;
export const LAND = 1;
export const WIRE = 2;
const HOME = (ROWS - 1) * COLS + Math.floor(COLS / 2);
const AREA = (COLS - 2) * (ROWS - 2);
type Sentinel = { x: number; y: number; vx: number; vy: number };
export type Sector = GridState & {
  cells: Uint8Array;
  enemies: Sentinel[];
  trail: number[];
  anchor: number;
  lives: number;
  claimed: number;
  goal: number;
  shield: number;
  frostCell: number | null;
  freeze: number;
  facing: Direction;
};

export function createSector(level: number): Sector {
  const cells = new Uint8Array(COLS * ROWS);
  for (let i = 0; i < cells.length; i++) {
    if (
      i % COLS === 0 ||
      i % COLS === COLS - 1 ||
      i < COLS ||
      i >= COLS * (ROWS - 1)
    )
      cells[i] = LAND;
  }
  const count = Math.min(3, 1 + Math.floor((level - 1) / 2));
  const enemies = Array.from({ length: count }, (_, n) => {
    const speed = Math.min(4.2, 1.85 + level * 0.24);
    const angle = 0.54 + ((level + n * 2) % 6) * 0.26;
    return {
      x: 5.5 + n * 6,
      y: 4.5 + (n % 2) * 5,
      vx: speed * Math.cos(angle),
      vy: speed * Math.sin(angle),
    };
  });
  return {
    level,
    score: 0,
    phase: "playing",
    clock: 0,
    player: HOME,
    facing: "up",
    cells,
    enemies,
    trail: [],
    anchor: HOME,
    lives: 3,
    claimed: 0,
    goal: Math.min(75, 55 + (level - 1) * 3),
    shield: 0,
    frostCell: (5 + (level % 7)) * COLS + (level % 2 ? 18 : 6),
    freeze: 0,
  };
}

function hit(game: Sector): Signal {
  for (const point of game.trail) game.cells[point] = 0;
  game.trail.length = 0;
  game.player = game.anchor;
  game.lives -= 1;
  game.shield = 0.8;
  if (game.lives === 0) game.phase = "lost";
  return "hit";
}

export function seal(game: Sector) {
  for (const cell of game.trail) game.cells[cell] = LAND;
  // Only territory disconnected from every sentinel can be claimed.
  const open = new Uint8Array(game.cells.length);
  const queue: number[] = [];
  for (const enemy of game.enemies) {
    const i = Math.floor(enemy.y) * COLS + Math.floor(enemy.x);
    if (game.cells[i] === 0 && !open[i]) {
      open[i] = 1;
      queue.push(i);
    }
  }
  for (let n = 0; n < queue.length; n++) {
    const point = queue[n];
    for (const other of [point - 1, point + 1, point - COLS, point + COLS]) {
      if (game.cells[other] !== 0 || open[other]) continue;
      open[other] = 1;
      queue.push(other);
    }
  }
  let free = 0;
  for (let i = 0; i < game.cells.length; i++) {
    if (!open[i]) game.cells[i] = LAND;
    else free++;
  }
  const percent = Math.floor((100 * (AREA - free)) / AREA);
  game.score += (percent - game.claimed) * 10 + game.trail.length;
  game.claimed = percent;
  game.trail.length = 0;
  if (percent >= game.goal) game.phase = "won";
  if (game.frostCell !== null && game.cells[game.frostCell] === LAND) {
    game.frostCell = null;
    game.freeze = 3;
    game.score += 75;
    return "freeze";
  }
  return "seal";
}

export function steerSector(game: Sector, dir: Direction): Signal {
  if (game.phase !== "playing") return "quiet";
  const [dx, dy] = VECTORS[dir];
  const x = (game.player % COLS) + dx,
    y = Math.floor(game.player / COLS) + dy;
  if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return "quiet";
  const target = y * COLS + x;
  if (game.cells[target] === WIRE) return hit(game);
  game.facing = dir;
  if (game.cells[target] === LAND) {
    game.player = target;
    game.anchor = target;
    if (game.trail.length) {
      return seal(game);
    }
    return "quiet";
  }
  if (game.shield > 0) return "quiet";
  if (game.enemies.some((e) => Math.floor(e.x) === x && Math.floor(e.y) === y))
    return hit(game);
  game.trail.push(target);
  game.cells[target] = WIRE;
  game.player = target;
  return game.trail.length === 1 ? "trace" : "quiet";
}

export function tickSector(game: Sector, seconds: number): Signal {
  if (game.phase !== "playing") return "quiet";
  game.clock += seconds;
  game.shield = Math.max(0, game.shield - seconds);
  if (game.freeze > 0) {
    game.freeze = Math.max(0, game.freeze - seconds);
    return game.freeze === 0 ? "thaw" : "quiet";
  }
  const at = (x: number, y: number) =>
    game.cells[Math.floor(y) * COLS + Math.floor(x)];
  let signal: Signal = "quiet";
  for (const s of game.enemies) {
    const nx = s.x + s.vx * seconds;
    if (at(nx, s.y) === LAND) s.vx *= -1;
    else s.x = nx;
    if (at(s.x, s.y) === WIRE) signal = hit(game);
    const ny = s.y + s.vy * seconds;
    if (at(s.x, ny) === LAND) s.vy *= -1;
    else s.y = ny;
    if (at(s.x, s.y) === WIRE) signal = hit(game);
  }
  return signal;
}
