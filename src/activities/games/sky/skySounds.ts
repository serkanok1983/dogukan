import { getMasterOutput, isSoundOn, sounds } from "@/lib/sounds";
import type { SkyAction } from "./moves";
import type { SkyEvent } from "./world";

type Voice = "body" | "air";
type Layer = { voice: Voice; from: number; to: number; seconds: number; level: number; delay: number; attack: number };
const body = (from: number, to: number, seconds: number, level: number, delay = 0): Layer =>
  ({ voice: "body", from, to, seconds, level, delay, attack: 0.003 });
const air = (from: number, to: number, seconds: number, level: number, attack = 0.009, delay = 0): Layer =>
  ({ voice: "air", from, to, seconds, level, attack, delay });

// The dry crack and cloth sweep occupy the midrange, so the impact survives
// phone speakers. A second, delayed transient belongs to the material hit.
const patches = {
  jab: [air(900, 3300, 0.105, 0.46), body(660, 240, 0.10, 0.22, 0.018)],
  hook: [air(3100, 850, 0.135, 0.52), body(820, 230, 0.13, 0.25, 0.027)],
  finisher: [air(1050, 3700, 0.155, 0.50), body(650, 170, 0.19, 0.32, 0.04), air(2100, 800, 0.09, 0.24, 0.002, 0.062)],
  dash: [air(600, 2900, 0.22, 0.41, 0.022), body(220, 530, 0.13, 0.16)],
  rise: [body(410, 930, 0.20, 0.23), air(1100, 3800, 0.19, 0.43, 0.020)],
  dive: [air(3200, 690, 0.23, 0.39, 0.014), body(620, 215, 0.20, 0.16)],
  springHit: [air(2800, 1200, 0.075, 0.47, 0.001), body(460, 140, 0.14, 0.31), body(820, 510, 0.115, 0.15, 0.030)],
  stoneHit: [air(3300, 840, 0.10, 0.43, 0.002), body(390, 112, 0.18, 0.31), body(1160, 890, 0.07, 0.19, 0.015)],
  woodBreak: [air(2600, 620, 0.16, 0.45, 0.001), body(680, 330, 0.09, 0.33), body(950, 510, 0.08, 0.24, 0.048), air(2100, 1150, 0.12, 0.32, 0.002, 0.091)],
  heavy: [body(340, 80, 0.27, 0.38), air(2700, 480, 0.24, 0.46, 0.002), body(620, 240, 0.13, 0.18, 0.025)],
  land: [air(1900, 370, 0.09, 0.21, 0.003), body(380, 130, 0.08, 0.17)],
  wing: [air(600, 1900, 0.21, 0.23, 0.035), body(440, 640, 0.19, 0.11)],
  plank: [body(740, 330, 0.08, 0.20), body(480, 280, 0.11, 0.16, 0.038)],
  warning: [body(540, 840, 0.13, 0.14), body(800, 980, 0.10, 0.10, 0.12)],
} satisfies Record<string, Layer[]>;

type Cue = keyof typeof patches;
const sampleRate = 22050;
const samples = new WeakMap<AudioContext, Map<Cue, AudioBuffer>>();
const impactBuses = new WeakMap<AudioContext, WaveShaperNode>();

function impactBus(ac: AudioContext, out: AudioNode) {
  const cached = impactBuses.get(ac);
  if (cached) return cached;
  const limiter = ac.createWaveShaper();
  const curve = new Float32Array(1025);
  for (let i = 0; i < curve.length; i++) {
    const x = i / 512 - 1;
    const magnitude = Math.abs(x);
    // Leave the air and the attack intact. Round only loud overlaps so the
    // landing, impact, music and crystal chime can play on the same frame.
    curve[i] = Math.sign(x) * (magnitude <= 0.34 ? magnitude : 0.34 + 0.26 * Math.tanh((magnitude - 0.34) / 0.26));
  }
  limiter.curve = curve;
  limiter.connect(out);
  impactBuses.set(ac, limiter);
  return limiter;
}

function sampleFor(ac: AudioContext, cue: Cue) {
  let cache = samples.get(ac);
  if (!cache) {
    cache = new Map();
    samples.set(ac, cache);
  }
  const cached = cache.get(cue);
  if (cached) return cached;
  const layers = patches[cue];
  const length = Math.ceil(Math.max(...layers.map(l => l.seconds + l.delay)) * sampleRate) + 1;
  const sample = ac.createBuffer(1, length, sampleRate);
  const data = sample.getChannelData(0);
  let seed = 90817;
  for (const layer of layers) {
    const offset = Math.round(layer.delay * sampleRate);
    const count = Math.floor(layer.seconds * sampleRate);
    let phase = 0, band = 0, low = 0, frequency = layer.from;
    const glide = (layer.to / layer.from) ** (1 / count);
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const envelope = Math.min(1, i / (layer.attack * sampleRate)) * (1 - t) ** 1.6;
      let value: number;
      if (layer.voice === "air") {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const noise = seed / 2147483648 - 1;
        const step = 2 * Math.sin(Math.PI * frequency / sampleRate);
        low += step * band;
        band += step * (noise - low - 0.9 * band);
        value = band;
      } else {
        phase += 2 * Math.PI * frequency / sampleRate;
        value = 0.76 * Math.sin(phase) + 0.24 * Math.sin(phase * 2.03);
      }
      data[offset + i] += value * envelope * layer.level;
      frequency *= glide;
    }
  }
  cache.set(cue, sample);
  return sample;
}

// iOS can interrupt the context while the page remains visible. Resume on the
// next physical control press, before the simulation consumes that input.
export function wakeSkyAudio() {
  if (!isSoundOn()) return;
  const bus = getMasterOutput();
  if (bus && bus.ac.state !== "running" && bus.ac.state !== "closed") sounds.unlock();
}

export function skySound(cue: Cue, delay = 0) {
  if (!isSoundOn() || (typeof document !== "undefined" && document.hidden)) return;
  const bus = getMasterOutput();
  if (!bus || bus.ac.state !== "running") return;
  try {
    const source = bus.ac.createBufferSource();
    source.buffer = sampleFor(bus.ac, cue);
    source.connect(impactBus(bus.ac, bus.out));
    source.onended = () => source.disconnect();
    source.start(bus.ac.currentTime + delay);
  } catch {
    // The OS can reclaim audio between the input frame and playback.
  }
}

export function playSkyMoves(events: readonly SkyEvent[], action: SkyAction) {
  if (events.includes("punch")) skySound(action === "punch3" ? "finisher" : action === "punch2" ? "hook" : "jab");
  if (events.includes("dash")) skySound("dash");
  if (events.includes("dive")) skySound("dive");
  if (events.includes("uppercut")) skySound("rise");
  if (events.includes("slam")) skySound("heavy");
  // Let the cloth sweep lead the contact when the fist already overlaps a
  // target. A contact reached on a later simulation frame sounds immediately.
  if (events.includes("hit")) {
    const delay = events.includes("punch") || events.includes("uppercut") || events.includes("dash") ? 0.022 : 0;
    const material = events.includes("release") ? "woodBreak" : events.includes("stoneHit") ? "stoneHit" : "springHit";
    skySound(material, delay);
  }
  if (events.includes("land")) skySound("land");
}
