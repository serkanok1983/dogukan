import { describe, expect, it } from "vitest";
import {
  FLOORS,
  distance,
  interactWithFixture,
  nextMark,
  routeTo,
  startFloor,
  stepWalk,
  type Cistern,
  type Position,
} from "./cistern";

function walk(w: Cistern, target: Position) {
  const route = routeTo(w, target);
  expect(route.length).toBeGreaterThan(0);
  for (const point of route.slice(1)) {
    for (let i = 0; i < 100 && distance(w.hero, point) > 0.015; i++) {
      const dx = point.x - w.hero.x,
        dz = point.z - w.hero.z;
      const heading = Math.atan2(dx, dz);
      const turn = Math.atan2(
        Math.sin(heading - w.yaw),
        Math.cos(heading - w.yaw),
      );
      stepWalk(w, Math.cos(turn), Math.sin(turn), 0, 1 / 100);
    }
    expect(distance(w.hero, point)).toBeLessThan(0.017);
  }
}
describe("Sarnıç", () => {
  it.each(FLOORS)(
    "geçitlerden yürüyerek ulaşılan bir çıkış içerir: $name",
    (floor) => {
      const w = startFloor(FLOORS.indexOf(floor));
      expect(new Set(floor.rows.map((row) => row.length)).size).toBe(1);
      expect(routeTo(w, floor.exit)).toEqual([]);
      expect(interactWithFixture(w)).toBeNull();
      for (const wheel of floor.wheels) {
        expect(nextMark(w)).toEqual(wheel);
        walk(w, wheel);
        expect(interactWithFixture(w)).toBe("wheel");
        expect(interactWithFixture(w)).toBeNull();
        for (let n = 0; n < 60; n++) stepWalk(w, 0, 0, 0, 1 / 60);
      }
      walk(w, floor.exit);
      expect(interactWithFixture(w)).toBe("exit");
      expect(w.done).toBe(true);
    },
  );
  it("sürekli hareket duvardan geçmez ve çapraz yürümek hız kazandırmaz", () => {
    const w = startFloor(),
      straight = startFloor();
    stepWalk(w, -1, 1, 0, 0.05);
    stepWalk(straight, -1, 0, 0, 0.05);
    expect(w.walked).toBeCloseTo(straight.walked);
    for (let i = 0; i < 80; i++) stepWalk(w, -1, 0, 0, 0.025);
    expect(w.hero.x).toBeGreaterThan(1.15);
    expect(w.hero.x).toBeLessThan(1.21);
  });
});
