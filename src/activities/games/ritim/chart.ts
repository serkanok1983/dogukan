export type Lane = 0 | 1 | 2;
export const PADS = [
  { name: "Davul", mark: "●", color: "#ffae56" },
  { name: "Tahta", mark: "◆", color: "#56eed2" },
  { name: "Çan", mark: "▲", color: "#ffa0bf" },
] as const;

const songs = [
  {
    name: "Bakır İskele",
    bpm: 84,
    bars: ["0...1...", "2...1...", "0.1.2...", "2...1.0."],
  },
  {
    name: "Fener Koyu",
    bpm: 96,
    bars: ["0.1.2...", "1.0.1.2.", "2..10...", "0.1.2.1.", "2.1.0..."],
  },
  {
    name: "Gece Vapuru",
    bpm: 112,
    bars: [
      "0.2.1.2.",
      "0..12.1.",
      "2.1.0.1.",
      "0.12..2.",
      "1.2.0.1.",
      "2.10..0.",
    ],
  },
  {
    name: "Mercan Köprüsü",
    bpm: 116,
    bars: ["0.1.2.1.", "2..10.2.", "1.2.0.1.", "0.12.01.", "2.1.2.0.", "1..2012.", "2.1.0.2."],
  },
  {
    name: "Gündoğumu Tersanesi",
    bpm: 120,
    bars: ["0.2.1.2.", "1.02.10.", "2.1.0.1.", "0.21.02.", "1.0.2.1.", "2.01.20.", "0.1.2.1.", "2.10.2.0"],
  },
];

type Passage = {
  name: string;
  bpm: number;
  beat: number;
  start: number;
  end: number;
  quota: number;
  notes: { lane: Lane; at: number }[];
};

const passages: Passage[] = [];
for (const song of songs) {
  const start = passages.at(-1)?.end ?? 0;
  const beat = 60 / song.bpm;
  // Four beats of lead-in give the first light time to reach the rail.
  const notes = Array.from(song.bars.join("")).flatMap((symbol, i) =>
    symbol === "."
      ? []
      : [{ lane: Number(symbol) as Lane, at: start + (4 + i / 2) * beat }],
  );
  passages.push({
    name: song.name,
    bpm: song.bpm,
    beat,
    start,
    notes,
    end: start + (4 + song.bars.length * 4 + 2) * beat,
    quota: Math.ceil(notes.length * 0.5),
  });
}
export const PASSAGES: readonly Passage[] = passages;

export type Grade = "perfect" | "hit" | "early" | "other" | "miss";
export type Judgement = { lane: Lane; at: number; grade: Grade };
export type Voyage = {
  passage: number;
  elapsed: number;
  score: number;
  combo: number;
  best: number;
  hits: number;
  notes: ("hit" | "miss" | null)[];
  last: Judgement | null;
  end: "complete" | "retry" | null;
};

export function castOff(passage = 0): Voyage {
  return {
    passage,
    elapsed: PASSAGES[passage].start,
    score: 0,
    combo: 0,
    best: 0,
    hits: 0,
    notes: PASSAGES[passage].notes.map(() => null),
    last: null,
    end: null,
  };
}

export const hitWindow = (stage: number) => [0.235, 0.205, 0.18][stage] ?? 0.17;
export const comboGain = (combo: number) =>
  Math.min(3, 1 + Math.floor(combo / 5));

/** Resolve expired lights once. A passage closes after its last note's full window. */
export function advance(v: Voyage, time: number) {
  if (v.end) return false;
  const stage = PASSAGES[v.passage];
  let changed = false;
  v.elapsed = Math.max(v.elapsed, time);
  for (const [i, note] of stage.notes.entries()) {
    if (v.notes[i] === null && v.elapsed > note.at + hitWindow(v.passage)) {
      v.notes[i] = "miss";
      v.combo = 0;
      v.last = { lane: note.lane, at: v.elapsed, grade: "miss" };
      changed = true;
    }
  }
  if (v.elapsed >= stage.end) {
    if (v.hits < stage.quota) v.end = "retry";
    else if (v.passage === PASSAGES.length - 1) v.end = "complete";
    else {
      v.passage += 1;
      v.hits = 0;
      v.notes = PASSAGES[v.passage].notes.map(() => null);
      v.last = null;
    }
    changed = true;
  }
  return changed;
}

/** Evaluate in song time, shared by the soundtrack, the projection and the pad input. */
export function strike(v: Voyage, lane: Lane, time: number): Grade | null {
  if (v.end) return null;
  const stage = PASSAGES[v.passage];
  const window = hitWindow(v.passage);
  let nearest = -1;
  let distance = Infinity;
  let otherLane = false;
  for (const [i, note] of stage.notes.entries()) {
    if (v.notes[i] !== null) continue;
    const delta = Math.abs(note.at - time);
    if (delta > window) continue;
    if (note.lane !== lane) otherLane = true;
    else if (delta < distance) {
      nearest = i;
      distance = delta;
    }
  }
  let grade: Grade;
  if (nearest < 0) {
    grade = otherLane ? "other" : "early";
    v.combo = 0;
  } else {
    grade = distance <= 0.092 ? "perfect" : "hit";
    v.notes[nearest] = "hit";
    v.hits++;
    v.combo++;
    v.best = Math.max(v.best, v.combo);
    v.score += (grade === "perfect" ? 100 : 65) * comboGain(v.combo);
  }
  v.last = { lane, at: time, grade };
  return grade;
}
