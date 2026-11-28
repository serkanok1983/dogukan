import { expect, it } from "vitest";
import { crossOrbit, newRescue, ORBIT, saveDrain } from "./rescue";
import { launchShot, rideShooter } from "./table";
it("orta güçte gerçek bir fırlatma topu ilk yörüngeye sokar", () => {
  const mission = newRescue(),
    ball = { x: 858, y: 506, vx: 0, vy: 0, r: 9 },
    shot = launchShot(0.55);
  for (let i = 0; i < 80; i++) if (rideShooter(ball, shot, 1 / 60)) break;
  for (let i = 0; i < 50 && !mission.index; i++) {
    const from = { ...ball };
    ball.vy += 980 / 60;
    ball.x += ball.vx / 60;
    ball.y += ball.vy / 60;
    crossOrbit(mission, from, ball, ball.r);
  }
  expect(mission.index).toBe(1);
});
it("yalnız yanan yörüngeyi sayar, hızlı geçiş de fişek ve tek kurtarma kazandırır", () => {
  const mission = newRescue();
  expect(crossOrbit(mission, ORBIT[2], ORBIT[2], 9)).toBe(0);
  for (const [i, g] of ORBIT.entries()) {
    const from = { x: g.x - 90, y: g.y },
      to = { x: g.x + 90, y: g.y };
    expect(crossOrbit(mission, from, to, 9)).toBe(i === 2 ? 500 : 100);
    expect(crossOrbit(mission, from, to, 9)).toBe(0);
  }
  expect(mission.rescued).toBe(1);
  expect(saveDrain(mission)).toBe(true);
  expect(saveDrain(mission)).toBe(false);
});
