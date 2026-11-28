import { afterEach, describe, expect, it, vi } from "vitest";
import { playActionCue } from "../actionAudio";
import { getMasterOutput, isSoundOn } from "@/lib/sounds";

vi.mock("@/lib/sounds", () => ({
  getMasterOutput: vi.fn(),
  isSoundOn: vi.fn(),
}));
afterEach(() => {
  vi.resetAllMocks();
});

function audioRig() {
  const sources: {
    buffer: AudioBuffer | null;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    connect: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
    playbackRate: { value: number };
    onended?: () => void;
  }[] = [];
  const out = {} as AudioNode;
  const ac = {
    state: "running",
    currentTime: 3,
    createGain: vi.fn(() => ({
      connect: vi.fn(), disconnect: vi.fn(),
      gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
    })),
    createBuffer: vi.fn((_channels: number, length: number) => {
      const samples = new Float32Array(length);
      return { getChannelData: () => samples };
    }),
    createBufferSource: () => {
      const source = {
        buffer: null,
        start: vi.fn(),
        stop: vi.fn(),
        connect: vi.fn(),
        disconnect: vi.fn(),
        playbackRate: { value: 1 },
      };
      sources.push(source);
      return source;
    },
  };
  vi.mocked(isSoundOn).mockReturnValue(true);
  vi.mocked(getMasterOutput).mockReturnValue({
    ac: ac as unknown as AudioContext,
    out,
  });
  return { ac, out, sources };
}

describe("Aksiyon efektleri", () => {
  it("aynı efekt bir kez sentezlenir, farklı efektlerin dalgaları birbirinden ayrılır", () => {
    const { ac, out, sources } = audioRig();
    playActionCue("skid");
    playActionCue("skid", 0.8);
    playActionCue("prism");
    expect(ac.createBuffer).toHaveBeenCalledTimes(2);
    expect(sources[0].buffer).toBe(sources[1].buffer);
    expect(sources[2].buffer).not.toBe(sources[0].buffer);
    for (const [index, s] of sources.entries()) {
      const wave = s.buffer!.getChannelData(0);
      expect(wave.some((v) => Math.abs(v) > 0.04)).toBe(true);
      expect(wave.every((v) => Math.abs(v) < 0.7)).toBe(true);
      expect(s.start).toHaveBeenCalledOnce();
      const gain = ac.createGain.mock.results[index].value;
      expect(s.connect).toHaveBeenCalledWith(gain);
      expect(gain.connect).toHaveBeenCalledWith(out);
      s.onended?.();
      expect(s.disconnect).toHaveBeenCalledOnce();
      expect(gain.disconnect).toHaveBeenCalledOnce();
    }
    expect(sources[1].playbackRate.value).toBe(0.8);
  });
  it("ses kapalıyken ve ses bağlamı uyurken kaynağı çalıştırmaz", () => {
    const { ac, sources } = audioRig();
    vi.mocked(isSoundOn).mockReturnValue(false);
    playActionCue("nitro");
    expect(getMasterOutput).not.toHaveBeenCalled();
    vi.mocked(isSoundOn).mockReturnValue(true);
    ac.state = "suspended";
    playActionCue("nitro");
    expect(sources).toHaveLength(0);
  });
  it("üst üste çok sayıda temasta en eski sesi sıfıra indirip sonra bırakır", () => {
    const { ac, sources } = audioRig();
    for (let i = 0; i < 14; i++) playActionCue("rail");
    expect(ac.createGain.mock.results[0].value.gain.linearRampToValueAtTime).toHaveBeenCalledWith(0, 3.008);
    expect(sources[0].stop).toHaveBeenCalledWith(3.009);
    expect(sources[1].stop).toHaveBeenCalledOnce();
    expect(sources[2].stop).not.toHaveBeenCalled();
  });
});
