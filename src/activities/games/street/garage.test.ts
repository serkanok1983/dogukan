import { describe, expect, it } from "vitest";
import {
  CAR_IDS,
  CARS,
  ROUTES,
  TRACKS,
  lapTime,
  readGarage,
  sectionAt,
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
    it(`${route} her araçla normal direksiyon ve nitro girişleriyle biter`, () => {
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

  it("rampayı bulunca kaya havada aşılır, yere inince aynı engele giren yavaşlar", () => {
    const air = newRace("vasak", "lav");
    const ground = newRace("kirlangic", "lav");
    expect(ground.cells).toBe(2);
    expect(air.body).toBe(4);
    for (const s of [air, ground]) {
      s.nextAt = s.finish;
      s.distance = s.gateAt - 0.1;
    }
    steer(ground, 1);
    ground.lateral = 1;
    expect(stepRace(ground, 1 / 60)).not.toContain("launch");
    steer(ground, -1);
    expect(stepRace(air, 1 / 60)).toContain("launch");
    const landed: RaceEvent[] = [];
    const slowed: RaceEvent[] = [];
    for (let i = 0; i < 90; i++) {
      landed.push(...stepRace(air, 1 / 60));
      slowed.push(...stepRace(ground, 1 / 60));
    }
    expect(landed.filter((e) => e === "clear")).toHaveLength(1);
    expect(landed).toContain("land");
    expect(landed).not.toContain("scuff");
    expect(slowed).toContain("scuff");
    expect(slowed).not.toContain("clear");
  });

  it("iki fenerin ikisi de geçilince kalkan verir, kırık çift bir sonrakine taşınmaz", () => {
    const s = newRace("kirlangic", "bogaz");
    s.nextAt = s.finish;
    const cross = (hit: boolean) => {
      const gate = nextGate(s)!;
      s.distance = gate.at - 0.1;
      s.lane = s.lateral = hit ? gate.lane : gate.lane === 0 ? 1 : 0;
      return stepRace(s, 1 / 60);
    };
    expect(cross(true)).toContain("lit");
    expect(cross(false)).not.toContain("pair");
    expect(s.beaconLit).toBe(false);
    cross(false);
    expect(cross(true)).not.toContain("pair");
    expect(s.shield).toBe(false);
    cross(true);
    expect(cross(true)).toContain("pair");
    expect(s.pairs).toBe(1);
    expect(s.shield).toBe(true);
  });

  it("yeni pistlerin üç etabı ayrı zeminden geçer ve yalnız kendi derecesini yükler", () => {
    for (const route of ["lav", "bogaz"] as const) {
      const length = TRACKS[route].length;
      const stages = [0, length / 2, length].map((d) => sectionAt(route, d)!);
      expect(new Set(stages.map((s) => s.name)).size).toBe(3);
      expect(stages[0].surface).not.toEqual(stages[1].surface);
    }
    const garage = {
      car: "vasak",
      route: "bogaz",
      records: { cam: 36, lav: 38, bogaz: 41 },
    };
    expect(readGarage(garage)).toEqual(garage);
  });
});
