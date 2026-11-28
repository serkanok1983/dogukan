import { describe, expect, it } from "vitest";
import { angleDelta, LENGTH, ROAD, roadAt } from "./circuit";
import { cornerAdvice, FINISH, newPrix, stepPrix, type PrixCar } from "./race";
describe("Viraj GP sürüşü", () => {
  it("elektrikli araç gaz kesince daha hızlı yavaşlar, pikap çakılda daha çok hız korur", () => {
    const coast = (car: PrixCar, offset: number) => {
      const s = newPrix("tersane", car);
      Object.assign(s, {
        lights: 0,
        distance: 30,
        offset,
        speed: 25,
        rivals: [],
      });
      for (let i = 0; i < 30; i++)
        stepPrix(s, { gas: false, brake: false, steer: 0 }, 1 / 60);
      return s.speed;
    };
    expect(coast("akim", 0)).toBeLessThan(coast("mercan", 0) - 2);
    expect(coast("tufan", ROAD + 2)).toBeGreaterThan(
      coast("mercan", ROAD + 2) + 3,
    );
  });
  it("rakibin arkasındaki hava koridoruna girmek hızlanmayı artırır, yana çıkmak etkiyi keser", () => {
    const line = (offset: number) => {
      const s = newPrix("yayla", "akim");
      Object.assign(s, { lights: 0, distance: 25, offset: 0, speed: 29 });
      s.rivals = [s.rivals[0]];
      Object.assign(s.rivals[0], { distance: 37, speed: 29, offset });
      stepPrix(s, { gas: true, brake: false, steer: 0 }, 1 / 60);
      return s;
    };
    const slip = line(0),
      beside = line(5);
    expect(slip.drafting).toBe(true);
    expect(beside.drafting).toBe(false);
    expect(slip.speed).toBeGreaterThan(beside.speed);
    stepPrix(slip, { gas: false, brake: true, steer: 0 }, 1 / 60);
    expect(slip.drafting).toBe(false);
  });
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
    let steer = 0,
      brake = false,
      gravelFrames = 0,
      frames = 0;
    // A new driver briefly presses the wheel at most twice a second and releases it.
    for (; frames < 60 * 130 && !r.done; frames++) {
      if (frames % 31 === 0) {
        const turn = cornerAdvice(r.distance, r.speed);
        steer =
          Math.abs(r.offset) > 3
            ? -Math.sign(r.offset) * 0.72
            : turn
              ? turn.direction === "Sağ"
                ? 0.55
                : -0.55
              : 0;
        brake = Boolean(turn?.brake && r.speed > 26);
      }
      if (frames % 31 === 12) {
        steer = 0;
        brake = false;
      }
      const events = stepPrix(r, { gas: !brake, brake, steer }, 1 / 60);
      if (Math.abs(r.offset) > ROAD) gravelFrames++;
      if (events.includes("lap")) laps++;
      if (events.includes("finish")) finishes++;
    }
    expect(gravelFrames / frames).toBeLessThan(0.12);
    expect(r.distance).toBe(FINISH);
    expect([laps, finishes]).toEqual([1, 1]);
    expect(r.lap).toBe(2);
    expect(r.bestLap).toBeGreaterThan(0);
    expect(r.bestLap).toBeLessThan(r.time);
    expect(r.place).toBeLessThanOrEqual(4);
    const handsOff = newPrix();
    for (let i = 0; i < 60 * 130 && !handsOff.done; i++)
      stepPrix(handsOff, { gas: true, brake: false, steer: 0 }, 1 / 60);
    expect(handsOff.done).toBe(true);
    expect(handsOff.place).toBe(5);
    expect(handsOff.time - r.time).toBeGreaterThan(3);
    const parked = structuredClone(r);
    stepPrix(r, { gas: true, brake: false, steer: 0 }, 1 / 60);
    expect(r).toEqual(parked);
  });
  it("kenara bilinçli sürülebilir, direksiyon bırakıldığında çakıldan yolun içine döner", () => {
    const r = newPrix();
    r.lights = 0;
    r.rivals = [];
    r.speed = 18;
    for (let i = 0; i < 80; i++)
      stepPrix(r, { steer: 1, gas: true, brake: false }, 1 / 60);
    expect(r.offset).toBeGreaterThan(ROAD);
    for (let i = 0; i < 150; i++)
      stepPrix(r, { steer: 0, gas: true, brake: false }, 1 / 60);
    expect(r.offset).toBeLessThan(ROAD - 0.4);
    expect(r.speed).toBeGreaterThan(15);
  });
  it("dönüşten önce fren mesafesini ve yaklaşan yönü gösterir", () => {
    expect(cornerAdvice(310, 37)).toEqual({ direction: "Sağ", brake: true });
    expect(cornerAdvice(387, 32)?.direction).toBe("Sol");
    expect(cornerAdvice(310, 5)).toBeNull();
    expect(cornerAdvice(35, 38)).toBeNull();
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
