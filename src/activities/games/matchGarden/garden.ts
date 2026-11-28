export const SIDE = 6;
const SQUARES = SIDE * SIDE;
export const MOTIFS = ["Lale", "Yaprak", "Güneş", "Damla", "Üzüm"] as const;
export const REPAIRS = [
  "Mermer çeşme",
  "Gül kemeri",
  "Limon serası",
  "Saray köşkü",
  "Fener yolu",
  "Buzlu şadırvan",
  "Nilüfer köprüsü",
  "Yıldız kulesi",
] as const;
const PALETTE = MOTIFS.length;
const EMPTY = -1;
export const LANTERN = -2;
export const motif = (tile: number) => tile % PALETTE;
export const power = (tile: number) => Math.floor(tile / PALETTE);
export type Garden = {
  version: 2;
  expansionStart: number;
  level: number;
  best: number;
  score: number;
  moves: number;
  board: number[];
  moss: number[];
  ice: number[];
  targets: number[];
  rng: number;
  status: "play" | "won" | "lost";
};
export type Wave = {
  before: number[];
  after: number[];
  cleared: number[];
  blasted: number[];
  fall: number[];
  made: number[];
  moss: number[];
  mossAfter: number[];
  ice: number[];
  iceAfter: number[];
  lit: number[];
  melted: number[];
};
export type Turn = {
  state: Garden;
  swapped: number[];
  waves: Wave[];
  shuffled: boolean;
};
const COURTS = [
  { holes: [], moss: [], lanterns: [], ice: [], moves: 14 },
  {
    holes: [0, 5, 30, 35],
    moss: [20, 21, 26],
    lanterns: [],
    ice: [],
    moves: 17,
  },
  {
    holes: [0, 5, 14, 21],
    moss: [13, 16, 25, 28],
    lanterns: [],
    ice: [],
    moves: 21,
  },
  {
    holes: [0, 5, 12, 17, 30, 35],
    moss: [8, 9, 20, 21, 32, 33],
    lanterns: [],
    ice: [],
    moves: 23,
  },
  { holes: [], moss: [], lanterns: [14, 22, 26], ice: [], moves: 17 },
  { holes: [0, 5], moss: [], lanterns: [], ice: [8, 10, 19, 22], moves: 23 },
  {
    holes: [0, 17, 18, 35],
    moss: [],
    lanterns: [13, 28],
    ice: [10, 20, 27],
    moves: 25,
  },
  {
    holes: [0, 5, 30, 35],
    moss: [14, 21],
    lanterns: [13, 16, 26],
    ice: [8, 20, 27],
    moves: 28,
  },
];

export function gardenPlan(level: number, expansionStart = 5) {
  // A returning player may already be midway through a later, repeating courtyard.
  // Keep that board's original rules, then open the lantern path on their next win.
  const journey =
    level < expansionStart ? level - 1 : level - expansionStart + 4;
  const stage = journey % (level < expansionStart ? 4 : REPAIRS.length);
  const chapter = Math.floor(
    journey / (level < expansionStart ? 4 : REPAIRS.length),
  );
  const targets = Array<number>(PALETTE).fill(0);
  targets[(stage + chapter) % PALETTE] = 6 + Math.min(4, chapter);
  if (stage === 2 || stage === 3 || stage === 7)
    targets[(stage + chapter + 2) % PALETTE] = 4 + Math.min(3, chapter);
  return {
    ...COURTS[stage],
    night: stage >= 4,
    stageInCourt: stage % 4,
    courtNumber:
      level < expansionStart
        ? Math.ceil(level / 4)
        : Math.ceil((expansionStart - 1) / 4) +
          Math.floor((level - expansionStart) / 4) +
          1,
    targets,
    repair: REPAIRS[stage],
  };
}

function dice(seed: number) {
  let value = seed >>> 0;
  return {
    next(limit: number) {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      return Math.floor((value / 4294967296) * limit);
    },
    state: () => value,
  };
}

export function neighbours(a: number, b: number) {
  if (
    !Number.isInteger(a) ||
    !Number.isInteger(b) ||
    a < 0 ||
    b < 0 ||
    a >= SQUARES ||
    b >= SQUARES
  )
    return false;
  return (
    Math.abs((a % SIDE) - (b % SIDE)) +
      Math.abs(Math.floor(a / SIDE) - Math.floor(b / SIDE)) ===
    1
  );
}

