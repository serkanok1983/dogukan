import { expect, it } from "vitest";
import { songClock } from "./audio";

it("notaları ses saatine kilitler, ses aygıtı askıya alınırken süreyi korur", () => {
  const source = { currentTime: 90, state: "running" };
  let wall = 200;
  const clock = songClock(7, source, () => wall);
  wall += 0.6;
  source.currentTime += 0.5;
  expect(clock.read()).toBe(7.5);
  source.state = "suspended";
  wall++;
  expect(clock.read()).toBe(8.5);
  source.state = "running";
  source.currentTime += 8;
  wall += 0.25;
  expect(clock.read()).toBe(8.75);
});

it("ses aygıtı olmadan çalınır ve duraklama vuruş aralığını tüketmez", () => {
  let wall = 0;
  const clock = songClock(0, null, () => wall);
  wall = 2;
  clock.pause(true);
  wall = 28;
  expect(clock.read()).toBe(2);
  clock.pause(false);
  wall = 28.5;
  expect(clock.read()).toBe(2.5);
});
