import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CABINETS } from "../arcade";
import { ARCADE_SCORES, noteHz } from "../arcadeScores";
import { startArcadeMusic } from "../arcadeMusic";

const audio = vi.hoisted(() => ({
  unlocked: undefined as ((ac: AudioContext) => void) | undefined,
  changed: undefined as (() => void) | undefined,
  master: vi.fn(),
  sound: true,
  music: true,
}));

vi.mock("../sounds", () => ({
  getMasterOutput: audio.master,
  isSoundOn: () => audio.sound,
  onAudioUnlocked: (cb: (ac: AudioContext) => void) => {
    audio.unlocked = cb;
    return () => {
      audio.unlocked = undefined;
    };
  },
}));
vi.mock("../settings", () => ({
  getSettings: () => ({ arcadeMusicOn: audio.music }),
  subscribeSettings: (cb: () => void) => {
    audio.changed = cb;
    return () => {
      audio.changed = undefined;
    };
  },
}));

const param = () => ({
  setValueAtTime: vi.fn(),
  linearRampToValueAtTime: vi.fn(),
  exponentialRampToValueAtTime: vi.fn(),
});
function graph() {
  const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
  const source = () => ({
    ...node(),
    onended: null as (() => void) | null,
    start: vi.fn(),
    stop: vi.fn(),
    frequency: param(),
  });
  const ac = Object.assign(new EventTarget(), {
    currentTime: 0,
    sampleRate: 44100,
    state: "running",
    resume: vi.fn(),
    createGain: vi.fn(() => ({ ...node(), gain: param() })),
    createOscillator: vi.fn(source),
    createBufferSource: vi.fn(source),
    createBiquadFilter: vi.fn(() => ({
      ...node(),
      frequency: { value: 0 },
      Q: { value: 0 },
    })),
    createBuffer: vi.fn(() => ({
      getChannelData: () => new Float32Array(6000),
    })),
  });
  audio.master.mockReturnValue({ ac, out: node() });
  return ac;
}

describe("Atari besteleri", () => {
  it("ortak müzikçaları kullanan kabinlerin özgün ezgisi, senkopu ve sekiz ölçüsü var", () => {
    const slugs = CABINETS.filter((c) => !c.interactiveMusic).map((c) => c.slug).sort();
    expect(Object.keys(ARCADE_SCORES).sort()).toEqual(slugs);
    const melodies = new Set<string>();
    const arrangements = new Set<string>();
    for (const score of Object.values(ARCADE_SCORES)) {
      expect(score.bars).toHaveLength(8);
      expect(new Set(score.bars.map(([, p]) => p)).size).toBe(4);
      for (const phrase of score.phrases) {
        expect(new Set(phrase.map(([at]) => at)).size).toBe(phrase.length);
        for (const [at, degree, duration] of phrase) {
          expect(at).toBeGreaterThanOrEqual(0);
          expect(at + duration).toBeLessThanOrEqual(score.meter);
          expect(noteHz(score, degree)).toBeGreaterThan(90);
        }
      }
      melodies.add(JSON.stringify(score.phrases));
      arrangements.add(score.groove);
    }
    expect(melodies.size).toBe(slugs.length);
    expect(arrangements.size).toBe(slugs.length);
  });

  it("alt ve üst oktava dizi dereceleriyle geçer", () => {
    const score = ARCADE_SCORES["gok-adalari"];
    expect(noteHz(score, -1) * 2).toBeCloseTo(noteHz(score, 6));
    expect(noteHz(score, 0, 1)).toBeCloseTo(noteHz(score, 7));
  });
});

