// Ezgi notaları ölçünün başından sekizlik zaman, akor köküne göre dizi derecesi
// ve sekizlik biriminde uzunluk taşır. Her bölümün son cümlesi başa bağlanır.
type Note = readonly [at: number, degree: number, length: number];
type Bar = readonly [root: number, phrase: 0 | 1 | 2 | 3];
export type Lead = "reed" | "bell" | "guitar" | "flute" | "synth" | "mallet";
export type Groove =
  | "procession"
  | "jig"
  | "drive"
  | "surf"
  | "sway"
  | "stealth"
  | "breaks"
  | "orbit"
  | "march"
  | "disco"
  | "pick"
  | "spar"
  | "bounce"
  | "waltz"
  | "siciliana"
  | "catapult"
  | "locomotive"
  | "rotor"
  | "musicbox"
  | "lagoon";

export type ArcadeScore = {
  bpm: number;
  meter: 6 | 8;
  /** MIDI note of the tonic near the middle of the keyboard. */
  tonic: number;
  scale: readonly number[];
  lead: Lead;
  groove: Groove;
  swing: number;
  phrases: readonly (readonly Note[])[];
  bars: readonly Bar[];
};

const major = [0, 2, 4, 5, 7, 9, 11];
const minor = [0, 2, 3, 5, 7, 8, 10];
const dorian = [0, 2, 3, 5, 7, 9, 10];
const mixolydian = [0, 2, 4, 5, 7, 9, 10];
const lydian = [0, 2, 4, 6, 7, 9, 11];

