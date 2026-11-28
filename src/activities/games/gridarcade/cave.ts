import { VECTORS, type Direction, type GridState, type Signal } from "./types";

export const CAVE_COLS = 13;
export const CAVE_ROWS = 10;
export const CAVES = [
  {
    name: "Kehribar Ocağı",
    rows: [
      "#############",
      "#P...O....C.#",
      "#.##...##...#",
      "#..C...#...O#",
      "#.###..#.##.#",
      "#...O..#.C..#",
      "#...##..#...#",
      "#.C....O..E.#",
      "#.....#.....#",
      "#############",
    ],
  },
  {
    name: "Bakır Damarı",
    rows: [
      "#############",
      "#P.O....#..C#",
      "#...#C..#.O.#",
      "##..#...#...#",
      "#.C.###...###",
      "#...O...O.C.#",
      "#.#  ##..#..#",
      "#C# .##..#.E#",
      "#...O....#..#",
      "#############",
    ],
  },
  {
    name: "Volkan Asansörü",
    rows: [
      "#############",
      "#P..O  .#..C#",
      "#.###.#.#...#",
      "#C..#.C..O#.#",
      "#.O.#.###.#.#",
      "#...#..C....#",
      "#####.#####.#",
      "#C....O ..E.#",
      "#..O.#...#..#",
      "#############",
    ],
  },
  {
    name: "Gece Vardiyası",
    rows: [
      "#############",
      "#P..C#...O.C#",
      "#.O..#.##...#",
      "#..#...#..O.#",
      "#.##.####...#",
      "#..#..C..##.#",
      "#C...O.O..#.#",
      "#..##...#...#",
      "#C.....O#.E.#",
      "#############",
    ],
  },
  { name: "Pompa Galerisi", rows: [
    "#############",
    "#P....#....C#",
    "#.##O.#.##..#",
    "#...C.#..O..#",
    "###...#..##.#",
    "#..O..D.....#",
    "#S.##.#...C.#",
    "#....C#.#..E#",
    "#.....#.....#",
    "#############",
  ] },
  { name: "Çifte Makas", rows: [
    "#############",
    "#P..O.#.C...#",
    "#..##.#...#.#",
    "#S....#.O.#C#",
    "#.#...D...#.#",
    "#..O..#.....#",
    "#.###.#.##..#",
    "#..S..#..C.E#",
    "#.....#.....#",
    "#############",
  ] },
  { name: "Obsidyen İskelesi", rows: [
    "#############",
    "#P....O.#..S#",
    "#.##..C.#...#",
    "#..S.#..O...#",
    "#C...#......#",
    "####D########",
    "#...C..#...E#",
    "#.#..O...#..#",
    "#.....#....C#",
    "#############",
  ] },
] as const;

export type Cave = GridState & {
  cells: string[];
  needed: number;
  cores: number;
  falling: Set<number>;
  dodged: Set<number>;
  dodgeUntil: number;
  gravity: number;
  facing: Direction;
  name: string;
  moves: number;
  switches: number;
};
export function createCave(level: number): Cave {
  // The original eight shifts retain their maps and orientations.
  const shift = (level - 1) % (CAVES.length * 2);
  const additions = CAVES.length - 4;
  const layout = CAVES[shift < 8 ? shift % 4 : 4 + (shift - 8) % additions];
  const mirror = shift < 8 ? shift >= 4 : shift >= 8 + additions;
  const cells = layout.rows.flatMap((row) =>
    mirror ? [...row].reverse() : [...row],
  );
  const player = cells.indexOf("P");
  cells[player] = " ";
  return {
    level,
    player,
    clock: 0,
    score: 0,
    phase: "playing",
    cells,
    falling: new Set(),
    dodged: new Set(),
    dodgeUntil: 0,
    gravity: 0,
    facing: "right",
    name: layout.name,
    needed: cells.filter((c) => c === "C").length,
    cores: 0,
    moves: 0,
    switches: cells.filter(tile => tile === "S").length,
  };
}

export function moveCave(game: Cave, dir: Direction): Signal {
  if (game.phase !== "playing") return "quiet";
  game.facing = dir;
  const [dx, dy] = VECTORS[dir];
  const next = game.player + dx + dy * CAVE_COLS;
  const tile = game.cells[next];
  if (tile === "D") return "locked";
  if (tile === "#" || !tile) return "quiet";
  let sound: Signal = "quiet";
  if (tile === "E") {
    if (game.cores < game.needed) return "locked";
    game.phase = "won";
    game.score += Math.max(100, 600 - game.moves * 3);
  } else if (tile === "O") {
    if (!dx || game.falling.has(next) || game.cells[next + dx] !== " ")
      return "quiet";
    game.cells[next + dx] = "O";
    sound = "push";
  } else if (tile === "S") {
    game.switches--;
    game.score += 60;
    if(game.switches === 0) game.cells = game.cells.map(cell => cell === "D" ? " " : cell);
    sound = "relay";
  } else if (tile === "C") {
    game.cores++;
    game.score += 100;
    sound = "core";
  } else if (tile === ".") sound = "dig";
  const rockAbove = game.player - CAVE_COLS;
  if (dx && game.falling.has(rockAbove) && !game.dodged.has(rockAbove)) {
    game.dodged.add(rockAbove);
    game.score += 45;
    game.dodgeUntil = game.clock + 0.75;
    if (sound === "quiet" || sound === "dig") sound = "dodge";
  }
  if (tile !== "E") game.cells[next] = " ";
  game.player = next;
  game.moves++;
  return sound;
}

export function gravityStep(game: Cave): Signal {
  if (game.phase !== "playing") return "quiet";
  const moving = new Set<number>();
  const dodgedMoving = new Set<number>();
  const free = (index: number) =>
    game.cells[index] === " " && index !== game.player;
  let sound: Signal = "quiet";
  // Sweep upwards so a moving boulder advances exactly one cell per step.
  for (let i = game.cells.length - CAVE_COLS - 1; i >= CAVE_COLS; i--) {
    if (game.cells[i] !== "O") continue;
    const below = i + CAVE_COLS;
    if (below === game.player && game.falling.has(i)) {
      game.phase = "lost";
      return "hit";
    }
    let destination = i;
    if (free(below)) destination = below;
    else if (game.cells[below] === "O") {
      for (const dx of [-1, 1]) {
        if (free(i + dx) && free(below + dx)) {
          destination = below + dx;
          break;
        }
      }
    }
    if (destination !== i) {
      game.cells[i] = " ";
      game.cells[destination] = "O";
      moving.add(destination);
      if (game.dodged.has(i)) dodgedMoving.add(destination);
    } else if (game.falling.has(i)) sound = "fall";
  }
  game.falling = moving;
  game.dodged = dodgedMoving;
  return sound;
}

export function tickCave(game: Cave, seconds: number): Signal {
  if (game.phase !== "playing") return "quiet";
  game.clock += seconds;
  game.gravity += seconds;
  const interval = Math.max(0.22, 0.39 - (game.level - 1) * 0.016);
  if (game.gravity < interval) return "quiet";
  game.gravity -= interval;
  return gravityStep(game);
}