type Run = { cells: number[]; horizontal: boolean };
function lines(board: number[]): Run[] {
  const runs: Run[] = [];
  for (const horizontal of [true, false]) {
    for (let axis = 0; axis < SIDE; axis++) {
      let cells: number[] = [];
      for (let i = 0; i <= SIDE; i++) {
        const index = horizontal ? axis * SIDE + i : i * SIDE + axis;
        const value = i === SIDE ? EMPTY : board[index];
        if (
          cells.length &&
          (value < 0 || motif(value) !== motif(board[cells[0]]))
        ) {
          if (cells.length >= 3) runs.push({ cells, horizontal });
          cells = [];
        }
        if (value >= 0) cells.push(index);
      }
    }
  }
  return runs;
}

function exchange(board: number[], a: number, b: number) {
  const swapped = [...board];
  [swapped[a], swapped[b]] = [board[b], board[a]];
  return swapped;
}

export function gardenHint(
  board: number[],
  targets: number[],
  moss: number[],
  ice: number[] = [],
): [number, number] | null {
  let pair: [number, number] | null = null;
  let best = 0;
  for (let a = 0; a < SQUARES; a++) {
    for (const b of [a + 1, a + SIDE]) {
      if (
        !neighbours(a, b) ||
        board[a] < 0 ||
        board[b] < 0 ||
        ice.includes(a) ||
        ice.includes(b)
      )
        continue;
      const swapped = exchange(board, a, b);
      const chains = lines(swapped);
      const triggers = [a, b].filter((i) => power(swapped[i]) > 0);
      if (!chains.length && !triggers.length) continue;
      const impact = strike(swapped, chains, triggers);
      let value = 3 * impact.blasted.length + 12 * impact.lit.length;
      for (const i of impact.cleared)
        value +=
          1 +
          (targets[motif(swapped[i])] > 0 ? 2 : 0) +
          (moss.includes(i) ? 5 : 0) +
          (ice.includes(i) ? 16 : 0);
      if (value > best) {
        best = value;
        pair = [a, b];
      }
    }
  }
  return pair;
}

function newBoard(
  level: number,
  holes: number[],
  lanterns: number[],
  random: ReturnType<typeof dice>,
): number[] {
  const board: number[] = [];
  // A quiet starting board always contains a playable four. Its guaranteed
  // pattern changes colour each deal; the first garden teaches a red rocket.
  const color = level === 1 ? 0 : random.next(PALETTE);
  const reserved = new Map([
    [7, color],
    [8, color],
    [10, color],
    [15, color],
    [9, (color + 1) % PALETTE],
  ]);
  for (;;) {
    for (let i = 0; i < SQUARES; i++) {
      if (holes.includes(i) || lanterns.includes(i)) {
        board[i] = holes.includes(i) ? EMPTY : LANTERN;
        continue;
      }
      const options = Array.from({ length: PALETTE }, (_, n) => n).filter(
        (c) =>
          !(i % SIDE >= 2 && board[i - 1] === c && board[i - 2] === c) &&
          !(
            i >= 2 * SIDE &&
            board[i - SIDE] === c &&
            board[i - 2 * SIDE] === c
          ),
      );
      board[i] = reserved.get(i) ?? options[random.next(options.length)];
    }
    if (!lines(board).length) return board;
  }
}

export function newGarden(
  level = 1,
  seed = 0x57345,
  best = 0,
  expansionStart = 5,
): Garden {
  const random = dice(seed);
  const plan = gardenPlan(level, expansionStart);
  return {
    version: 2,
    expansionStart,
    level,
    best,
    score: 0,
    moves: plan.moves,
    board: newBoard(level, plan.holes, plan.lanterns, random),
    targets: plan.targets,
    moss: [...plan.moss],
    ice: [...plan.ice],
    rng: random.state(),
    status: "play",
  };
}

function blastCells(index: number, kind: number): number[] {
  const picked: number[] = [];
  const col = index % SIDE,
    row = Math.floor(index / SIDE);
  for (let i = 0; i < SQUARES; i++) {
    const x = i % SIDE,
      y = Math.floor(i / SIDE);
    if (
      (kind === 1 && y === row) ||
      (kind === 2 && x === col) ||
      (kind === 3 && Math.abs(col - x) <= 1 && Math.abs(row - y) <= 1)
    )
      picked.push(i);
  }
  return picked;
}

