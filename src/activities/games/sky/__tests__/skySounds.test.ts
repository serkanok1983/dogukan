import { beforeEach, describe, expect, it, vi } from "vitest";
import { getMasterOutput, isSoundOn, sounds } from "@/lib/sounds";
import { playSkyMoves, skySound, wakeSkyAudio } from "../skySounds";
import { createWorld, stepWorld, type SkyEvent } from "../world";

vi.mock("@/lib/sounds", () => ({
  getMasterOutput: vi.fn(), isSoundOn: vi.fn(), sounds: { unlock: vi.fn() },
}));

function audioRig() {
  const sources: { buffer: AudioBuffer; start: ReturnType<typeof vi.fn>; connect: ReturnType<typeof vi.fn> }[] = [];
  const out = {} as AudioNode;
  const limiter = { connect: vi.fn(), curve: new Float32Array(0) };
  const ac = {
    state: "running", currentTime: 3,
    createWaveShaper: vi.fn(() => limiter),
    createBuffer: vi.fn((_channels: number, length: number) => {
      const data = new Float32Array(length);
      return { getChannelData: () => data };
    }),
    createBufferSource: () => {
      const source = { buffer: {} as AudioBuffer, start: vi.fn(), connect: vi.fn(), disconnect: vi.fn() };
      sources.push(source);
      return source;
    },
  };
  vi.mocked(getMasterOutput).mockReturnValue({ ac: ac as unknown as AudioContext, out });
  return { sources, ac, out, limiter };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(isSoundOn).mockReturnValue(true);
});

describe("Gök Adaları vuruş sesleri", () => {
  it("her B hamlesinde telefon hoparlörüne ulaşan ayrı bir örnek üretir", () => {
    const { sources, out, ac, limiter } = audioRig();
    for (const move of ["punch1", "punch2", "punch3", "punch1"] as const) playSkyMoves(["punch"], move);
    expect(ac.createBuffer).toHaveBeenCalledTimes(3);
    expect(sources[3].buffer).toBe(sources[0].buffer);
    expect(ac.createWaveShaper).toHaveBeenCalledOnce();
    expect(limiter.connect).toHaveBeenCalledWith(out);
    expect(limiter.curve[640]).toBeCloseTo(0.25);
    expect(Math.max(...limiter.curve)).toBeLessThan(0.61);
    for (const source of sources) {
      expect(source.connect).toHaveBeenCalledWith(limiter);
      expect(source.start).toHaveBeenCalledWith(ac.currentTime);
      const data = source.buffer.getChannelData(0);
      let low = 0, peak = 0;
      const cutoff = 1 - Math.exp(-2 * Math.PI * 450 / 22050);
      for (const value of data) {
        low += cutoff * (value - low);
        peak = Math.max(peak, Math.abs(value - low));
      }
      expect(peak).toBeGreaterThan(0.18);
    }
  });

  it("boş yumruk, yaratığa temas ve kırılan sandık seslerini ayırır", () => {
    const { sources, ac } = audioRig();
    const impactSounds = [];
    for (const kind of ["spring", "guardian", "crate"] as const) {
      const world = createWorld(1);
      const target = world.targets.find(t => t.kind === kind)!;
      Object.assign(world.player, { x: target.x, y: target.y, z: target.z - 0.25 });
      const events = stepWorld(world, { right: 0, forward: 0, yaw: 0, jump: false, build: false, punch: true }, 1 / 60);
      expect(events).toContain("hit");
      playSkyMoves(events, world.player.action);
      const contact = sources.at(-1)!;
      expect(contact.start).toHaveBeenCalledWith(ac.currentTime + 0.022);
      impactSounds.push(contact.buffer);
    }
    expect(new Set(impactSounds).size).toBe(3);
    expect(sources).toHaveLength(6);
    expect(ac.createBuffer).toHaveBeenCalledTimes(4);
  });

  it("düşüşte bir kez iniş sesi verir ve yerde dururken tekrarlamaz", () => {
    const world = createWorld();
    const events: SkyEvent[] = [];
    for (let i = 0; i < 120; i++) {
      events.push(...stepWorld(world, { right: 0, forward: 0, yaw: 0, jump: i === 0, build: false }, 1 / 60));
    }
    expect(events.filter(event => event === "land")).toHaveLength(1);
  });

  it("kesintiye uğramış bağlamı dokunuşta uyandırır ve genel sessizi korur", () => {
    const { ac, sources } = audioRig();
    ac.state = "suspended";
    wakeSkyAudio();
    expect(sounds.unlock).toHaveBeenCalledOnce();
    skySound("jab");
    ac.state = "running";
    vi.mocked(isSoundOn).mockReturnValue(false);
    wakeSkyAudio();
    playSkyMoves(["punch", "hit"], "punch2");
    expect(sounds.unlock).toHaveBeenCalledOnce();
    expect(sources).toHaveLength(0);
  });
});
