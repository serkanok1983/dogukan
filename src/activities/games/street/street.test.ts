import { describe, expect, it } from "vitest";
import {
  CIRCUIT_LENGTH,
  FINISH,
  boostRace,
  newRace,
  stepRace,
  steer,
  type RaceEvent,
} from "./rally";
import {
  newStreet,
  stepStreet,
  streetJump,
  streetPunch,
  ZONE_LENGTH,
  type StreetEvent,
} from "./fossil";

describe("Şerit Yarışı", () => {
  it("şerit geçişi, nitro ve kalkan yarış sırasında çalışır", () => {
    const s = newRace();
    steer(s, 1);
    steer(s, 1);
    expect(s.lane).toBe(1);
    expect(boostRace(s)).toBe(true);
    expect(boostRace(s)).toBe(false);
    for (let i = 0; i < 30; i++) stepRace(s, 1 / 60);
    expect(s.lateral).toBeGreaterThan(0.9);
    expect(s.speed).toBeGreaterThan(55);
    s.traffic = [
      { at: s.distance + 0.1, lane: 1, kind: "shield", speed: 0, paint: 0 },
    ];
    expect(stepRace(s, 1 / 60)).toContain("shield");
    s.traffic = [
      { at: s.distance + 0.1, lane: 1, kind: "rival", speed: 0, paint: 0 },
    ];
    expect(stepRace(s, 1 / 60)).toContain("save");
    expect(s.body).toBe(3);
    s.traffic = [
      { at: s.distance + 0.1, lane: 1, kind: "rival", speed: 0, paint: 0 },
    ];
    expect(stepRace(s, 1 / 60)).toContain("hit");
    expect(s.body).toBe(2);
  });
  it("aynı rota farklı kare hızlarında tamamlanabilir ve yalnızca bir kez biter", () => {
    for (const fps of [30, 60, 120]) {
      const s = newRace(),
        log: RaceEvent[] = [];
      while (!s.done && s.elapsed < 76) {
        const incoming = s.traffic
          .filter(
            (t) =>
              t.kind === "rival" && t.at > s.distance && t.at < s.distance + 32,
          )
          .sort((a, b) => a.at - b.at)[0];
        if (incoming?.lane === s.lane) steer(s, s.lane >= 0 ? -1 : 1);
        if (s.cells === 3) boostRace(s);
        log.push(...stepRace(s, 1 / fps));
      }
      expect(log.filter((e) => e === "stage")).toHaveLength(2);
      expect(log.at(-1)).toBe("win");
      expect(s.distance).toBe(FINISH);
      expect(s.passed).toBeGreaterThan(9);
      expect(stepRace(s, 1)).toEqual([]);
    }
  });
  it("son saniyede etap ve süre dolumu aynı kareye düşebilir", () => {
    const s = newRace();
    s.distance = CIRCUIT_LENGTH - 0.01;
    s.nextAt = CIRCUIT_LENGTH + 520;
    s.elapsed = 74.99;
    expect(stepRace(s, 0.03)).toEqual(["stage", "out"]);
  });
});

