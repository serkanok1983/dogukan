import { describe, expect, it } from "vitest";
import {
  getHitbox,
  fighterJump,
  chooseOpponent,
  readGuard,
  takePerfectGuard,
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

it("yeni savunma tek karşı hamle açar ve basılı tutunca yeniden kazanılmaz",()=>{
  const p=makeFighter("p1","dogukan",80,1,true);
  const opponent=makeFighter("cpu","serkan",120,-1,false);
  readGuard(p,true);
  expect(takePerfectGuard(p,opponent)).toBe(true);
  expect(takePerfectGuard(p,opponent)).toBe(false);
  readGuard(p,false);readGuard(p,true);
  for(let i=0;i<12;i++)readGuard(p,true);
  expect(takePerfectGuard(p,opponent)).toBe(false);
  readGuard(p,false);readGuard(p,true);
  opponent.attack="throw";
  expect(takePerfectGuard(p,opponent)).toBe(false);
});

it("Lalin ikinci dokunuşla havada bir kez daha yükselir; yere değince yenilenir", () => {
  const lalin = makeFighter("p1", "lalin", 80, 1, true);
  expect(fighterJump(lalin, true)).toBe(true);
  expect(fighterJump(lalin, true)).toBe(false);
  fighterJump(lalin, false);
  expect(fighterJump(lalin, true)).toBe(true);
  fighterJump(lalin, false);
  expect(fighterJump(lalin, true)).toBe(false);
  lalin.onGround = true;
  fighterJump(lalin, false);
  expect(fighterJump(lalin, true)).toBe(true);
  const first = makeFighter("p1", "dogukan", 80, 1, true);
  fighterJump(first, true);
  fighterJump(first, false);
  expect(fighterJump(first, true)).toBe(false);
  expect(chooseOpponent("dogukan", 2)).toBe("lalin");
});