export const ARCADE_SCORES: Readonly<Record<string, ArcadeScore>> = {
  "sapan-kalesi": {
    bpm: 112, meter: 8, tonic: 60, scale: mixolydian, lead: "guitar", groove: "catapult", swing: .08,
    phrases: [
      [[0,0,1.2],[2,2,.8],[3,4,1.6],[6,5,1.4]],
      [[0,4,1.4],[2,6,.8],[4,4,1.5],[6,2,1.5]],
      [[1,2,.8],[2,4,.8],[4,7,1.8],[7,5,.8]],
      [[0,5,.9],[2,4,.9],[4,2,1.4],[6,0,1.8]],
    ],
    bars: [[0,0],[0,1],[3,0],[4,2],[0,1],[-2,2],[4,3],[0,3]],
  },
  "buharli-ekspres": {
    bpm: 118, meter: 8, tonic: 62, scale: major, lead: "reed", groove: "locomotive", swing: .05,
    phrases: [
      [[0,0,.8],[1,2,.8],[2,4,1.5],[4,5,.8],[6,4,1.5]],
      [[0,2,1.4],[2,4,.8],[3,6,1.5],[6,4,1.4]],
      [[0,7,1.6],[2,6,.8],[4,4,1.5],[6,2,1.4]],
      [[0,4,.9],[1,2,.9],[3,1,1.2],[5,0,2.4]],
    ],
    bars: [[0,0],[0,1],[3,0],[4,2],[0,2],[-2,1],[4,1],[0,3]],
  },
  "kurtarma-helikopteri": {
    bpm: 122, meter: 8, tonic: 59, scale: dorian, lead: "synth", groove: "rotor", swing: 0,
    phrases: [
      [[0,0,1.4],[2,3,.75],[3,4,1.5],[6,6,1.4]],
      [[0,4,1.5],[3,7,1.5],[5,6,.8],[6,4,1.4]],
      [[1,0,.8],[2,2,.8],[4,4,1.6],[6,7,1.5]],
      [[0,5,.8],[2,4,1.4],[4,2,1.4],[6,0,1.8]],
    ],
    bars: [[0,0],[0,1],[-2,0],[3,2],[0,1],[-1,2],[3,3],[0,3]],
  },
  "melodi-bilyeleri": {
    bpm: 96, meter: 6, tonic: 65, scale: lydian, lead: "bell", groove: "musicbox", swing: .06,
    phrases: [
      [[0,0,1.2],[2,2,.8],[3,4,1.8],[5,6,.8]],
      [[0,4,1.4],[2,7,1.5],[4,6,.8],[5,4,.9]],
      [[0,7,1.5],[2,5,.8],[3,4,1.4],[5,2,.8]],
      [[0,4,.9],[1,2,.9],[2,1,.9],[3,0,2.5]],
    ],
    bars: [[0,0],[1,1],[0,0],[3,2],[0,1],[-2,2],[3,1],[0,3]],
  },
  "mercan-denizaltisi": {
    bpm: 84, meter: 8, tonic: 60, scale: lydian, lead: "flute", groove: "lagoon", swing: .04,
    phrases: [
      [[0,0,2.2],[3,2,1.2],[5,4,2.2]],
      [[0,4,2.1],[3,6,1.4],[5,7,2.1]],
      [[1,7,1.8],[3,6,1.2],[5,4,2.2]],
      [[0,4,1.6],[2,2,1.6],[4,0,3.2]],
    ],
    bars: [[0,0],[0,1],[-2,0],[2,2],[0,1],[-3,2],[2,1],[0,3]],
  },
  "royal-match": {
    bpm: 105, meter: 6, tonic: 64, scale: major, lead: "mallet", groove: "siciliana", swing: .06,
    phrases: [
      [[0,2,.95],[1,4,.75],[2,5,.8],[3,4,2]],
      [[0,1,1.6],[2,2,.8],[3,4,.8],[4,6,1.5]],
      [[0,7,1.5],[2,5,.8],[3,4,1.5],[5,2,.65]],
      [[0,4,1],[1,3,.7],[2,1,.8],[3,0,2.7]],
    ],
    bars: [[0,0],[3,1],[0,0],[4,2],[0,1],[-2,2],[4,1],[0,3]],
  },
  labirent: {
    bpm: 88, meter: 8, tonic: 62, scale: dorian, lead: "bell", groove: "procession", swing: .045,
    phrases: [
      [[0,0,2.6],[3,1,.8],[4,4,2.6]],
      [[1,3,1.65],[3,2,.8],[5,0,2.5]],
      [[0,4,1.65],[2,6,1.55],[5,5,2.1]],
      [[0,3,1.6],[2,1,1.6],[4,0,3.6]],
    ],
    bars: [[0,0],[0,1],[-2,0],[3,2],[0,1],[3,0],[-2,2],[0,3]],
  },
  "hazine-haritasi": {
    bpm: 102, meter: 6, tonic: 62, scale: mixolydian, lead: "flute", groove: "jig", swing: .07,
    phrases: [
      [[0,0,.8],[1,2,.7],[2,4,.7],[3,6,1.55],[5,4,.8]],
      [[0,5,1.55],[2,4,.75],[3,2,.75],[4,1,1.65]],
      [[0,2,1.7],[2,4,.8],[3,7,1.6],[5,6,.7]],
      [[0,4,.82],[1,2,.8],[2,1,.7],[3,0,2.65]],
    ],
    bars: [[0,0],[0,1],[3,0],[4,2],[0,0],[-2,1],[4,2],[0,3]],
  },
  "viraj-gp": {
    bpm: 124, meter: 8, tonic: 57, scale: minor, lead: "guitar", groove: "surf", swing: .035,
    phrases: [
      [[0,2,.8],[1,4,.75],[2,7,1.6],[5,6,.8],[6,4,1.6]],
      [[1,0,.7],[2,2,.8],[3,4,.7],[4,5,1.7],[7,2,.8]],
      [[0,7,1.85],[2,5,.8],[4,4,1.6],[6,1,1.5]],
      [[0,4,.8],[2,2,1.55],[4,0,2.35],[7,-1,.65]],
    ],
    bars: [[0,0],[0,1],[5,0],[3,2],[0,1],[-2,2],[4,3],[0,3]],
  },
  "serit-yarisi": {
    bpm: 136, meter: 8, tonic: 62, scale: dorian, lead: "synth", groove: "drive", swing: 0,
    phrases: [
      [[0,0,1.4],[2,4,.65],[3,6,.65],[4,7,1.7],[7,4,.7]],
      [[1,2,.7],[2,4,1.6],[4,5,.7],[5,4,.7],[6,2,1.5]],
      [[0,7,2.4],[3,6,.7],[4,4,1.4],[6,2,1.3]],
      [[0,4,1.5],[2,2,.7],[3,0,2.1],[6,-1,.7],[7,1,.7]],
    ],
    bars: [[0,0],[0,1],[3,0],[3,2],[-1,0],[-1,1],[4,2],[4,3]],
  },
  "kup-vadisi": {
    bpm: 86, meter: 8, tonic: 60, scale: lydian, lead: "mallet", groove: "sway", swing: .15,
    phrases: [
      [[0,2,1.8],[3,4,.8],[4,3,2.5]],
      [[1,0,1],[3,2,1],[5,4,2.4]],
      [[0,4,1.5],[2,7,2.5],[6,6,1.6]],
      [[0,4,1.7],[3,2,1.7],[6,0,1.7]],
    ],
    bars: [[0,0],[1,1],[0,2],[-2,3],[3,0],[1,2],[-3,1],[0,3]],
  },
  "prizma-kalesi": {
    bpm: 88, meter: 6, tonic: 62, scale: minor, lead: "bell", groove: "stealth", swing: 0,
    phrases: [
      [[0,0,2.3],[3,1,.7],[4,4,1.4]],
      [[0,2,2.8],[4,1,1.4]],
      [[1,4,1],[3,7,1],[5,5,.7]],
      [[0,4,1],[2,2,1.5],[4,0,1.6]],
    ],
    bars: [[0,0],[-2,1],[0,0],[2,2],[-4,1],[-2,2],[-1,3],[0,1]],
  },
  "fosil-sokagi": {
    bpm: 112, meter: 8, tonic: 57, scale: dorian, lead: "guitar", groove: "breaks", swing: .09,
    phrases: [
      [[0,0,.72],[1,2,.75],[3,3,1.4],[5,4,.7],[7,2,.7]],
      [[0,0,1.65],[3,4,.65],[4,6,1.4],[6,4,.7]],
      [[1,4,.75],[2,6,.7],[3,7,1.65],[6,5,1.4]],
      [[0,4,.75],[1,2,1.4],[4,0,2.2],[7,-1,.7]],
    ],
    bars: [[0,0],[0,1],[3,0],[3,3],[0,2],[-1,1],[3,2],[0,3]],
  },
  "yorunge-kirici": {
    bpm: 120, meter: 8, tonic: 59, scale: minor, lead: "bell", groove: "orbit", swing: 0,
    phrases: [
      [[0,0,2.4],[4,7,2.4]],
      [[1,4,1.7],[4,6,1],[6,5,1.5]],
      [[0,7,2.5],[4,9,1.5],[7,7,.7]],
      [[0,4,2],[3,2,1],[6,0,1.5]],
    ],
    bars: [[0,0],[0,1],[-2,2],[-2,1],[-4,0],[-4,2],[-1,1],[-1,3]],
  },
  "ada-komutani": {
    bpm: 101, meter: 8, tonic: 57, scale: mixolydian, lead: "reed", groove: "march", swing: 0,
    phrases: [
      [[0,0,1.7],[2,2,.7],[3,3,.7],[4,4,2.5]],
      [[0,4,1.7],[3,6,.7],[4,4,1.6],[6,2,1.6]],
      [[0,7,2.7],[4,6,.75],[5,4,.75],[6,2,1.5]],
      [[0,2,1.7],[2,1,1.6],[4,0,3]],
    ],
    bars: [[0,0],[0,1],[-3,0],[-3,2],[-2,0],[3,1],[-3,2],[0,3]],
  },
  "neon-bolge": {
    bpm: 124, meter: 8, tonic: 63, scale: dorian, lead: "synth", groove: "disco", swing: .045,
    phrases: [
      [[1,0,.7],[2,2,.7],[4,4,.7],[5,7,1.5]],
      [[1,6,1.4],[3,4,.7],[5,2,.7],[7,3,.7]],
      [[0,4,.7],[1,7,.7],[3,6,1.4],[6,4,.7]],
      [[1,2,.7],[3,4,.7],[5,0,2]],
    ],
    bars: [[0,0],[-1,1],[0,0],[3,2],[0,2],[-1,1],[-3,0],[0,3]],
  },
  "cekirdek-kuryesi": {
    bpm: 98, meter: 6, tonic: 60, scale: dorian, lead: "mallet", groove: "pick", swing: .1,
    phrases: [
      [[0,0,.8],[2,3,.8],[4,2,1.4]],
      [[0,1,.8],[2,2,.8],[3,4,1.8]],
      [[0,4,1.4],[2,6,.7],[4,5,.7],[5,4,.7]],
      [[0,2,1.65],[3,0,1.8]],
    ],
    bars: [[0,0],[0,1],[3,0],[3,2],[1,0],[-2,1],[-3,2],[0,3]],
  },
  "dovus-arenasi": {
    bpm: 128, meter: 8, tonic: 59, scale: minor, lead: "reed", groove: "spar", swing: 0,
    phrases: [
      [[0,0,.7],[2,0,.7],[3,4,1.5],[6,3,.8]],
      [[0,2,1.6],[2,4,.7],[4,5,1.5],[7,4,.75]],
      [[1,4,.7],[2,7,1.6],[5,6,.7],[6,4,1.6]],
      [[0,5,.65],[1,4,.65],[2,2,1.5],[5,0,2.4]],
    ],
    bars: [[0,0],[-4,1],[0,0],[-2,2],[0,2],[-2,1],[-1,2],[0,3]],
  },
  "pinball-space-cadet": {
    bpm: 126, meter: 8, tonic: 62, scale: mixolydian, lead: "guitar", groove: "bounce", swing: .23,
    phrases: [
      [[0,0,.9],[2,2,.7],[3,4,1.6],[6,6,.75],[7,4,.65]],
      [[1,3,.65],[2,2,1.65],[5,0,1.5]],
      [[0,4,1.4],[2,6,.65],[3,7,1.7],[6,4,1.4]],
      [[0,6,1.4],[2,5,.7],[4,4,1.4],[6,2,1.5]],
    ],
    bars: [[0,0],[-3,1],[0,0],[3,2],[-2,1],[1,2],[-3,3],[0,1]],
  },
  "gok-adalari": {
    bpm: 104, meter: 6, tonic: 62, scale: major, lead: "flute", groove: "waltz", swing: 0,
    phrases: [
      [[0,2,1.6],[2,4,.7],[3,7,2.4]],
      [[0,6,1.6],[2,4,.7],[3,2,2]],
      [[0,4,2.25],[3,5,.75],[4,6,1.4]],
      [[0,4,.8],[1,2,.8],[3,0,2.4]],
    ],
    bars: [[0,0],[-2,1],[-3,2],[0,3],[3,0],[0,1],[-3,2],[0,3]],
  },
};

export function noteHz(score: ArcadeScore, degree: number, octave = 0) {
  const steps = score.scale.length;
  const semitone = score.scale[((degree % steps) + steps) % steps];
  const midi = score.tonic + 12 * (Math.floor(degree / steps) + octave) + semitone;
  return 440 * 2 ** ((midi - 69) / 12);
}
