import { getMasterOutput, isSoundOn } from "@/lib/sounds";

type Note = readonly [
  OscillatorType | "grain",
  number,
  number,
  number,
  number,
  number?,
];

// Each instrument combines a short attack with a different resonant tail.
// Frequencies are in hertz, times are in seconds.
const instruments = {
  prism: [
    ["triangle", 330, 910, 0.12, 0.11],
    ["sine", 940, 300, 0.16, 0.07, 0.035],
  ],
  ward: [
    ["sine", 660, 1320, 0.24, 0.12],
    ["triangle", 988, 1480, 0.22, 0.07, 0.06],
  ],
  barrier: [
    ["grain", 1500, 280, 0.18, 0.17],
    ["sine", 350, 86, 0.32, 0.13],
  ],
  crystal: [
    ["sine", 1050, 1100, 0.19, 0.11],
    ["sine", 1540, 1500, 0.27, 0.07, 0.045],
  ],
  orders: [
    ["sine", 380, 520, 0.075, 0.1],
    ["triangle", 630, 630, 0.1, 0.075, 0.075],
  ],
  hull: [
    ["grain", 900, 220, 0.12, 0.13],
    ["triangle", 155, 60, 0.22, 0.12],
  ],
  crane: [
    ["triangle", 152, 245, 0.125, 0.09],
    ["sine", 375, 500, 0.15, 0.08, 0.08],
  ],
  tower: [
    ["sine", 725, 330, 0.13, 0.1],
    ["triangle", 900, 540, 0.09, 0.055, 0.035],
  ],
  etch: [
    ["sawtooth", 145, 260, 0.08, 0.045],
    ["sine", 530, 400, 0.12, 0.06],
  ],
  circuit: [
    ["sine", 330, 660, 0.15, 0.11],
    ["triangle", 495, 990, 0.18, 0.07, 0.06],
  ],
  freeze: [
    ["sine", 1120, 480, 0.28, 0.1],
    ["grain", 3600, 750, 0.23, 0.08, 0.03],
  ],
  soil: [
    ["grain", 1100, 240, 0.075, 0.19],
    ["triangle", 115, 64, 0.09, 0.07],
  ],
  rubble: [
    ["grain", 850, 150, 0.17, 0.19],
    ["sine", 124, 43, 0.25, 0.14],
  ],
  timber: [
    ["triangle", 222, 112, 0.11, 0.12],
    ["grain", 1600, 570, 0.065, 0.14, 0.04],
  ],
  dodge: [
    ["grain", 420, 2100, 0.095, 0.1],
    ["triangle", 520, 830, 0.13, 0.08, 0.045],
  ],
} as const satisfies Record<string, readonly Note[]>;

const grains = new WeakMap<AudioContext, AudioBuffer>();

function grain(context: AudioContext) {
  const cached = grains.get(context);
  if (cached) return cached;
  const buffer = context.createBuffer(
    1,
    Math.ceil(context.sampleRate * 0.3),
    context.sampleRate,
  );
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  grains.set(context, buffer);
  return buffer;
}

export function expeditionEffect(name: keyof typeof instruments, pitch = 1) {
  if (!isSoundOn()) return;
  const master = getMasterOutput();
  if (!master || master.ac.state !== "running") return;
  const { ac, out } = master;
  try {
    const notes: readonly Note[] = instruments[name];
    for (const [type, from, to, duration, volume, offset = 0] of notes) {
      const start = ac.currentTime + offset,
        end = start + duration;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      gain.connect(out);
      if (type === "grain") {
        const source = ac.createBufferSource(),
          filter = ac.createBiquadFilter();
        source.buffer = grain(ac);
        filter.type = "bandpass";
        filter.Q.value = 0.72;
        filter.frequency.setValueAtTime(from * pitch, start);
        filter.frequency.exponentialRampToValueAtTime(to * pitch, end);
        source.connect(filter);
        filter.connect(gain);
        source.onended = () => {
          source.disconnect();
          filter.disconnect();
          gain.disconnect();
        };
        source.start(start);
        source.stop(end);
      } else {
        const source = ac.createOscillator();
        source.type = type;
        source.frequency.setValueAtTime(from * pitch, start);
        source.frequency.exponentialRampToValueAtTime(to * pitch, end);
        source.connect(gain);
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
        };
        source.start(start);
        source.stop(end);
      }
    }
  } catch {
    // Audio may be interrupted by the system while the game is active.
  }
}
