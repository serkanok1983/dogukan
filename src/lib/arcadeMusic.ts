import {
  ARCADE_SCORES,
  noteHz,
  type ArcadeScore,
  type Groove,
  type Lead,
} from "./arcadeScores";
import { getMasterOutput, isSoundOn, onAudioUnlocked } from "./sounds";
import { getSettings, subscribeSettings } from "./settings";

type Rhythm = {
  bass: readonly (readonly [eighth: number, chordDegree: number])[];
  kick: readonly number[];
  snare: readonly number[];
  hat: readonly number[];
  chords: readonly number[];
};

const rhythms: Record<Groove, Rhythm> = {
  siciliana: {
    bass: [[0, 0], [3, 4], [5, 1]],
    kick: [0], snare: [3], hat: [1, 4, 5], chords: [2, 4],
  },
  procession: {
    bass: [[0,0], [3,4], [6,1]],
    kick: [0,5], snare: [6], hat: [2,7], chords: [1,6],
  },
  jig: {
    bass: [[0,0], [3,4], [5,2]],
    kick: [0,3], snare: [4], hat: [1,2,4,5], chords: [2,5],
  },
  surf: {
    bass: [[0, 0], [2, 4], [3, 5], [4, 7], [6, 4], [7, 2]],
    kick: [0, 3, 4],
    snare: [2, 6],
    hat: [0, 1, 3, 4, 5, 7],
    chords: [1, 5, 7],
  },
  drive: {
    bass: [
      [0, 0],
      [1, 0],
      [2, 4],
      [4, 0],
      [5, 7],
      [6, 4],
    ],
    kick: [0, 4, 6],
    snare: [2, 6],
    hat: [1, 3, 5, 7],
    chords: [0, 4],
  },
  sway: {
    bass: [
      [0, 0],
      [4, 4],
    ],
    kick: [0],
    snare: [5],
    hat: [2, 6],
    chords: [2, 5],
  },
  stealth: {
    bass: [
      [0, 0],
      [4, 4],
    ],
    kick: [0],
    snare: [],
    hat: [3],
    chords: [0],
  },
  breaks: {
    bass: [
      [0, 0],
      [2, 7],
      [3, 4],
      [5, 0],
      [7, 6],
    ],
    kick: [0, 3, 5],
    snare: [2, 6],
    hat: [0, 1, 3, 4, 5, 7],
    chords: [1, 4, 7],
  },
  orbit: {
    bass: [
      [0, 0],
      [3, 4],
      [4, 7],
      [7, 4],
    ],
    kick: [0, 4],
    snare: [6],
    hat: [1, 5, 7],
    chords: [0, 4],
  },
  march: {
    bass: [
      [0, 0],
      [2, 4],
      [4, 0],
      [6, 4],
    ],
    kick: [0, 4],
    snare: [2, 5, 6],
    hat: [],
    chords: [0, 4],
  },
  disco: {
    bass: [
      [0, 0],
      [1, 7],
      [3, 4],
      [4, 0],
      [5, 7],
      [7, 4],
    ],
    kick: [0, 2, 4, 6],
    snare: [2, 6],
    hat: [1, 3, 5, 7],
    chords: [1, 3, 5, 7],
  },
  pick: {
    bass: [
      [0, 0],
      [3, 4],
    ],
    kick: [0],
    snare: [3],
    hat: [2, 5],
    chords: [1, 4],
  },
  spar: {
    bass: [
      [0, 0],
      [2, 0],
      [3, 4],
      [5, 0],
      [6, 4],
    ],
    kick: [0, 3, 4],
    snare: [2, 6],
    hat: [0, 2, 4, 6],
    chords: [0, 3],
  },
  bounce: {
    bass: [
      [0, 0],
      [2, 2],
      [4, 4],
      [6, 5],
    ],
    kick: [0, 4],
    snare: [2, 6],
    hat: [1, 3, 5, 7],
    chords: [2, 5],
  },
  waltz: {
    bass: [
      [0, 0],
      [3, 4],
    ],
    kick: [0],
    snare: [],
    hat: [2, 4],
    chords: [2, 4],
  },
  catapult: {
    bass: [
      [0, 0],
      [3, 4],
      [5, 2],
      [6, 4],
    ],
    kick: [0, 3, 5],
    snare: [2, 6],
    hat: [1, 4, 7],
    chords: [0, 4],
  },
  locomotive: {
    bass: [
      [0, 0],
      [2, 4],
      [4, 0],
      [6, 5],
    ],
    kick: [0, 4],
    snare: [2, 6],
    hat: [0, 1, 2, 3, 4, 5, 6, 7],
    chords: [1, 5],
  },
  rotor: {
    bass: [
      [0, 0],
      [1, 0],
      [3, 4],
      [5, 6],
      [6, 4],
    ],
    kick: [0, 3, 6],
    snare: [2, 6],
    hat: [1, 2, 4, 5, 7],
    chords: [0, 3, 6],
  },
  musicbox: {
    bass: [
      [0, 0],
      [3, 4],
    ],
    kick: [],
    snare: [],
    hat: [2, 5],
    chords: [0, 3],
  },
  lagoon: {
    bass: [
      [0, 0],
      [4, 4],
      [6, 2],
    ],
    kick: [0],
    snare: [],
    hat: [3, 7],
    chords: [0, 4],
  },
};

