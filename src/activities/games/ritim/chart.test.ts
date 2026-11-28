import { describe, expect, it } from "vitest";
import {
  advance,
  castOff,
  comboGain,
  hitWindow,
  PASSAGES,
  strike,
} from "./chart";

describe("Ritim Rıhtımı", () => {
  it("ilk ışığa hazırlık zamanı verir ve her iskelede tempo ile yoğunluk artar", () => {
    for (const [index, stage] of PASSAGES.entries()) {
      expect(stage.notes[0].at - stage.start).toBeCloseTo(4 * stage.beat);
      expect(stage.end - stage.notes.at(-1)!.at).toBeGreaterThan(
        hitWindow(index),
      );
      expect(new Set(stage.notes.map((n) => n.lane)).size).toBe(3);
      if (index) {
        expect(stage.start).toBe(PASSAGES[index - 1].end);
        expect(stage.bpm).toBeGreaterThan(PASSAGES[index - 1].bpm);
        expect(stage.notes.length).toBeGreaterThan(
          PASSAGES[index - 1].notes.length,
        );
      }
    }
  });
  it("yakın vuruşu kabul eder, aynı ışığa ikinci kez puan vermez", () => {
    const v = castOff(),
      n = PASSAGES[0].notes[0];
    expect(strike(v, 2, n.at)).toBe("other");
    expect(strike(v, n.lane, n.at - 0.17)).toBe("hit");
    const score = v.score;
    expect(strike(v, n.lane, n.at)).toBe("early");
    expect(v.score).toBe(score);
    expect(v.hits).toBe(1);
  });
  it("kaçan notayı yalnız bir kez işler ve ritim tutmayınca turu kapatır", () => {
    const v = castOff(),
      n = PASSAGES[0].notes[0];
    advance(v, n.at + 0.25);
    expect(v.last?.grade).toBe("miss");
    expect(advance(v, n.at + 0.32)).toBe(false);
    advance(v, PASSAGES[0].end);
    expect(v.end).toBe("retry");
    expect(strike(v, 0, n.at)).toBeNull();
  });
  it("her iskeleyi doğru ritimle açar, seriyi ve puanı sonraki iskeleye taşır", () => {
    const v = castOff();
    let total = 0,
      combo = 0;
    for (const stage of PASSAGES) {
      for (const n of stage.notes) {
        advance(v, n.at);
        expect(strike(v, n.lane, n.at)).toBe("perfect");
        total += 100 * comboGain(++combo);
      }
      advance(v, stage.end);
    }
    expect(v.end).toBe("complete");
    expect(v.score).toBe(total);
    expect(v.best).toBe(combo);
  });
});

it("son iskelede yeniden deneyince şarkı doğru anda ve sıfır puanla başlar", () => {
  const index = PASSAGES.length - 1;
  const v = castOff(index);
  expect(v.elapsed).toBe(PASSAGES[index].start);
  expect(v.score).toBe(0);
  const first = PASSAGES[index].notes[0];
  expect(strike(v, first.lane, first.at)).toBe("perfect");
});
