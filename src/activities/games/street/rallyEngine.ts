import { getMasterOutput } from "@/lib/sounds";

/** A low motor bed. The two harmonics climb through a gear and dip at the shift. */
export function startRallyEngine() {
  const output = getMasterOutput();
  if (!output) return;
  const { ac, out } = output;
  const motor = ac.createOscillator();
  const exhaust = ac.createOscillator();
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  motor.type = "sawtooth";
  exhaust.type = "triangle";
  filter.type = "lowpass";
  filter.Q.value = 0.55;
  gain.gain.value = 0;
  motor.connect(filter);
  exhaust.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  motor.start();
  exhaust.start();
  let nextUpdate = 0;
  return {
    rev(speed: number, boost: number, stun: number) {
      const time = ac.currentTime;
      if (time < nextUpdate) return;
      nextUpdate = time + 0.065;
      const gear = speed < 36 ? 1 : speed < 48 ? 2 : speed < 62 ? 3 : 4;
      const hz = 62 + speed * 3.6 - gear * 26;
      motor.frequency.setTargetAtTime(hz, time, 0.065);
      exhaust.frequency.setTargetAtTime(hz * 1.995, time, 0.08);
      filter.frequency.setTargetAtTime(boost > 0 ? 970 : 520, time, 0.12);
      gain.gain.setTargetAtTime(stun > 0 ? 0.023 : boost > 0 ? 0.057 : 0.038, time, 0.035);
    },
    stop() {
      const time = ac.currentTime;
      gain.gain.cancelScheduledValues(time);
      gain.gain.setTargetAtTime(0, time, 0.008);
      exhaust.onended = () => {
        motor.disconnect();
        exhaust.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
      motor.stop(time + 0.04);
      exhaust.stop(time + 0.04);
    },
  };
}