type Timbre = {
  wave: OscillatorType;
  overtone: number;
  attack: number;
  sustain: number;
  tail: number;
};
const voices: Record<Lead, Timbre> = {
  synth: {
    wave: "triangle",
    overtone: 2,
    attack: 0.012,
    sustain: 0.56,
    tail: 0.085,
  },
  reed: {
    wave: "triangle",
    overtone: 3,
    attack: 0.033,
    sustain: 0.78,
    tail: 0.065,
  },
  flute: {
    wave: "sine",
    overtone: 2,
    attack: 0.054,
    sustain: 0.82,
    tail: 0.13,
  },
  guitar: {
    wave: "triangle",
    overtone: 2,
    attack: 0.006,
    sustain: 0.23,
    tail: 0.065,
  },
  mallet: {
    wave: "sine",
    overtone: 3.01,
    attack: 0.004,
    sustain: 0.12,
    tail: 0.115,
  },
  bell: {
    wave: "sine",
    overtone: 2.76,
    attack: 0.005,
    sustain: 0.19,
    tail: 0.255,
  },
};

function createBand(ac: AudioContext, out: AudioNode, score: ArcadeScore) {
  const bus = ac.createGain();
  bus.gain.value = 0.42;
  const playing = new Map<AudioScheduledSourceNode, () => void>();
  let stopping = false;

  // A short high-passed noise sample is reused for brushed snare and shaker hits.
  const noise = ac.createBuffer(
    1,
    Math.ceil(ac.sampleRate * 0.14),
    ac.sampleRate,
  );
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  bus.connect(out);

  function play(
    source: AudioScheduledSourceNode,
    path: AudioNode[],
    time: number,
    end: number,
  ) {
    const disconnect = () => {
      source.onended = null;
      playing.delete(source);
      source.disconnect();
      for (const node of path) node.disconnect();
      if (stopping && !playing.size) bus.disconnect();
    };
    playing.set(source, disconnect);
    source.onended = disconnect;
    source.start(time);
    source.stop(end);
  }

  function tone(
    wave: OscillatorType,
    hz: number,
    time: number,
    hold: number,
    peak: number,
    attack: number,
    sustain: number,
    tail: number,
    endHz?: number,
  ) {
    const oscillator = ac.createOscillator();
    const envelope = ac.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(hz, time);
    if (endHz)
      oscillator.frequency.exponentialRampToValueAtTime(endHz, time + hold);
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(
      peak,
      time + Math.min(attack, hold * 0.45),
    );
    envelope.gain.exponentialRampToValueAtTime(peak * sustain, time + hold);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + hold + tail);
    oscillator.connect(envelope);
    envelope.connect(bus);
    play(oscillator, [envelope], time, time + hold + tail + 0.005);
  }

  function brush(time: number, snare: boolean) {
    const source = ac.createBufferSource();
    const filter = ac.createBiquadFilter();
    const envelope = ac.createGain();
    const length = snare ? 0.11 : 0.047;
    source.buffer = noise;
    filter.type = snare ? "bandpass" : "highpass";
    filter.frequency.value = snare ? 1700 : 5500;
    filter.Q.value = 0.7;
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.linearRampToValueAtTime(snare ? 0.11 : 0.048, time + 0.003);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + length);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(bus);
    play(source, [filter, envelope], time, time + length);
  }

  const eighth = 30 / score.bpm;
  const rhythm = rhythms[score.groove];
  const voice = voices[score.lead];

  function tick(step: number, time: number) {
    const bar = Math.floor(step / score.meter) % score.bars.length;
    const pulse = step % score.meter;
    const secondChorus = step >= score.meter * score.bars.length;
    const [root, phrase] = score.bars[bar];
    const at = time + (pulse % 2) * score.swing * eighth;
    const note = score.phrases[phrase].find(([start]) => start === pulse);
    if (note) {
      const hz = noteHz(score, root + note[1]);
      const hold = note[2] * eighth;
      tone(
        voice.wave,
        hz,
        at,
        hold,
        0.145,
        voice.attack,
        voice.sustain,
        voice.tail,
      );
      tone(
        "sine",
        hz * voice.overtone,
        at,
        hold * 0.56,
        0.032,
        voice.attack * 0.7,
        0.1,
        voice.tail,
      );
      // A harmony enters for the lift, leaving the opening phrase more exposed.
      if (bar === 6 || (secondChorus && note[2] >= 1.5))
        tone(
          "sine",
          noteHz(score, root + note[1] - 2),
          at + 0.013,
          hold,
          0.051,
          0.025,
          0.48,
          0.1,
        );
    }
    // On the return, the unoccupied offbeats answer the melody as a quiet harp.
    if (secondChorus && !note && pulse % 2 === 1) {
      const answer = [4, 2, 6, 4][Math.floor(pulse / 2)];
      tone(
        "triangle",
        noteHz(score, root + answer),
        at,
        eighth * 0.52,
        0.042,
        0.008,
        0.2,
        0.14,
      );
    }
    const bass = rhythm.bass.find(([start]) => start === pulse);
    if (bass)
      tone(
        "triangle",
        noteHz(score, root + bass[1], -1),
        at,
        eighth * 1.12,
        0.13,
        0.013,
        0.58,
        0.065,
      );

    if (rhythm.chords.includes(pulse)) {
      const gate = eighth * (rhythm.chords.length === 1 ? 3.5 : 1.15);
      for (const [order, degree] of [2, 4].entries()) {
        tone(
          "sine",
          noteHz(score, root + degree, -1),
          at + order * 0.019,
          gate,
          0.056,
          0.028,
          0.55,
          0.12,
        );
      }
    }
    if (rhythm.kick.includes(pulse))
      tone("sine", 142, at, 0.09, 0.2, 0.004, 0.28, 0.065, 52);
    if (rhythm.snare.includes(pulse)) brush(at, true);
    if (rhythm.hat.includes(pulse)) brush(at, false);
    if (bar === score.bars.length - 1 && pulse === score.meter - 1)
      brush(at + eighth * 0.45, false);
  }

  function stop() {
    stopping = true;
    if (!playing.size) {
      bus.disconnect();
      return;
    }
    // Fade the entire band together before disconnecting. Future notes scheduled
    // by the lookahead clock stop behind the same quiet bus.
    const now = ac.currentTime;
    bus.gain.setValueAtTime(bus.gain.value, now);
    bus.gain.linearRampToValueAtTime(0, now + 0.012);
    for (const [source, disconnect] of playing) {
      try {
        source.stop(now + 0.014);
        if (ac.state !== "running") disconnect();
      } catch {
        disconnect();
      }
    }
  }

  return { eighth, tick, stop };
}

