import { getSettings, subscribeSettings } from "@/lib/settings";
import { getMasterOutput } from "@/lib/sounds";
import { PASSAGES, type Lane } from "./chart";

type ClockSource = { currentTime: number; state: string };
/** Musical position survives AudioContext interruption or an unavailable audio device. */
export function songClock(
  offset: number,
  source: ClockSource | null,
  wall = () => performance.now() / 1000,
) {
  let song = offset;
  let previousWall = wall();
  let previousAudio = source?.currentTime ?? 0;
  let hadAudio = source?.state === "running";
  let paused = false;
  function read() {
    const now = wall();
    const audio = source?.currentTime ?? 0;
    const hasAudio = source?.state === "running";
    if (!paused)
      song += Math.max(
        0,
        hasAudio && hadAudio ? audio - previousAudio : now - previousWall,
      );
    previousWall = now;
    previousAudio = audio;
    hadAudio = hasAudio;
    return song;
  }
  return {
    read,
    pause(value: boolean) {
      read();
      paused = value;
    },
  };
}

const downbeats = PASSAGES.flatMap((stage, passage) => {
  const count = Math.round((stage.end - stage.start) / (stage.beat / 2));
  return Array.from({ length: count }, (_, tick) => ({
    passage,
    tick,
    time: stage.start + (tick * stage.beat) / 2,
  }));
});

const dust = new WeakMap<AudioContext, AudioBuffer>();
function brush(ac: AudioContext) {
  let sample = dust.get(ac);
  if (sample) return sample;
  sample = ac.createBuffer(1, Math.ceil(ac.sampleRate * 0.25), ac.sampleRate);
  const data = sample.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
  dust.set(ac, sample);
  return sample;
}

