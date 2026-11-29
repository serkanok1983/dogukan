import { describe, expect, it } from "vitest";
import { flappyGate } from "../FlappyBird";
import { hitsObstacle } from "../RunnerDash";
import { makeSkyPlatform, skyLanding } from "../PlatformJump";
import { buildProceduralLevel } from "../superBearLevelGen";
import { enqueueSnakeTurn } from "../SnakeGame";
import { rotateWithKick } from "../Tetris";
import { lineIntersectsCircle } from "../FruitSlice";
import { classicSteering } from "../classics/classicSteering";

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
  it("yılan tek adımda iki hızlı dönüşü sıraya alır, kendi üstüne dönmeyi engeller", () => {
    const right = { x: 1, y: 0 };
    const up = { x: 0, y: -1 };
    const left = { x: -1, y: 0 };
    const first = enqueueSnakeTurn(right, [], up, false);
    expect(first).toEqual([up]);
    // Sağa giderken Yukarı → Sol hızlı basışı kuyruğun sonuna göre yasal kabul edilir.
    const second = enqueueSnakeTurn(right, first, left, false);
    expect(second).toEqual([up, left]);
    // Doğrudan ters yöne dönüş reddedilir.
    expect(enqueueSnakeTurn(right, [], left, false)).toEqual([]);
  });
  it("Tetris duvar kenarındaki dikey çubuğu içeri kaydırarak döndürür", () => {
    const board = Array.from({ length: 20 }, () => Array(10).fill("") as string[]);
    const verticalI = {
      key: "I",
      color: "#00f0f0",
      matrix: [[1], [1], [1], [1]],
      x: 9,
      y: 4,
    };
    const kicked = rotateWithKick(board, verticalI);
    expect(kicked).not.toBeNull();
    expect(kicked!.matrix).toEqual([[1, 1, 1, 1]]);
    expect(kicked!.x + kicked!.matrix[0].length).toBeLessThanOrEqual(10);
  });
  it("meyve bıçağı hem tek nokta dokunuşunu hem de kaydırma çizgisini yakalar", () => {
    expect(lineIntersectsCircle(100, 100, 100, 100, 108, 106, 24)).toBe(true);
    expect(lineIntersectsCircle(100, 100, 100, 100, 150, 150, 24)).toBe(false);
    expect(lineIntersectsCircle(40, 100, 180, 100, 110, 112, 20)).toBe(true);
  });
  it("klasik direksiyon kare hızından bağımsız dt ile ölçeklenir ve bırakılınca durur", () => {
    const steer = classicSteering();
    try {
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "ArrowRight", key: "ArrowRight" }));
      const full = steer.move(0.5, 0.08, 1);
      window.dispatchEvent(new KeyboardEvent("keyup", { code: "ArrowRight", key: "ArrowRight" }));
      expect(steer.move(full, 0.08, 1)).toBe(full);
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyA", key: "a" }));
      expect(steer.move(0.5, 0.08, 0.5)).toBeLessThan(0.5);
    } finally {
      steer.dispose();
    }
  });
});