describe("Fosil Sokağı", () => {
  it("dar ve geniş sahnelerde ilk sokağın iki sınırında karakteri kadrajda tutar", () => {
    for (const width of [465, 640]) {
      const s = newStreet();
      for (const direction of [-1, 1]) {
        for (let frame = 0; frame < 300; frame++) {
          stepStreet(s, 1 / 60, direction, 0, width);
          const screenX = (s.x - s.camera) * s.zoom;
          expect(screenX).toBeGreaterThan(45);
          expect(screenX).toBeLessThan(width - 40);
        }
        expect(s.x).toBe(direction === -1 ? 20 : ZONE_LENGTH - 70);
        for (const enemy of s.enemies) {
          const screenX = (enemy.x - s.camera) * s.zoom;
          expect(screenX).toBeGreaterThan(24);
          expect(screenX).toBeLessThan(width - 24);
        }
      }
    }
  });

  it("derinlik ve zamanlama vuruşları ayırır; havada tekme yapılır", () => {
    const s = newStreet();
    const e = s.enemies[0];
    s.enemies = [e];
    e.x = s.x + 55;
    e.y = 0.97;
    expect(streetPunch(s)).toEqual(["jab"]);
    expect(streetPunch(s)).toEqual([]);
    stepStreet(s, 0.21, 0, 0);
    e.y = s.y;
    expect(streetPunch(s)).toContain("hit");
    stepStreet(s, 0.21, 0, 0);
    expect(streetPunch(s)).toContain("strike");
    stepStreet(s, 0.36, 0, 0);
    expect(streetJump(s)).toEqual(["jump"]);
    expect(streetPunch(s)).toContain("kick");
  });
  it("işaretli robot hamlesi yerde can azaltır, zıplama darbeyi atlatır", () => {
    const s = newStreet();
    const e = s.enemies[0];
    s.enemies = [e];
    e.x = s.x + 50;
    e.y = s.y;
    e.windup = 0.01;
    expect(stepStreet(s, 0.02, 0, 0)).toContain("hurt");
    expect(s.health).toBe(5);
    s.grace = 0;
    streetJump(s);
    stepStreet(s, 0.19, 0, 0);
    e.windup = 0.01;
    expect(stepStreet(s, 0.02, 0, 0)).not.toContain("hurt");
    expect(s.health).toBe(5);
  });
  it("dört bölgenin kapıları açılır ve normal girdilerle kristal serası geçilir", () => {
    const s = newStreet(),
      log: StreetEvent[] = [];
    for (let tick = 0; tick < 60 * 140 && !s.done; tick++) {
      const target = s.enemies
        .filter((e) => e.health > 0)
        .sort((a, b) => Math.abs(s.x - a.x) - Math.abs(s.x - b.x))[0];
      const dx = target
        ? Math.abs(target.x - s.x) > 55
          ? Math.sign(target.x - s.x)
          : 0
        : 1;
      const dy =
        target && Math.abs(s.y - target.y) > 0.04
          ? Math.sign(target.y - s.y)
          : 0;
      if (
        target &&
        Math.abs(target.x - s.x) < 78 &&
        Math.abs(target.y - s.y) < 0.2
      ) {
        if (target.windup > 0.25) log.push(...streetJump(s));
        log.push(...streetPunch(s));
      }
      log.push(...stepStreet(s, 1 / 60, dx, dy));
    }
    expect(s.x).toBe(ZONE_LENGTH * 4);
    expect(s.gates).toBe(4);
    expect(s.defeated).toBe(14);
    expect(log.filter((e) => e === "district")).toHaveLength(3);
    expect(log.at(-1)).toBe("win");
    expect(stepStreet(s, 1, 1, 0)).toEqual([]);
  });
});

it("rakibin arkasında kalmak tek nitro kazandırır, başka şeritte iz dolmaz", () => {
  for (const lane of [0, 1]) {
    const race = newRace();
    race.lane = lane;
    race.lateral = lane;
    race.nextAt = FINISH + 10;
    race.traffic = [{ at: 55, lane: 0, kind: "rival", speed: 13, paint: 0 }];
    const log: RaceEvent[] = [];
    for (let i = 0; i < 65; i++) log.push(...stepRace(race, 1 / 60));
    expect(log.filter((e) => e === "draft")).toHaveLength(lane === 0 ? 1 : 0);
    expect(race.cells).toBe(lane === 0 ? 2 : 1);
  }
});

it("dinozorun altın karşı vuruş penceresi erken yumruktan ayrılır", () => {
  for (const windup of [0.5, 0.2]) {
    const s = newStreet();
    const d = s.enemies[0];
    s.enemies = [d];
    d.health = 5;
    d.x = s.x + 50;
    d.y = s.y;
    d.windup = windup;
    const events = streetPunch(s);
    expect(events.includes("counter")).toBe(windup === 0.2);
    expect(d.health).toBe(windup === 0.2 ? 3 : 4);
    expect(streetPunch(s)).toEqual([]);
  }
});

it("kehribar yavrusu kurtarılır ve uçan tekme birleşince robotu sersemletir", () => {
  const s = newStreet();
  s.zone = 1;
  s.x = ZONE_LENGTH + 112;
  s.y = 0.55;
  expect(streetPunch(s)).toContain("rescue");
  const e = s.enemies[0];
  e.x = s.x + 50;
  e.y = s.y;
  e.health = 6;
  s.attack = 0;
  streetJump(s);
  expect(streetPunch(s)).toContain("pulse");
  expect(e.stun).toBeGreaterThan(1);
  s.attack = 0;
  expect(streetPunch(s)).not.toContain("pulse");
});