const noop = () => {};
let activeStop: (() => void) | null = null;
let bookmark = { slug: "", step: 0 };

/** Shared Web Audio transport. The game shell owns its running/paused lifetime. */
export function startArcadeMusic(slug: string): () => void {
  if (typeof window === "undefined" || !Object.hasOwn(ARCADE_SCORES, slug))
    return noop;
  activeStop?.();
  if (bookmark.slug !== slug) bookmark = { slug, step: 0 };
  const score = ARCADE_SCORES[slug];
  let context: AudioContext | undefined;
  let band: ReturnType<typeof createBand> | undefined;
  let timer: number | undefined;
  let nextTime = 0;
  let disposed = false;

  function silence() {
    if (timer !== undefined) window.clearInterval(timer);
    timer = undefined;
    band?.stop();
    band = undefined;
  }

  function schedule() {
    if (!context || !band) return;
    try {
      const now = context.currentTime;
      nextTime = Math.max(nextTime, now + 0.014);
      while (nextTime < now + 0.175) {
        band.tick(bookmark.step, nextTime);
        bookmark.step =
          (bookmark.step + 1) % (2 * score.meter * score.bars.length);
        nextTime += band.eighth;
      }
    } catch {
      silence();
    }
  }

  function sync() {
    if (
      disposed ||
      !context ||
      context.state !== "running" ||
      document.hidden ||
      !isSoundOn() ||
      !getSettings().arcadeMusicOn
    ) {
      silence();
      return;
    }
    if (band) return;
    const master = getMasterOutput();
    if (!master) return;
    try {
      band = createBand(context, master.out, score);
      nextTime = context.currentTime + 0.02;
      timer = window.setInterval(schedule, 75);
      schedule();
    } catch {
      silence();
    }
  }

  document.addEventListener("visibilitychange", sync);
  const unsubscribe = subscribeSettings(sync);
  const detachUnlock = onAudioUnlocked((ac) => {
    context = ac;
    ac.addEventListener("statechange", sync);
    sync();
  });
  function stop() {
    if (disposed) return;
    disposed = true;
    silence();
    detachUnlock();
    unsubscribe();
    document.removeEventListener("visibilitychange", sync);
    context?.removeEventListener("statechange", sync);
    if (activeStop === stop) activeStop = null;
  }
  activeStop = stop;
  return stop;
}
