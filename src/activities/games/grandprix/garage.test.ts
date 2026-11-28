import { describe, expect, it } from "vitest";
import { CIRCUIT_IDS, CIRCUITS, ROAD } from "./circuit";
import { PRIX_CARS, readPrixGarage } from "./garage";
import { cornerAdvice, LAPS, newPrix, stepPrix } from "./race";

describe("Viraj GP garajından piste", () => {
  it("profil seçimini ve piste özel süreleri doğrular", () => {
    expect(
      readPrixGarage({
        car: "bora",
        track: "kemer",
        records: { kemer: 72.4, tuz: -1, fener: "90" },
      }),
    ).toEqual({ car: "bora", track: "kemer", records: { kemer: 72.4 } });
    expect(readPrixGarage({ car: "toString", track: "__proto__" })).toEqual({
      car: "mercan",
      track: "fener",
      records: {},
    });
  });
  it("araç seçimi hızlanmayı ve viraj tutuşunu değiştirir", () => {
    const straight = PRIX_CARS.map((car) => {
      const s = newPrix("tuz", car);
      s.lights = 0;
      s.rivals = [];
      for (let i = 0; i < 120; i++)
        stepPrix(s, { gas: true, brake: false, steer: 0 }, 1 / 60);
      return s.speed;
    });
    expect(straight[1]).toBeGreaterThan(straight[0] + 2);
    const drift = PRIX_CARS.map((car) => {
      const s = newPrix("fener", car);
      s.lights = 0;
      s.rivals = [];
      s.distance = 338;
      s.offset = 0;
      s.speed = 38;
      for (let i = 0; i < 28; i++)
        stepPrix(s, { gas: true, brake: false, steer: 0.6 }, 1 / 60);
      return s.offset;
    });
    expect(drift[2]).not.toBeCloseTo(drift[0], 2);
  });
  for (const track of CIRCUIT_IDS)
    it(
      track +
        " yarış haritası kapanır ve her araç normal sürüşle iki tur tamamlar",
      () => {
        const course = CIRCUITS[track],
          a = course.roadAt(0),
          b = course.roadAt(course.length - 0.001);
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.02);
        for (const car of PRIX_CARS) {
          const s = newPrix(track, car);
          let off = 0,
            frames = 0,
            steer = 0,
            brake = false;
          for (; frames < 60 * 150 && !s.done; frames++) {
            if (frames % 31 === 0) {
              const bend = cornerAdvice(s.distance, s.speed, track);
              steer =
                Math.abs(s.offset) > 3
                  ? -Math.sign(s.offset) * 0.72
                  : bend?.direction === "Sağ"
                    ? 0.55
                    : bend
                      ? -0.55
                      : 0;
              brake = Boolean(bend?.brake && s.speed > 26);
            } else if (frames % 31 === 12) {
              steer = 0;
              brake = false;
            }
            stepPrix(s, { steer, gas: !brake, brake }, 1 / 60);
            if (Math.abs(s.offset) > ROAD) off++;
          }
          expect(s.done, car).toBe(true);
          expect(s.distance).toBe(course.length * LAPS);
          expect(off / frames).toBeLessThan(0.14);
        }
      },
    );
});
