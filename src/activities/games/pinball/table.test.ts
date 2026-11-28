import { expect, it } from "vitest";
import {
  GUIDES,
  launchShot,
  rideShooter,
  reflectGuide,
  newConstellation,
  strikeSatellite,
} from "./table";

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

it("üç ayrı işaretli uydu bonus verir, aynı uydudan ikinci kez kazanılmaz", () => {
  const mission = newConstellation();
  expect(strikeSatellite(mission, 1)).toBe(0);
  expect(strikeSatellite(mission, 2)).toBe(50);
  expect(strikeSatellite(mission, 2)).toBe(0);
  expect(strikeSatellite(mission, 4)).toBe(50);
  expect(strikeSatellite(mission, 0)).toBe(360);
  expect(mission.round).toBe(1);
  expect(mission.lit).toBe(0);
  expect(mission.lamps).not.toBe(newConstellation().lamps);
});

it("kısa ve dolu atışları alt rayların dışında tutar, üst sahadan farklı hızlarla verir", () => {
  const speeds = [0, 1].map((power) => {
    const ball = { x: 858, y: 506, vx: 0, vy: 0, r: 9 };
    const shot = launchShot(power);
    let released = false;
    for (let tick = 0; tick < 60 && !released; tick++) {
      released = rideShooter(ball, shot, 1 / 60);
      if (ball.y > 94) expect(ball.x).toBe(858);
      for (const rail of GUIDES) expect(reflectGuide(ball, rail)).toBe(false);
    }
    expect(released).toBe(true);
    expect(ball.x).toBeLessThan(827);
    expect(ball.y).toBeLessThan(55);
    expect(ball.vx).toBeLessThan(-250);
    return ball.vx;
  });
  expect(speeds[1]).toBeLessThan(speeds[0] - 250);
});
