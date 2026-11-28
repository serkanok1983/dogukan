import { expect, it } from "vitest";
import { GUIDES, reflectGuide } from "./table";

it("iki dış ray da düşen topu orta paletlere yöneltir", () => {
  for (const rail of GUIDES) {
    const ball = {
      x: (rail.ax + rail.bx) / 2,
      y: (rail.ay + rail.by) / 2 - 5,
      vx: 0,
      vy: 300,
      r: 9,
    };
    expect(reflectGuide(ball, rail)).toBe(true);
    expect(Math.sign(ball.vx)).toBe(Math.sign(rail.bx - rail.ax));
    expect(reflectGuide(ball, rail)).toBe(false);
  }
});

it("ortadaki serbest topun yönü değişmez", () => {
  const ball = { x: 450, y: 370, vx: -30, vy: 180, r: 9 };
  for (const rail of GUIDES) expect(reflectGuide(ball, rail)).toBe(false);
  expect(ball).toMatchObject({ x: 450, y: 370, vx: -30, vy: 180 });
});