function strike(board: number[], runs: Run[], triggers: number[]) {
  const cleared = new Set([...runs.flatMap((run) => run.cells), ...triggers]);
  const blasted: number[] = [];
  const lit = new Set<number>();
  // Set iteration also visits newly hit pieces, including chained boosters.
  for (const i of cleared) {
    for (const near of [i - 1, i + 1, i - SIDE, i + SIDE])
      if (board[near] === LANTERN && neighbours(i, near)) lit.add(near);
    if (power(board[i]) <= 0) continue;
    blasted.push(i);
    for (const hit of blastCells(i, power(board[i]))) {
      if (board[hit] === LANTERN) lit.add(hit);
      if (board[hit] >= 0) cleared.add(hit);
    }
  }
  return { cleared, blasted, lit: [...lit] };
}

// Join overlapping lines before awarding a booster. A T or L is one flower
// bomb; two separate fours get their own rockets.
function rewardGroups(runs: Run[], preference: number[], board: number[]) {
  const groups: Run[][] = [];
  for (const run of runs) {
    const overlaps = groups.filter((group) =>
      group.some((r) => r.cells.some((i) => run.cells.includes(i))),
    );
    overlaps.forEach((group) => groups.splice(groups.indexOf(group), 1));
    groups.push([run, ...overlaps.flat()]);
  }
  const made = new Map<number, number>();
  for (const group of groups) {
    const longest = Math.max(...group.map((run) => run.cells.length));
    const kind =
      longest >= 5 || group.length > 1
        ? 3
        : longest === 4
          ? group[0].horizontal
            ? 1
            : 2
          : 0;
    if (!kind) continue;
    const cells = [...new Set(group.flatMap((run) => run.cells))];
    const preferred = [
      ...preference,
      cells[Math.floor(cells.length / 2)],
      ...cells,
    ].find((i) => cells.includes(i) && power(board[i]) === 0);
    if (preferred !== undefined)
      made.set(preferred, kind * PALETTE + motif(board[preferred]));
  }
  return made;
}

function cascade(
  board: number[],
  runs: Run[],
  triggers: number[],
  preferred: number[],
  moss: number[],
  ice: number[],
  random: ReturnType<typeof dice>,
): Wave {
  const { cleared, blasted, lit } = strike(board, runs, triggers);
  const made = rewardGroups(runs, preferred, board);
  const melted = ice.filter((i) => cleared.has(i));
  const iceAfter = ice.filter((i) => !cleared.has(i));
  const after = [...board],
    fall = Array<number>(SQUARES).fill(0);
  for (let col = 0; col < SIDE; col++) {
    let wr = SIDE - 1;
    for (let row = SIDE - 1; row >= -1; row--) {
      const i = row * SIDE + col;
      if (
        row < 0 ||
        (board[i] < 0 && !lit.includes(i)) ||
        iceAfter.includes(i)
      ) {
        const distance = wr - row;
        while (wr > row) {
          const j = wr-- * SIDE + col;
          after[j] = random.next(PALETTE);
          fall[j] = distance;
        }
        wr = row - 1;
      } else if ((board[i] >= 0 && !cleared.has(i)) || made.has(i)) {
        const j = wr * SIDE + col;
        after[j] = made.get(i) ?? board[i];
        fall[j] = wr - row;
        wr--;
      }
    }
  }
  return {
    before: board,
    after,
    cleared: [...cleared],
    blasted,
    made: [...made.keys()],
    fall,
    moss,
    mossAfter: moss.filter((i) => !cleared.has(i)),
    ice,
    iceAfter,
    lit,
    melted,
  };
}

