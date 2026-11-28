import { describe, expect, it } from "vitest";
import {
  CAR_IDS,
  CARS,
  ROUTES,
  TRACKS,
  lapTime,
  readGarage,
  type RouteId,
} from "./garage";
import {
  boostRace,
  newRace,
  nextGate,
  steer,
  stepRace,
  type Race,
  type RaceEvent,
} from "./rally";

function drive(s: Race, target: number) {
  if (target !== s.lane) steer(s, Math.sign(target - s.lane));
}

describe("Yarış garajı", () => {
  it("eski veya bozuk garaj kaydını onarır, geçerli parkur derecelerini korur", () => {
    expect(readGarage(null)).toEqual({
      car: "mercan",
      route: "klasik",
      records: {},
    });
    expect(
      readGarage({
        car: "__proto__",
        route: 9,
        records: {
          buz: 45.36,
          cam: -1,
          kanyon: "55",
          liman: Infinity,
          other: 1,
        },
      }),
    ).toEqual({ car: "mercan", route: "klasik", records: { buz: 45.36 } });
    expect(readGarage({ car: "poyraz", route: "cam" }).car).toBe("poyraz");
    expect(lapTime(59.999)).toBe("1:00,00");
  });

  it("çeviklik, zırh ve elektrikli nitro seçimle gerçekten değişir", () => {
    const speed = newRace("poyraz", "buz"),
      agile = newRace("simsek", "buz"),
      heavy = newRace("kaya", "buz");
    for (const car of [speed, agile, heavy]) {
      car.nextAt = car.finish;
      steer(car, 1);
      boostRace(car);
      for (let i = 0; i < 15; i++) stepRace(car, 1 / 60);
    }
    expect(heavy.body).toBe(4);
    expect(heavy.lateral).toBeGreaterThan(speed.lateral);
    expect(agile.lateral).toBeGreaterThan(speed.lateral);
    expect(speed.boost).toBeGreaterThan(agile.boost);
    for (let i = 0; i < 65; i++) {
      stepRace(speed, 1 / 60);
      stepRace(agile, 1 / 60);
    }
    expect(speed.speed).toBeGreaterThan(agile.speed);
  });

  for (const [route, signal] of [
    ["cam", "slalom"],
    ["buz", "strip"],
    ["kanyon", "clock"],
  ] as const) {
    it(`${TRACKS[route].name} işaretine doğru şeritten bir kez girilir`, () => {
      const s = newRace("mercan", route),
        miss = newRace("mercan", route);
      for (const run of [s, miss]) {
        run.distance = run.gateAt - 0.05;
        run.nextAt = 1000;
      }
      miss.lane = 1;
      miss.lateral = 1;
      const initialLimit = s.limit;
      expect(stepRace(s, 1 / 60)).toContain(signal);
      expect(stepRace(miss, 1 / 60)).not.toContain(signal);
      expect(s.gates).toBe(1);
      expect(s.bonus).toBe(80);
      expect(stepRace(s, 1 / 60)).not.toContain(signal);
      if (route === "kanyon") expect(s.limit).toBe(initialLimit + 3);
      if (route === "buz") expect(s.boost).toBeGreaterThan(1);
      if (route === "cam") {
        const g = nextGate(s)!;
        s.distance = g.at - 0.05;
        s.lane = g.lane;
        s.lateral = g.lane;
        stepRace(s, 1 / 60);
        expect(s.cells).toBe(2);
      }
    });
  }

  for (const route of ROUTES) {
    it(`${route} dört araçla normal direksiyon ve nitro girişleriyle biter`, () => {
      for (const car of CAR_IDS) {
        const s = newRace(car, route as RouteId),
          events: RaceEvent[] = [];
        for (let frame = 0; !s.done && frame < 60 * 100; frame++) {
          const hazard = s.traffic
            .filter(
              (t) =>
                t.kind === "rival" &&
                t.at > s.distance &&
                t.at - s.distance < 30,
            )
            .sort((a, b) => a.at - b.at)[0];
          const gate = nextGate(s);
          if (hazard && hazard.lane === s.lane) drive(s, s.lane === 0 ? 1 : 0);
          else if (!hazard && gate && gate.at - s.distance < 62)
            drive(s, gate.lane);
          if (s.cells > 1 && s.boost === 0) boostRace(s);
          events.push(...stepRace(s, 1 / 60));
        }
        expect(events.at(-1), CARS[car].name).toBe("win");
        expect(events.filter((e) => e === "stage")).toHaveLength(2);
        expect(s.body).toBeGreaterThan(0);
      }
    });
  }
});
