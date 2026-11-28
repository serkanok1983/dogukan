import { afterEach, expect, it, vi } from "vitest";

const audioParam = () => ({
  value: 1,
  setValueAtTime: vi.fn(),
  setTargetAtTime: vi.fn(),
  linearRampToValueAtTime: vi.fn(),
  exponentialRampToValueAtTime: vi.fn(),
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it("eşzamanlı oyun seslerini tek kompresöre toplar, sesi ve kare dalga vuruşunu basamaksız değiştirir", async () => {
  const limiter = {
    connect: vi.fn(),
    threshold: audioParam(), knee: audioParam(), ratio: audioParam(),
    attack: audioParam(), release: audioParam(),
  };
  const oscillator = {
    connect: vi.fn(), disconnect: vi.fn(), frequency: audioParam(),
    start: vi.fn(), stop: vi.fn(), onended: null as (() => void) | null,
  };
  const createGain = vi.fn(() => ({
    connect: vi.fn(), disconnect: vi.fn(), gain: audioParam(),
  }));
  const destination = {};
  vi.stubGlobal("AudioContext", class {
    currentTime = 3;
    state = "running";
    destination = destination;
    createDynamicsCompressor = () => limiter;
    createGain = createGain;
    createOscillator = () => oscillator;
  });
  const { sounds, getMasterOutput } = await import("../sounds");
  expect(getMasterOutput()?.out).toBe(limiter);
  const volume = createGain.mock.results[0].value;
  expect(limiter.connect).toHaveBeenCalledWith(volume);
  expect(volume.connect).toHaveBeenCalledWith(destination);
  expect(volume.gain.value).toBeGreaterThan(0);
  expect(volume.gain.value).toBeLessThanOrEqual(0.5);
  expect(limiter.ratio.value).toBeGreaterThanOrEqual(12);
  expect(limiter.threshold.value).toBeLessThanOrEqual(-12);
  sounds.setMasterGain(0);
  expect(volume.gain.setTargetAtTime).toHaveBeenCalledWith(0, 3, expect.any(Number));
  sounds.shoot();
  const voice = createGain.mock.results[1].value;
  expect(voice.connect).toHaveBeenCalledWith(limiter);
  expect(voice.gain.setValueAtTime).toHaveBeenCalledWith(0, 3);
  expect(voice.gain.linearRampToValueAtTime).toHaveBeenCalledWith(0.08, 3.006);
  oscillator.onended?.();
  expect(voice.disconnect).toHaveBeenCalledOnce();
  expect(oscillator.disconnect).toHaveBeenCalledOnce();
});