describe("Atari müzik çaları", () => {
  let stop = () => {};
  beforeEach(() => {
    audio.master.mockReset();
    audio.music = true;
    audio.sound = true;
    vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    vi.useFakeTimers();
  });
  afterEach(() => {
    stop();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  it("bilinmeyen bir oyunda bağlam açmaz", () => {
    stop = startArcadeMusic("bilinmeyen");
    expect(audio.unlocked).toBeUndefined();
    expect(audio.master).not.toHaveBeenCalled();
  });
  it("kullanıcı sesi açmadan ve bağlam çalışmadan çalmaz", () => {
    const ac = graph();
    stop = startArcadeMusic("prizma-kalesi");
    expect(audio.master).not.toHaveBeenCalled();
    ac.state = "suspended";
    audio.unlocked!(ac as unknown as AudioContext);
    expect(ac.createOscillator).not.toHaveBeenCalled();
    expect(ac.resume).not.toHaveBeenCalled();
    ac.state = "running";
    ac.dispatchEvent(new Event("statechange"));
    expect(ac.createOscillator).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(1);
  });
  it("ses veya müzik kapatılınca o anda sessizleşir, görünmezken yeni nota kurmaz", () => {
    const ac = graph();
    stop = startArcadeMusic("serit-yarisi");
    audio.unlocked!(ac as unknown as AudioContext);
    const first = ac.createOscillator.mock.results[0].value;
    audio.music = false;
    audio.changed!();
    expect(ac.createGain.mock.results[0].value.gain.linearRampToValueAtTime).toHaveBeenCalledWith(0, 0.012);
    expect(first.stop).toHaveBeenCalledWith(0.014);
    expect(first.disconnect).not.toHaveBeenCalled();
    first.onended?.();
    expect(first.disconnect).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
    audio.music = true;
    audio.sound = false;
    audio.changed!();
    expect(vi.getTimerCount()).toBe(0);
    audio.sound = true;
    audio.changed!();
    expect(vi.getTimerCount()).toBe(1);
    vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    const count = ac.createOscillator.mock.calls.length;
    ac.currentTime += 9;
    vi.advanceTimersByTime(9000);
    expect(ac.createOscillator).toHaveBeenCalledTimes(count);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("oyun değişiminde kaynakları söker ve eski temizleyici yeni müziği kesmez", () => {
    const ac = graph();
    const previous = startArcadeMusic("fosil-sokagi");
    audio.unlocked!(ac as unknown as AudioContext);
    const first = ac.createOscillator.mock.results[0].value;
    stop = startArcadeMusic("kup-vadisi");
    expect(first.stop).toHaveBeenCalledTimes(2);
    expect(first.disconnect).not.toHaveBeenCalled();
    first.onended?.();
    expect(first.disconnect).toHaveBeenCalledOnce();
    audio.unlocked!(ac as unknown as AudioContext);
    previous();
    expect(vi.getTimerCount()).toBe(1);
    stop();
    stop();
    expect(audio.unlocked).toBeUndefined();
    expect(audio.changed).toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
    for (const { value } of ac.createOscillator.mock.results) {
      value.onended?.();
      expect(value.disconnect).toHaveBeenCalledOnce();
    }
  });
  it("ses aygıtı atım sırasında kesilirse zamanlayıcıyı durdurur", () => {
    const ac = graph();
    stop = startArcadeMusic("neon-bolge");
    audio.unlocked!(ac as unknown as AudioContext);
    ac.createOscillator.mockImplementationOnce(() => {
      throw new Error("ses aygıtı yok");
    });
    ac.currentTime = 1;
    expect(() => vi.advanceTimersByTime(75)).not.toThrow();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("ana iş parçacığı takılırsa geçmiş atımları tek anda çalmaz", () => {
    const ac = graph();
    stop = startArcadeMusic("gok-adalari");
    audio.unlocked!(ac as unknown as AudioContext);
    const before = ac.createOscillator.mock.calls.length;
    ac.currentTime = 8;
    vi.advanceTimersByTime(75);
    expect(ac.createOscillator.mock.calls.length - before).toBeLessThan(10);
    for (const { value } of ac.createOscillator.mock.results.slice(before)) {
      expect(value.start.mock.calls[0][0]).toBeGreaterThanOrEqual(8);
    }
  });
});
