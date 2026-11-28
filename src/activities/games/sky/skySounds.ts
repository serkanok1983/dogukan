import { getMasterOutput, isSoundOn } from "@/lib/sounds";

type Sweep = readonly [number, number, number, number, OscillatorType];
const cues = {
  swipe: [[190, 64, 0.08, 0.1, "triangle"]],
  impact: [
    [130, 35, 0.17, 0.18, "sine"],
    [510, 105, 0.065, 0.055, "sawtooth"],
  ],
  heavy: [
    [180, 32, 0.3, 0.22, "sine"],
    [780, 120, 0.08, 0.055, "sawtooth"],
  ],
  wing: [
    [320, 640, 0.18, 0.08, "triangle"],
    [230, 410, 0.24, 0.035, "sine"],
  ],
  plank: [
    [380, 95, 0.08, 0.13, "triangle"],
    [128, 82, 0.14, 0.12, "sine"],
  ],
  warning: [[520, 695, 0.14, 0.085, "square"]],
} satisfies Record<string, Sweep[]>;
export function skySound(cue: keyof typeof cues) {
  if (!isSoundOn()) return;
  const bus = getMasterOutput();
  if (!bus || bus.ac.state !== "running") return;
  const { ac, out } = bus;
  for (const [start, end, length, peak, type] of cues[cue]) {
    const tone = ac.createOscillator(),
      gain = ac.createGain(),
      now = ac.currentTime;
    tone.type = type;
    tone.frequency.setValueAtTime(start, now);
    tone.frequency.exponentialRampToValueAtTime(end, now + length);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
    tone.connect(gain);
    gain.connect(out);
    tone.onended = () => {
      tone.disconnect();
      gain.disconnect();
    };
    tone.start(now);
    tone.stop(now + length + 0.01);
  }
}
