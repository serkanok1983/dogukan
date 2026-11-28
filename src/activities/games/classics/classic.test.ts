import { expect, it } from "vitest";
import { formation, cometX } from "./flight";
import { stepCrate, frostFruit, fruitTimeScale } from "./supplies";
import { racketReturn } from "./racket";
import { newRelay, flyThrough, relayTarget } from "../asteroids/relay";
it("üç filo farklı ama görünür 21 uzaylıyla başlar", () => {
  const patterns = [0, 1, 2].map(formation);
  expect(patterns[0][0]).toMatchObject({ x: 0.08, y: 0.08 });
  expect(new Set(patterns.map((p) => JSON.stringify(p))).size).toBe(3);
  for (const pattern of patterns) {
    expect(pattern).toHaveLength(21);
    expect(pattern.every((a) => a.x > 0.06 && a.x < 0.94 && a.y < 0.43)).toBe(
      true,
    );
  }
});
it("kuyrukluyıldız savunma koridorunda yön değiştirir", () => {
  const positions = Array.from({ length: 101 }, (_, i) => cometX(0.4, i / 100));
  expect(Math.max(...positions) - Math.min(...positions)).toBeGreaterThan(0.4);
  expect(positions.every((x) => x >= 0.07 && x <= 0.93)).toBe(true);
});
it("tamir sandığına aynı hizada girilir, buz meyvesinin yavaşlatması biter", () => {
  const crate = { x: 87, y: 0 };
  expect(stepCrate(crate, 160, 75)).toBe(false);
  let caught = false;
  for (let i = 0; i < 50; i++) if (stepCrate(crate, 90, 78)) caught = true;
  expect(caught).toBe(true);
  expect(frostFruit(6)).toBe(true);
  expect(frostFruit(7)).toBe(false);
  expect(fruitTimeScale(10, 100)).toBeLessThan(1);
  expect(fruitTimeScale(100, 100)).toBe(1);
});
it("rakette vuruş noktası ve son hareket dönüş açısını değiştirir, hız korunur", () => {
  const upper = racketReturn(20, 15, 80, -8, 6),
    lower = racketReturn(90, 15, 80, 8, 6);
  expect(upper.dy).toBeLessThan(0);
  expect(lower.dy).toBeGreaterThan(0);
  expect(upper.dx).toBeGreaterThan(2);
  expect(Math.hypot(lower.dx, lower.dy)).toBeCloseTo(6);
  expect(racketReturn(55, 15, 80, 0, 6).dy).toBe(0);
});
it("asteroit kuşağındaki üç röle bir kez puan verir ve kalkanı açar", () => {
  const s = newRelay(),
    w = 700,
    h = 400;
  for (let i = 0; i < 3; i++) {
    const t = relayTarget(1, s.passed, w, h)!;
    expect(flyThrough(s, 1, t.x, t.y, w, h)).toBe(i === 2 ? 120 : 25);
    expect(flyThrough(s, 1, t.x, t.y, w, h)).toBe(0);
  }
  expect(s.shield).toBe(true);
  expect(relayTarget(1, s.passed, w, h)).toBeNull();
});
