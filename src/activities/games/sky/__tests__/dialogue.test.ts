import { expect, it } from "vitest";
import { compareArrows } from "../dialogue";
import { STAGES } from "../world";

it("iki çanda da dört nokta olduğunda Yel geri ok ile ileri okun farkını söyler", () => {
  const [, forward, back] = STAGES[17].story!.marks;
  expect(compareArrows(back, forward)).toBe("İkisinde de dört nokta var. Bu geri ok. Şimdi ileri oku bul.");
  expect(compareArrows(forward, forward)).toBeUndefined();
});
