import { describe, expect, it } from "vitest";
import {
  getHitbox,
  hurtbox,
  makeFighter,
  overlap,
  startAttack,
  type AttackId,
} from "./engine";

describe("arenada yakın temas", () => {
  for (const side of [1, -1] as const)
    for (const attack of ["lp", "hp", "lk", "hk"] as AttackId[]) {
      it(`${side} yönündeki ${attack} vuruşu öndeki rakibe ulaşır`, () => {
        const f = makeFighter("p1", "dogukan", 100, side, true);
        const other = makeFighter(
          "cpu",
          "serkan",
          100 + side * 42,
          side === 1 ? -1 : 1,
          false,
        );
        startAttack(f, attack);
        expect(getHitbox(f)).toBeNull();
        f.attackPhase = "active";
        const hit = getHitbox(f)!;
        expect(overlap(hit, hurtbox(other))).toBe(true);
        other.x = 100 - side * 42;
        expect(overlap(hit, hurtbox(other))).toBe(false);
      });
    }
});
