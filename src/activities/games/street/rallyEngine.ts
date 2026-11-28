import { getMasterOutput } from "@/lib/sounds";
import type { CarId } from "./garage";

export type RoadSurface = "asphalt" | "gravel" | "ice" | "sand";
const engines = {
  mercan: {
    wave: "sawtooth",
    idle: 73,
    revs: 3.6,
    harmonic: 1.995,
    cutoff: 680,
  },
  simsek: {
    wave: "triangle",
    idle: 102,
    revs: 4.7,
    harmonic: 3.01,
    cutoff: 1150,
  },
  poyraz: { wave: "sine", idle: 142, revs: 5.4, harmonic: 1.505, cutoff: 2200 },
  kaya: { wave: "sawtooth", idle: 56, revs: 2.7, harmonic: 2.49, cutoff: 480 },
  kartal: {
    wave: "sawtooth",
    idle: 86,
    revs: 4.4,
    harmonic: 2.51,
    cutoff: 1100,
  },
  bora: { wave: "triangle", idle: 64, revs: 3.8, harmonic: 1.51, cutoff: 730 },
} as const satisfies Record<
  CarId,
  {
    wave: OscillatorType;
    idle: number;
    revs: number;
    harmonic: number;
    cutoff: number;
  }
>;
const tread = {
  asphalt: { hz: 1460, level: 0.018 },
  gravel: { hz: 910, level: 0.095 },
  ice: { hz: 2200, level: 0.041 },
  sand: { hz: 620, level: 0.087 },
};
const noiseCache = new WeakMap<AudioContext, AudioBuffer>();
function roadNoise(ac: AudioContext) {
  const ready = noiseCache.get(ac);
  if (ready) return ready;
  const sample = ac.createBuffer(1, 16384, 22050);
  const data = sample.getChannelData(0);
  let seed = 375;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed / 2147483648 - 1;
  }
  noiseCache.set(ac, sample);
  return sample;
}

export function startRallyEngine(car: CarId = "mercan") {
  const output = getMasterOutput();
  if (!output) return;
  const { ac, out } = output;
  const voice = engines[car];
  const motor = ac.createOscillator(),
    exhaust = ac.createOscillator();
  const filter = ac.createBiquadFilter(),
    gain = ac.createGain();
  const tires = ac.createBufferSource(),
    contact = ac.createBiquadFilter(),
    tireGain = ac.createGain();
  motor.type = voice.wave;
  exhaust.type = "triangle";
  filter.type = "lowpass";
  filter.Q.value = 0.55;
  gain.gain.value = 0;
  tires.buffer = roadNoise(ac);
  tires.loop = true;
  contact.type = "bandpass";
  contact.Q.value = 0.82;
  tireGain.gain.value = 0;
  tires.connect(contact).connect(tireGain).connect(out);
  motor.connect(filter);
  exhaust.connect(filter);
  filter.connect(gain).connect(out);
  motor.start();
  exhaust.start();
  tires.start();
  let nextUpdate = 0,
    stopped = false;
  return {
    rev(
      speed: number,
      boost: number,
      stun: number,
      surface: RoadSurface = "asphalt",
      handlingLoad = 0,
      throttle = true,
    ) {
      const time = ac.currentTime;
      if (stopped || time < nextUpdate) return;
      nextUpdate = time + 0.05;
      const gear =
        car === "poyraz"
          ? 0
          : speed < 18
            ? 0
            : speed < 36
              ? 1
              : speed < 48
                ? 2
                : speed < 62
                  ? 3
                  : 4;
      const hz = voice.idle + speed * voice.revs - gear * 23;
      motor.frequency.setTargetAtTime(hz, time, 0.075);
      exhaust.frequency.setTargetAtTime(hz * voice.harmonic, time, 0.075);
      filter.frequency.setTargetAtTime(
        voice.cutoff * (boost > 0 ? 1.72 : throttle ? 1 : 0.65),
        time,
        0.09,
      );
      gain.gain.setTargetAtTime(
        stun > 0 ? 0.018 : boost > 0 ? 0.053 : throttle ? 0.04 : 0.024,
        time,
        0.035,
      );
      const load = Math.min(1, Math.abs(handlingLoad)),
        bed = tread[surface];
      contact.frequency.setTargetAtTime(bed.hz + load * 780, time, 0.06);
      tireGain.gain.setTargetAtTime(
        Math.min(1, speed / 32) * (bed.level + load * 0.082),
        time,
        0.055,
      );
    },
    stop() {
      if (stopped) return;
      stopped = true;
      const time = ac.currentTime;
      for (const bus of [gain, tireGain]) {
        bus.gain.cancelScheduledValues(time);
        bus.gain.setTargetAtTime(0, time, 0.008);
      }
      tires.onended = () => {
        for (const node of [
          motor,
          exhaust,
          tires,
          contact,
          tireGain,
          filter,
          gain,
        ])
          node.disconnect();
      };
      for (const source of [motor, exhaust, tires]) source.stop(time + 0.04);
    },
  };
}
