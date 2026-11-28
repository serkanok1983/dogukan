import { describe, expect, it } from "vitest";
import {
  CAVES,
  CAVE_COLS,
  CAVE_ROWS,
  createCave,
  gravityStep,
  moveCave,
  tickCave,
} from "../cave";
import {
  COLS,
  ROWS,
  LAND,
  WIRE,
  createSector,
  steerSector,
  tickSector,
} from "../sector";
import type { Direction } from "../types";

const dir: Record<string, Direction> = {
  u: "up",
  d: "down",
  l: "left",
  r: "right",
};
// Complete input recordings include eight gravity frames between thumb presses.
const routes = [
  "ddrrllddddrrrrruuuuuurrrrdldlddrddr",
  "drdddldduurrrrrrurrdrluuuurrddlldlluullrdrdrrdrrdd",
  "dduurrrrddrlddrrllddllllrrrruurrrrrruuuuddddddl",
  "rrrddddrrlldlllddrrrrruuurrdrdrruuuuuudddddddl",
  "ddllrrddddllllluuuuuulllldrdrddlddl",
  "dldddrdduullllllulldlruuuullddrrdrruurrdlldlldlddl",
  "dduullllddlrddlllllluuuuddddrrrrrrddrrrrlllluullllllddr",
  "lllddddllrrdrrrddllllluuulldldlluuuuuudddddddr",
];

describe("Çekirdek Kuryesi", () => {
  it.each(CAVES)(
    "keeps $name enclosed with one entrance and one lift",
    (cave) => {
      expect(cave.rows).toHaveLength(CAVE_ROWS);
      for (const row of cave.rows) {
        expect(row).toHaveLength(CAVE_COLS);
        expect(row[0] + row.at(-1)).toBe("##");
      }
      expect(cave.rows.join("").match(/P/g)).toHaveLength(1);
      expect(cave.rows.join("").match(/E/g)).toHaveLength(1);
    },
  );
  it.each(routes.map((path, i) => [i + 1, path] as const))(
    "allows every core and the lift to be reached in shift %i",
    (level, path) => {
      const g = createCave(level);
      for (const key of path) {
        moveCave(g, dir[key]);
        for (let t = 0; t < 8; t++) tickCave(g, 0.02);
      }
      expect(g.cores).toBe(g.needed);
      expect(g.phase).toBe("won");
      expect(g.score).toBeGreaterThan(g.cores * 100);
    },
  );
  it("requires cores before entering the lift", () => {
    const g = createCave(1);
    g.player = g.cells.indexOf("E") - 1;
    expect(moveCave(g, "right")).toBe("locked");
    expect(g.phase).toBe("playing");
  });
  it("pushes sideways into excavated ground", () => {
    const g = createCave(3);
    moveCave(g, "right");
    moveCave(g, "right");
    expect(moveCave(g, "right")).toBe("push");
    expect(g.cells[g.player + 1]).toBe("O");
  });
  it("lets a rock rest above the courier but detects impact after a fall", () => {
    const g = createCave(1);
    const rock = g.cells.indexOf("O");
    g.player = rock + CAVE_COLS;
    gravityStep(g);
    expect(g.phase).toBe("playing");
    g.cells[rock + CAVE_COLS] = " ";
    g.player += CAVE_COLS;
    gravityStep(g);
    expect(g.falling.has(rock + CAVE_COLS)).toBe(true);
    expect(gravityStep(g)).toBe("hit");
    expect(g.phase).toBe("lost");
  });
});

describe("Neon Bölge", () => {
  it("reclaims only the enclosed side and opens the next sector at the threshold", () => {
    const g = createSector(1);
    for (let n = 0; n < ROWS - 1; n++) steerSector(g, "up");
    expect(g.claimed).toBe(52);
    expect(g.cells[3 * COLS + 4]).toBe(0);
    expect(g.cells[3 * COLS + 18]).toBe(LAND);
    expect(g.phase).toBe("playing");
    steerSector(g, "left");
    steerSector(g, "left");
    for (let n = 0; n < ROWS - 1; n++) steerSector(g, "down");
    expect(g.phase).toBe("won");
    expect(g.trail).toHaveLength(0);
  });
  it("preserves both sides of a split when sentinels occupy each side", () => {
    const g = createSector(3);
    g.enemies[1].x = 18.5;
    for (let n = 0; n < ROWS - 1; n++) steerSector(g, "up");
    expect(g.claimed).toBe(4);
    expect(g.cells[3 * COLS + 18]).toBe(0);
  });
  it("returns to the last safe cell and clears the open trail on contact", () => {
    const g = createSector(1);
    const base = g.player;
    steerSector(g, "up");
    steerSector(g, "up");
    const [wire] = g.trail;
    g.enemies[0] = {
      x: (wire % COLS) - 0.01,
      y: Math.floor(wire / COLS) + 0.5,
      vx: 2,
      vy: 0,
    };
    expect(tickSector(g, 0.05)).toBe("hit");
    expect(g.player).toBe(base);
    expect(g.cells.includes(WIRE)).toBe(false);
    expect(g.lives).toBe(2);
    expect(steerSector(g, "up")).toBe("quiet");
  });
});

it("kar tanesini alan içine kapatınca gözcü üç saniye durur ve sonra hareket eder", () => {
  const s = createSector(1);
  for (let i = 1; i < ROWS - 1; i++) steerSector(s, "up");
  expect(steerSector(s, "up")).toBe("freeze");
  expect(s.frostCell).toBeNull();
  expect(s.freeze).toBe(3);
  const x = s.enemies[0].x;
  for (let i = 0; i < 175; i++) tickSector(s, 1 / 60);
  expect(s.enemies[0].x).toBe(x);
  for (let i = 0; i < 20; i++) tickSector(s, 1 / 60);
  expect(s.enemies[0].x).not.toBe(x);
});

it("hareketteki bir kayadan yana sıyrılmak aynı düşüşte bir kere puan kazandırır", () => {
  const g = createCave(1),
    place = CAVE_COLS * 4 + 5;
  g.player = place;
  g.cells[place] = " ";
  g.cells[place + 1] = " ";
  const rock = place - CAVE_COLS;
  g.cells[rock] = "O";
  g.falling.add(rock);
  expect(moveCave(g, "right")).toBe("dodge");
  expect(g.score).toBe(45);
  moveCave(g, "left");
  expect(moveCave(g, "right")).toBe("quiet");
  expect(g.score).toBe(45);
  gravityStep(g);
  expect(g.dodged.has(place)).toBe(true);
});
