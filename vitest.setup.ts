import { afterEach, vi } from "vitest";

// jsdom'da olmayan tarayıcı API'leri: sessiz taklitler.
class FakeAudioContext {
  state = "running";
  currentTime = 0;
  destination = {};
  resume() {
    return Promise.resolve();
  }
  createOscillator() {
    return {
      connect() {},
      disconnect() {},
      start() {},
      stop() {},
      type: "sine",
      frequency: { value: 0 },
    };
  }
  createGain() {
    return {
      connect() {},
      disconnect() {},
      gain: {
        value: 1, setValueAtTime() {}, setTargetAtTime() {},
        linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
      },
    };
  }
  createDynamicsCompressor() {
    return {
      connect() {}, threshold: { value: 0 }, knee: { value: 0 },
      ratio: { value: 0 }, attack: { value: 0 }, release: { value: 0 },
    };
  }
}
vi.stubGlobal("AudioContext", FakeAudioContext);

if (!("matchMedia" in window)) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
}

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
