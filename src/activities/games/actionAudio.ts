import { getMasterOutput, isSoundOn } from "@/lib/sounds";

type Layer = {
  from: number;
  to: number;
  duration: number;
  volume: number;
  noise?: number;
  grit?: number;
  delay?: number;
};

const light = (
  from: number,
  to: number,
  duration: number,
  volume: number,
  delay = 0,
): Layer => ({ from, to, duration, volume, delay });

const texture = (
  from: number,
  to: number,
  duration: number,
  volume: number,
  noise: number,
  grit: number,
): Layer => ({ from, to, duration, volume, noise, grit });

// Each sample is made on its first hit. Short envelopes leave space for the
// score, and impacts retain a pitched component on small phone speakers.
const patches = {
  checkpoint: [light(660, 660, .13, .12), light(990, 990, .19, .13, .08)],
  speedStrip: [texture(200, 810, .33, .17, .22, .5), light(510, 1450, .24, .08, .065)],
  shovel: [texture(920, 240, .16, .18, .65, .52), light(390, 100, .08, .12, .12)],
  sandStep: [texture(910, 590, .068, .06, .75, .83)],
  shallows: [texture(920, 1850, .18, .12, .85, .49), light(480, 790, .13, .054, .03)],
  stoneBed: [texture(720, 135, .14, .24, .43, .53), light(250, 105, .11, .13)],
  deckBoards: [texture(590, 210, .125, .18, .18, .42), light(960, 310, .12, .16, .07)],
  timberChop: [texture(995, 220, .061, .23, .5, .3), light(212, 82, .16, .22), light(860, 320, .075, .075, .053)],
  oreVein: [texture(960, 320, .064, .18, .38, .55), light(1260, 1160, .18, .135), light(1940, 1810, .2, .065, .021)],
  forgeTool: [light(770, 680, .12, .17), light(1150, 1000, .12, .13, .102), light(1460, 1450, .23, .11, .213)],
  cabinHinge: [texture(270, 530, .16, .115, .16, .9), light(660, 380, .13, .065, .075), light(167, 89, .074, .15, .163)],
  stoneSteps: [texture(560, 210, .08, .19, .33, .45), light(680, 320, .11, .15, .08), light(850, 425, .13, .15, .16)],
  workshopRoof: [texture(740, 180, .14, .17, .23, .44), light(1180, 370, .09, .16, .06), light(860, 365, .12, .18, .18)],
  winch: [texture(265, 640, .28, .20, .13, .78), light(1650, 1180, .18, .11, .19), light(660, 550, .22, .1, .24)],
  glassBrick: [
    light(587, 560, 0.16, 0.22),
    light(1190, 1070, 0.11, 0.09),
    texture(1670, 440, 0.09, 0.12, 0.58, 0.36),
  ],
  paddle: [
    texture(295, 154, 0.09, 0.24, 0.14, 0.35),
    light(885, 410, 0.05, 0.07),
  ],
  gear: [texture(155, 88, 0.085, 0.12, 0.25, 0.35)],
  overtake: [texture(360, 99, 0.28, 0.12, 0.57, 0.15)],
  slipstream: [
    texture(120, 380, 0.32, 0.13, 0.3, 0.55),
    light(659, 990, 0.13, 0.09, 0.18),
  ],
  nitro: [
    texture(95, 480, 0.46, 0.17, 0.52, 0.62),
    light(210, 675, 0.22, 0.08),
  ],
  skid: [texture(950, 130, 0.28, 0.17, 0.52, 0.5), light(125, 48, 0.21, 0.2)],
  swing: [texture(320, 95, 0.12, 0.09, 0.7, 0.18)],
  steel: [
    texture(185, 60, 0.17, 0.22, 0.28, 0.55),
    light(1420, 560, 0.09, 0.1),
  ],
  servo: [
    texture(250, 850, 0.15, 0.13, 0.12, 0.85),
    light(430, 920, 0.11, 0.05),
  ],
  overload: [
    texture(114, 62, 0.28, 0.19, 0.33, 0.48),
    light(640, 1000, 0.15, 0.12),
    light(1000, 1550, 0.16, 0.09, 0.09),
  ],
  arenaStrike: [
    texture(210, 77, 0.14, 0.17, 0.38, 0.3),
    light(83, 44, 0.18, 0.16),
  ],
  guard: [
    light(1080, 420, 0.13, 0.15),
    texture(760, 170, 0.065, 0.09, 0.6, 0.3),
  ],
  riposte: [
    light(880, 1046, 0.17, 0.12),
    light(1318, 1568, 0.21, 0.1, 0.04),
    light(196, 98, 0.1, 0.1),
  ],
  launch: [
    texture(82, 330, 0.23, 0.13, 0.4, 0.68),
    light(440, 138, 0.15, 0.06),
  ],
  flipper: [
    texture(215, 75, 0.075, 0.16, 0.3, 0.6),
    light(980, 365, 0.055, 0.075),
  ],
  rail: [
    light(1180, 990, 0.095, 0.095),
    texture(240, 140, 0.06, 0.073, 0.42, 0.55),
  ],
  bumper: [
    light(286, 275, 0.19, 0.18),
    light(740, 695, 0.13, 0.12),
    light(1540, 1460, 0.078, 0.055),
  ],
  jackpot: [
    light(523, 523, 0.22, 0.14),
    light(659, 659, 0.22, 0.12, 0.075),
    light(784, 784, 0.22, 0.12, 0.15),
    light(1046, 1046, 0.31, 0.13, 0.23),
  ],
  plasma: [
    light(1220, 180, 0.155, 0.14),
    texture(510, 105, 0.1, 0.09, 0.14, 0.74),
  ],
  fracture: [
    texture(160, 45, 0.24, 0.19, 0.62, 0.48),
    light(500, 115, 0.1, 0.11),
  ],
  prism: [light(682, 820, 0.2, 0.12), light(1023, 1230, 0.21, 0.08, 0.03)],
  barrier: [
    texture(170, 505, 0.24, 0.14, 0.11, 0.65),
    light(355, 995, 0.24, 0.075),
  ],
} satisfies Record<string, Layer[]>;