export function playGarden(state: Garden, a: number, b: number): Turn {
  const unchanged: Turn = {
    state,
    swapped: state.board,
    waves: [],
    shuffled: false,
  };
  if (
    state.status !== "play" ||
    !neighbours(a, b) ||
    state.board[a] < 0 ||
    state.board[b] < 0 ||
    state.ice.includes(a) ||
    state.ice.includes(b)
  )
    return unchanged;
  const swapped = exchange(state.board, a, b);
  let board = swapped;
  let triggers = [a, b].filter((i) => power(board[i]) > 0);
  let runs = lines(board);
  if (!runs.length && !triggers.length) return { ...unchanged, swapped };
  let score = state.score,
    moss = state.moss,
    ice = state.ice;
  const targets = [...state.targets],
    waves: Wave[] = [];
  const random = dice(state.rng);
  while ((runs.length || triggers.length) && waves.length < 24) {
    const wave = cascade(
      board,
      runs,
      triggers,
      waves.length ? [] : [b, a],
      moss,
      ice,
      random,
    );
    for (const i of wave.cleared)
      targets[motif(board[i])] = Math.max(0, targets[motif(board[i])] - 1);
    score +=
      (waves.length + 1) * 10 * wave.cleared.length +
      25 * wave.blasted.length +
      35 * wave.lit.length +
      20 * wave.melted.length;
    waves.push(wave);
    board = wave.after;
    moss = wave.mossAfter;
    ice = wave.iceAfter;
    runs = lines(board);
    triggers = [];
  }
  const moves = state.moves - 1;
  const status =
    !targets.some(Boolean) &&
    !moss.length &&
    !ice.length &&
    !board.includes(LANTERN)
      ? "won"
      : moves
        ? "play"
        : "lost";
  const shuffled =
    status === "play" &&
    (runs.length > 0 || !gardenHint(board, targets, moss, ice));
  if (shuffled) {
    const plan = gardenPlan(state.level, state.expansionStart);
    board = newBoard(
      state.level,
      plan.holes,
      plan.lanterns.filter((i) => board[i] === LANTERN),
      random,
    );
  }
  if (status === "won") score += moves * 15;
  return {
    state: {
      ...state,
      board,
      moss,
      ice,
      moves,
      targets,
      score,
      status,
      rng: random.state(),
      best: Math.max(state.best, score),
    },
    swapped,
    waves,
    shuffled,
  };
}

export function nextGarden(state: Garden) {
  if (state.status === "play") return state;
  return newGarden(
    state.status === "won" ? state.level + 1 : state.level,
    state.rng,
    state.best,
    state.expansionStart,
  );
}

export function restoreGarden(value: unknown): Garden {
  if (!value || typeof value !== "object") return newGarden();
  const s = value as Omit<Garden, "version"> & { version: number };
  if (
    (s.version !== 1 && s.version !== 2) ||
    !Number.isSafeInteger(s.level) ||
    s.level < 1 ||
    s.level > 1000000
  )
    return newGarden();
  const best = Number.isSafeInteger(s.best) && s.best >= 0 ? s.best : 0;
  const expansionStart =
    s.version === 1 ? Math.max(5, s.level + 1) : s.expansionStart;
  if (
    !Number.isInteger(expansionStart) ||
    expansionStart < 5 ||
    expansionStart > Math.max(5, s.level + 1)
  )
    return newGarden(s.level, undefined, best);
  const ice = s.version === 1 ? [] : s.ice;
  const fresh = () => newGarden(s.level, undefined, best, expansionStart);
  const plan = gardenPlan(s.level, expansionStart);
  if (
    !Number.isInteger(s.rng) ||
    s.rng < 0 ||
    s.rng > 0xffffffff ||
    !Number.isSafeInteger(s.score) ||
    s.score < 0 ||
    !Number.isInteger(s.moves) ||
    s.moves < 0 ||
    s.moves > plan.moves ||
    !Array.isArray(s.board) ||
    s.board.length !== SQUARES ||
    !s.board.every(
      (n, i) =>
        Number.isInteger(n) &&
        (plan.holes.includes(i)
          ? n === EMPTY
          : (n >= 0 && n < 4 * PALETTE) ||
            (n === LANTERN && plan.lanterns.includes(i))),
    ) ||
    !Array.isArray(s.targets) ||
    s.targets.length !== PALETTE ||
    !s.targets.every(
      (n, i) => Number.isInteger(n) && n >= 0 && n <= plan.targets[i],
    ) ||
    !Array.isArray(s.moss) ||
    !s.moss.every((i) => plan.moss.includes(i)) ||
    new Set(s.moss).size !== s.moss.length ||
    !Array.isArray(ice) ||
    !ice.every((i) => plan.ice.includes(i)) ||
    new Set(ice).size !== ice.length
  )
    return fresh();
  const status =
    !s.targets.some(Boolean) &&
    !s.moss.length &&
    !ice.length &&
    !s.board.includes(LANTERN)
      ? "won"
      : s.moves
        ? "play"
        : "lost";
  if (
    status === "play" &&
    (lines(s.board).length || !gardenHint(s.board, s.targets, s.moss, ice))
  )
    return fresh();
  return {
    version: 2,
    expansionStart,
    level: s.level,
    best: Math.max(best, s.score),
    rng: s.rng,
    score: s.score,
    moves: s.moves,
    board: [...s.board],
    moss: [...s.moss],
    ice: [...ice],
    targets: [...s.targets],
    status,
  };
}
