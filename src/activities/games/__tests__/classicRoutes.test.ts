import { describe, expect, it } from "vitest";
import { flappyGate } from "../FlappyBird";
import { hitsObstacle } from "../RunnerDash";
import { makeSkyPlatform, skyLanding } from "../PlatformJump";
import { buildProceduralLevel } from "../superBearLevelGen";

describe("Atari parkurlarındaki yeni geçitler", () => {
  it("halkanın içinden geçerken kalkan verir ve aynı borunun içinde tekrar çarptırmaz", () => {
    const pipe = {
      x: 55,
      gapY: 90,
      gap: 150,
      scored: false,
      ring: true,
      harmless: false,
    };
    expect(flappyGate(pipe, 81, 165, false)).toBe("ring");
    expect(flappyGate(pipe, 81, 205, false)).toBeNull();
    expect(flappyGate(pipe, 78, 89, true)).toBe("shield");
    expect(flappyGate({ ...pipe, harmless: true }, 78, 89, false)).toBeNull();
    expect(flappyGate({ ...pipe, harmless: false }, 78, 89, false)).toBe("crash");
  });
  it("tünelin ortasında ayakta takılır, eğilerek geçilir", () => {
    const tunnel = {
      kind: "tunnel" as const,
      x: 70,
      w: 66,
      h: 73,
      yOffset: -27,
    };
    expect(hitsObstacle(tunnel, 344, false)).toBe(true);
    expect(hitsObstacle(tunnel, 344, true)).toBe(false);
    expect(hitsObstacle({ ...tunnel, x: 180 }, 344, false)).toBe(false);
  });
  it("eşleşen bulut kapısının iki ucuna da inilir ve giriş konumu çıkışta korunur", () => {
    for (const index of [3, 11, 19]) {
      const pad = makeSkyPlatform(index, 90);
      expect(pad.kind).toBe("portal");
      const first = pad.x + 31,
        second = pad.exitX! + 31;
      expect(skyLanding(pad, first)).toBe(second);
      expect(skyLanding(pad, second)).toBe(first);
      expect(skyLanding(pad, 159)).toBeNull();
    }
  });
  it("yatay ekranda bir bulut kapısının iki çıkışı da sonraki sıçrayışın menzilinde kalır", () => {
    for (const width of [250, 1100, 1700]) {
      const origin = width / 2 - 36;
      const gate = makeSkyPlatform(3, 80, width, origin);
      expect(Math.abs(gate.exitX! - gate.x)).toBeLessThanOrEqual(140);
      const next = makeSkyPlatform(4, 10, width, (gate.x + gate.exitX!) / 2);
      expect(Math.max(Math.abs(next.x - gate.x), Math.abs(next.x - gate.exitX!))).toBeLessThanOrEqual(166);
    }
  });
  it("her ayı parkurunda ilk mantar sağlam zemine ve sıçrayış yolu bala denk gelir", () => {
    for (const level of [1, 14, 80, 100]) {
      const world = buildProceduralLevel(level);
      for (const pad of world.springs) {
        expect(
          world.plats.some(
            (p) => pad.x - 20 > p.x && pad.x + 20 < p.x + p.w && p.y === pad.y,
          ),
        ).toBe(true);
        expect(
          world.pickups.some((p) => p.x === pad.x + 36 && p.y === pad.y - 159),
        ).toBe(true);
      }
    }
  });
});
