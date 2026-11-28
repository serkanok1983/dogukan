import { describe, expect, it } from "vitest";
import { angleDelta, LENGTH, ROAD, roadAt } from "./circuit";
import { clamp, FINISH, newPrix, stepPrix } from "./race";
describe("Viraj GP sürüşü", () => {
  it("finiş çizgisinin iki yanında konum ve teğet birleşir", () => {
    const start = roadAt(0.01),
      end = roadAt(LENGTH - 0.01);
    expect(Math.hypot(start.x - end.x, start.z - end.z)).toBeLessThan(0.03);
    expect(Math.abs(angleDelta(start.yaw, end.yaw))).toBeLessThan(0.01);
  });
  it("ara gaz ve fren birbirinden ayrılır, küçük direksiyon hareketi kademesiz yanal konum verir", () => {
    const drive = (steer: number) => {
      const r = newPrix();
      r.lights = 0;
      r.rivals = [];
      r.speed = 20;
      r.offset = 0;
      for (let i = 0; i < 40; i++)
        stepPrix(r, { gas: true, brake: false, steer }, 1 / 60);
      return r;
    };
    const centre = drive(0),
      slight = drive(0.2),
      strong = drive(0.8);
    expect(slight.offset).toBeGreaterThan(centre.offset + 0.05);
    expect(strong.offset).toBeGreaterThan(slight.offset + 0.3);
    const start = centre.speed;
    for (let i = 0; i < 30; i++)
      stepPrix(centre, { gas: true, brake: true, steer: 0 }, 1 / 60);
    expect(centre.speed).toBeLessThan(start - 6);
    const dirt = drive(0),
      asphalt = drive(0);
    dirt.offset = ROAD + 1;
    for (let i = 0; i < 50; i++)
      for (const s of [dirt, asphalt])
        stepPrix(s, { gas: true, brake: false, steer: 0 }, 1 / 60);
    expect(dirt.speed).toBeLessThan(asphalt.speed - 3);
  });
  it("normal gaz, fren ve direksiyonla iki turu bitirir, sıralama ve kronometre finişte kilitlenir", () => {
    const r = newPrix();
    let laps = 0,
      finishes = 0;
    for (let i = 0; i < 120 * 150 && !r.done; i++) {
      const curve = roadAt(r.distance + 4).curve;
      const upcoming = Math.max(
        ...[0, 8, 18, 28].map((d) => Math.abs(roadAt(r.distance + d).curve)),
      );
      const target = Math.min(43, Math.sqrt(15 / Math.max(upcoming, 0.001)));
      const yaw = Math.min(1.45, r.speed * 0.114, 19 / Math.max(6, r.speed));
      const leader = r.rivals.find(
        (c) => c.distance > r.distance && c.distance < r.distance + 15,
      );
      const line = leader ? (leader.offset >= 0 ? -3.3 : 3.3) : 0;
      const steer = clamp(
        (curve * r.speed) / Math.max(0.1, yaw) -
          2 * r.angle +
          0.07 * (line - r.offset),
        -1,
        1,
      );
      const ev = stepPrix(
        r,
        { gas: r.speed < target, brake: r.speed > target + 1, steer },
        1 / 120,
      );
      if (ev.includes("lap")) laps++;
      if (ev.includes("finish")) finishes++;
    }
    expect(r.distance).toBe(FINISH);
    expect([laps, finishes]).toEqual([1, 1]);
    expect(r.lap).toBe(2);
    expect(r.bestLap).toBeGreaterThan(0);
    expect(r.bestLap).toBeLessThan(r.time);
    expect(r.place).toBeLessThanOrEqual(4);
    const parked = structuredClone(r);
    stepPrix(r, { gas: true, brake: false, steer: 0 }, 1 / 60);
    expect(r).toEqual(parked);
  });
  it("finişi geçen rakip tur çizgisini boşaltır ve sırasını korur", () => {
    const r = newPrix();
    r.lights = 0;
    r.time = 60;
    r.distance = FINISH - 35;
    r.rivals = [r.rivals[0]];
    Object.assign(r.rivals[0], {
      distance: FINISH,
      speed: 25,
      finishTime: r.time,
    });
    for (let i = 0; i < 120; i++)
      stepPrix(r, { steer: 0, gas: false, brake: false }, 1 / 60);
    expect(r.rivals[0].distance).toBeGreaterThan(FINISH + 20);
    expect(r.rivals[0].offset).toBeGreaterThan(4);
    expect(r.place).toBe(2);
  });
});