export function harborBand(offset: number) {
  const main = getMasterOutput();
  const ac = main?.ac ?? null;
  const clock = songClock(offset, ac);
  const music = ac?.createGain();
  const pads = ac?.createGain();
  if (main && music && pads) {
    music.gain.value = 0;
    pads.gain.value = 0;
    music.connect(main.out);
    pads.connect(main.out);
  }
  let closed = false;
  function setMix() {
    if (!music || !pads || !ac) return;
    const { soundOn, arcadeMusicOn } = getSettings();
    music.gain.setTargetAtTime(
      soundOn && arcadeMusicOn && !document.hidden ? 0.7 : 0,
      ac.currentTime, 0.004,
    );
    pads.gain.setTargetAtTime(
      soundOn && !document.hidden ? 0.9 : 0,
      ac.currentTime, 0.004,
    );
  }
  setMix();
  const unsubscribe = subscribeSettings(setMix);
  function tone(
    bus: GainNode,
    at: number,
    from: number,
    to: number,
    duration: number,
    peak: number,
    wave: OscillatorType = "sine",
  ) {
    if (!ac) return;
    const source = ac.createOscillator();
    const envelope = ac.createGain();
    source.type = wave;
    source.frequency.setValueAtTime(from, at);
    source.frequency.exponentialRampToValueAtTime(to, at + duration);
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(peak, at + 0.007);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    source.connect(envelope);
    envelope.connect(bus);
    source.onended = () => {
      source.disconnect();
      envelope.disconnect();
    };
    source.start(at);
    source.stop(at + duration + 0.01);
  }
  function hiss(
    bus: GainNode,
    at: number,
    frequency: number,
    duration: number,
    peak: number,
  ) {
    if (!ac) return;
    const source = ac.createBufferSource(),
      filter = ac.createBiquadFilter(),
      envelope = ac.createGain();
    source.buffer = brush(ac);
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    filter.Q.value = 0.85;
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(peak, at + 0.005);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(bus);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      envelope.disconnect();
    };
    source.start(at);
    source.stop(at + duration + 0.006);
  }

  const chords = [
    [130.81, 103.83, 116.54, 155.56],
    [146.83, 174.61, 130.81, 110],
    [164.81, 130.81, 146.83, 196],
    [174.61, 220, 196, 130.81],
    [196, 146.83, 164.81, 220],
  ];
  function accompany(passage: number, tick: number, at: number) {
    if (!music) return;
    const beat = tick % 8,
      measure = Math.floor(tick / 8);
    const root = chords[passage][measure % 4];
    if (beat === 0 || beat === 4) {
      tone(music, at, 118, 46, 0.21, 0.18);
      tone(music, at + 0.015, root / 2, root / 2, 0.34, 0.155, "triangle");
    }
    if (beat === 2 || beat === 6) {
      hiss(music, at, 1760, 0.1, 0.14);
      tone(music, at, 231, 168, 0.085, 0.065);
    }
    if (beat % 2 === 1) hiss(music, at, 5200, beat === 7 ? 0.12 : 0.045, 0.065);
    if (beat === 0 || beat === 3 || (passage > 0 && beat === 6)) {
      const ratios =
        measure % 4 === 0 ? [1, 1.1892, 1.4983] : [1, 1.2599, 1.4983];
      for (const [i, ratio] of ratios.entries()) {
        const note = root * ratio * (beat === 3 ? 2 : 1);
        tone(
          music,
          at + 0.012 * i,
          note,
          note,
          beat === 3 ? 0.23 : 0.44,
          0.059,
          "triangle",
        );
      }
    }
    if (passage === 2 && beat === 7)
      tone(music, at, root * 3, root * 3, 0.26, 0.063);
    if (passage >= 3 && (beat === 1 || beat === 5)) {
      const upper = root * (beat === 1 ? 2 : 3);
      tone(music, at, upper, upper * 0.998, 0.16, 0.065, "sine");
    }
  }

  let index = downbeats.findIndex((e) => e.time >= offset - 0.03);
  if (index < 0) index = downbeats.length;
  function schedule() {
    if (closed || document.hidden) return;
    const song = clock.read();
    while (index < downbeats.length && downbeats[index].time <= song + 0.13) {
      const note = downbeats[index++];
      if (
        ac?.state === "running" &&
        note.time >= song - 0.07 &&
        getSettings().soundOn &&
        getSettings().arcadeMusicOn
      )
        accompany(
          note.passage,
          note.tick,
          ac.currentTime + Math.max(0.008, note.time - song),
        );
    }
  }
  function visibility() {
    clock.pause(document.hidden);
    setMix();
  }
  visibility();
  document.addEventListener("visibilitychange", visibility);
  schedule();
  const timer = window.setInterval(schedule, 48);
  return {
    time: clock.read,
    strike(lane: Lane, accent: boolean, streak: boolean) {
      if (
        closed ||
        !pads ||
        !ac ||
        ac.state !== "running" ||
        !getSettings().soundOn
      )
        return;
      const at = ac.currentTime + 0.004,
        level = accent ? 1 : 0.63;
      if (lane === 0) {
        tone(pads, at, 172, 53, 0.22, 0.38 * level);
        hiss(pads, at, 785, 0.06, 0.29 * level);
        tone(pads, at, 293, 163, 0.08, 0.17 * level);
      } else if (lane === 1) {
        tone(pads, at, 610, 454, 0.12, 0.23 * level, "triangle");
        tone(pads, at + 0.013, 932, 724, 0.092, 0.14 * level);
        hiss(pads, at, 2400, 0.043, 0.18 * level);
      } else {
        for (const [i, hz] of [659.25, 1642, 2711].entries())
          tone(
            pads,
            at,
            hz,
            hz * 0.997,
            0.52 / (i + 1),
            (0.22 * level) / (i + 1),
          );
      }
      if (streak)
        for (const [i, hz] of [523.25, 659.25, 783.99].entries())
          tone(pads, at + 0.056 * i, hz, hz, 0.21, 0.095);
    },
    close() {
      if (closed) return;
      closed = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visibility);
      unsubscribe();
      if (!ac || !music || !pads) return;
      if (ac.state !== "running") {
        music.disconnect();
        pads.disconnect();
        return;
      }
      for (const bus of [music, pads]) bus.gain.setTargetAtTime(0, ac.currentTime, 0.003);
      // Dispose on the audio clock so a suspended tab can finish the release on resume.
      const release = ac.createConstantSource();
      release.onended = () => { music.disconnect(); pads.disconnect(); release.disconnect(); };
      release.start();
      release.stop(ac.currentTime + 0.04);
    },
  };
}