export type ActionCue = keyof typeof patches;
const samples = new WeakMap<AudioContext, Map<ActionCue, AudioBuffer>>();
const sounding = new WeakMap<AudioContext, Map<AudioBufferSourceNode, GainNode>>();

function sampleFor(ac: AudioContext, cue: ActionCue) {
  let cache = samples.get(ac);
  if (!cache) {
    cache = new Map();
    samples.set(ac, cache);
  }
  const saved = cache.get(cue);
  if (saved) return saved;
  const layers: Layer[] = patches[cue];
  const rate = 22050;
  const duration = Math.max(...layers.map((v) => v.duration + (v.delay ?? 0)));
  const buffer = ac.createBuffer(1, Math.ceil(duration * rate) + 1, rate);
  const data = buffer.getChannelData(0);
  let seed = 1729;
  for (const v of layers) {
    const offset = Math.round((v.delay ?? 0) * rate);
    const length = Math.floor(v.duration * rate);
    let phase = 0,
      air = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      phase += ((Math.PI * 2) / rate) * v.from * (v.to / v.from) ** t;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      air = air * 0.4 + (seed / 2147483648 - 1) * 0.6;
      const body = Math.sin(phase + (v.grit ?? 0) * Math.sin(phase * 2.41));
      const noise = v.noise ?? 0;
      const env = Math.min(1, i / 64) * (1 - t) ** 2;
      data[offset + i] += ((1 - noise) * body + noise * air) * v.volume * env;
    }
  }
  cache.set(cue, buffer);
  return buffer;
}

export function playActionCue(cue: ActionCue, pitch = 1) {
  if (!isSoundOn() || (typeof document !== "undefined" && document.hidden))
    return;
  const output = getMasterOutput();
  if (!output || output.ac.state !== "running") return;
  const { ac, out } = output;
  try {
    let group = sounding.get(ac);
    if (!group) {
      group = new Map();
      sounding.set(ac, group);
    }
    if (group.size >= 12) {
      const oldest = group.entries().next().value;
      if (oldest) {
        const [voice, level] = oldest;
        group.delete(voice);
        const now = ac.currentTime;
        level.gain.setValueAtTime(1, now);
        level.gain.linearRampToValueAtTime(0, now + 0.008);
        voice.stop(now + 0.009);
      }
    }
    const source = ac.createBufferSource();
    const gain = ac.createGain();
    source.buffer = sampleFor(ac, cue);
    source.playbackRate.value = Math.min(2, Math.max(0.6, pitch));
    source.connect(gain);
    gain.connect(out);
    group.set(source, gain);
    source.onended = () => {
      group.delete(source);
      source.disconnect();
      gain.disconnect();
    };
    source.start();
  } catch {
    // Audio can be interrupted by the OS between a touch and its feedback.
  }
}
