export const SIDE = 6;
const SQUARES = SIDE * SIDE;
export const MOTIFS = ["Lale", "Yaprak", "Güneş", "Damla", "Üzüm"] as const;
export const REPAIRS = [
  "Mermer çeşme",
  "Gül kemeri",
  "Limon serası",
  "Saray köşkü",
] as const;
const PALETTE = MOTIFS.length;
const EMPTY = -1;
export const motif = (tile: number) => tile % PALETTE;
export const power = (tile: number) => Math.floor(tile / PALETTE);
export type Garden = {
  version: 1;
  level: number;
  best: number;
  score: number;
  moves: number;
  board: number[];
  moss: number[];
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
};
export type Turn = {
  state: Garden;
  swapped: number[];
  waves: Wave[];
  shuffled: boolean;
};
const MASKS = [[], [0, 5, 30, 35], [0, 5, 14, 21], [0, 5, 12, 17, 30, 35]];
const MOSS = [[], [20, 21, 26], [13, 16, 25, 28], [8, 9, 20, 21, 32, 33]];

export const stageIndex = (level: number) => (level - 1) % REPAIRS.length;
export function gardenPlan(level: number) {
  const stage = stageIndex(level);
  const chapter = Math.floor((level - 1) / REPAIRS.length);
  const targets = Array<number>(PALETTE).fill(0);
  targets[(stage + chapter) % PALETTE] = 6 + Math.min(4, chapter);
  if (stage >= 2)
    targets[(stage + chapter + 2) % PALETTE] = 4 + Math.min(3, chapter);
  return {
    holes: MASKS[stage],
    moss: MOSS[stage],
    targets,
    moves: [14, 17, 21, 23][stage],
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
): [number, number] | null {
  let pair: [number, number] | null = null;
  let best = 0;
  for (let a = 0; a < SQUARES; a++) {
    for (const b of [a + 1, a + SIDE]) {
      if (!neighbours(a, b) || board[a] < 0 || board[b] < 0) continue;
      const swapped = exchange(board, a, b);
      const chains = lines(swapped);
      const clears = new Set(chains.flatMap((run) => run.cells));
      let value = 0;
      for (const i of [a, b])
        if (power(swapped[i])) {
          value += 3;
          blastCells(i, power(swapped[i])).forEach((n) => clears.add(n));
        }
      for (const i of clears)
        if (swapped[i] >= 0)
          value +=
            1 +
            (targets[motif(swapped[i])] > 0 ? 2 : 0) +
            (moss.includes(i) ? 5 : 0);
      if (value > best) {
        best = value;
        pair = [a, b];
      }
    }
  }
  return pair;
}

function newBoard(level: number, random: ReturnType<typeof dice>): number[] {
  const { holes } = gardenPlan(level);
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
      if (holes.includes(i)) {
        board[i] = EMPTY;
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

export function newGarden(level = 1, seed = 0x57345, best = 0): Garden {
  const random = dice(seed);
  const plan = gardenPlan(level);
  return {
    version: 1,
    level,
    best,
    score: 0,
    moves: plan.moves,
    board: newBoard(level, random),
    targets: plan.targets,
    moss: [...plan.moss],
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
  random: ReturnType<typeof dice>,
): Wave {
  const cleared = new Set([...runs.flatMap((run) => run.cells), ...triggers]);
  const made = rewardGroups(runs, preferred, board);
  const blasted: number[] = [];
  // Set iteration also visits newly added pieces, allowing chained rockets.
  for (const index of cleared) {
    if (power(board[index]) > 0) {
      blasted.push(index);
      blastCells(index, power(board[index])).forEach((i) => {
        if (board[i] >= 0) cleared.add(i);
      });
    }
  }
  const after = [...board],
    fall = Array<number>(SQUARES).fill(0);
  for (let col = 0; col < SIDE; col++) {
    let wr = SIDE - 1;
    for (let row = SIDE - 1; row >= -1; row--) {
      const i = row * SIDE + col;
      if (row < 0 || board[i] === EMPTY) {
        const distance = wr - row;
        while (wr > row) {
          const j = wr-- * SIDE + col;
          after[j] = random.next(PALETTE);
          fall[j] = distance;
        }
        wr = row - 1;
      } else if (!cleared.has(i) || made.has(i)) {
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
    state.board[b] < 0
  )
    return unchanged;
  const swapped = exchange(state.board, a, b);
  let board = swapped;
  let triggers = [a, b].filter((i) => power(board[i]) > 0);
  let runs = lines(board);
  if (!runs.length && !triggers.length) return { ...unchanged, swapped };
  let score = state.score,
    moss = state.moss;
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
      random,
    );
    for (const i of wave.cleared)
      targets[motif(board[i])] = Math.max(0, targets[motif(board[i])] - 1);
    score +=
      (waves.length + 1) * 10 * wave.cleared.length + 25 * wave.blasted.length;
    waves.push(wave);
    board = wave.after;
    moss = wave.mossAfter;
    runs = lines(board);
    triggers = [];
  }
  const moves = state.moves - 1;
  const status =
    !targets.some(Boolean) && !moss.length ? "won" : moves ? "play" : "lost";
  const shuffled =
    status === "play" && (runs.length > 0 || !gardenHint(board, targets, moss));
  if (shuffled) board = newBoard(state.level, random);
  if (status === "won") score += moves * 15;
  return {
    state: {
      ...state,
      board,
      moss,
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
  );
}

export function restoreGarden(value: unknown): Garden {
  if (!value || typeof value !== "object") return newGarden();
  const s = value as Garden;
  if (
    s.version !== 1 ||
    !Number.isSafeInteger(s.level) ||
    s.level < 1 ||
    s.level > 1000000
  )
    return newGarden();
  const best = Number.isSafeInteger(s.best) && s.best >= 0 ? s.best : 0;
  const fresh = () => newGarden(s.level, undefined, best);
  const plan = gardenPlan(s.level);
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
        (plan.holes.includes(i) ? n === EMPTY : n >= 0 && n < 4 * PALETTE),
    ) ||
    !Array.isArray(s.targets) ||
    s.targets.length !== PALETTE ||
    !s.targets.every(
      (n, i) => Number.isInteger(n) && n >= 0 && n <= plan.targets[i],
    ) ||
    !Array.isArray(s.moss) ||
    !s.moss.every((i) => plan.moss.includes(i)) ||
    new Set(s.moss).size !== s.moss.length
  )
    return fresh();
  const status =
    !s.targets.some(Boolean) && !s.moss.length
      ? "won"
      : s.moves
        ? "play"
        : "lost";
  if (
    status === "play" &&
    (lines(s.board).length || !gardenHint(s.board, s.targets, s.moss))
  )
    return fresh();
  return {
    version: 1,
    level: s.level,
    best: Math.max(best, s.score),
    rng: s.rng,
    score: s.score,
    moves: s.moves,
    board: [...s.board],
    moss: [...s.moss],
    targets: [...s.targets],
    status,
  };
}
