import { describe, expect, it } from "vitest";
import {
  distance,
  makeCitadel,
  REALMS,
  stepCitadel,
  trace,
  wallAt,
  type Citadel,
} from "../citadel";
import { DOCK, MISSIONS, issueOrder, makeCommand, stepCommand } from "../command";

type Tile = { x: number; y: number };
function route(s: Citadel, goal: Tile): Tile[] {
  const start = { x: Math.floor(s.player.x), y: Math.floor(s.player.y) };
  const queue = [{ p: start, path: [] as Tile[] }],
    seen = new Set<string>([`${start.x},${start.y}`]);
  for (const { p, path } of queue) {
    if (p.x === Math.floor(goal.x) && p.y === Math.floor(goal.y)) return path;
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const x = p.x + dx,
        y = p.y + dy,
        key = x + "," + y;
      if (seen.has(key) || wallAt(s, x, y)) continue;
      seen.add(key);
      queue.push({ p: { x, y }, path: [...path, { x: x + 0.5, y: y + 0.5 }] });
    }
  }
  throw Error("Geçilemeyen oda");
}
/** Drive the same forward, turn and pulse inputs available on a phone. */
function walk(s: Citadel, goal: Tile) {
  for (const next of route(s, goal)) {
    for (
      let n = 0;
      n < 240 && !s.done && distance(s.player, next) > 0.055;
      n++
    ) {
      const target = Math.atan2(next.y - s.player.y, next.x - s.player.x);
      const error = Math.atan2(
        Math.sin(target - s.player.angle),
        Math.cos(target - s.player.angle),
      );
      stepCitadel(
        s,
        {
          forward: Math.abs(error) < 0.12 ? 1 : 0,
          turn: Math.abs(error) < 0.035 ? 0 : Math.sign(error),
          fire: true,
        },
        1 / 60,
      );
    }
    if (!s.done) expect(distance(s.player, next)).toBeLessThan(0.06);
  }
}
describe("Prizma Kalesi", () => {
  for (const [i, realm] of REALMS.entries())
    it(
      realm.name +
        " bölümünde üç kristal ve geçit normal kontrollerle ulaşılabilir",
      () => {
        const s = makeCitadel(i);
        for (const gem of [...s.crystals]) walk(s, gem);
        expect(s.crystals).toHaveLength(0);
        walk(s, s.exit);
        expect(s.done).toBe(true);
        expect(s.health).toBeGreaterThan(0);
        expect(s.score).toBeGreaterThanOrEqual(205);
      },
    );
  it("duvardan yürünmez ve kapalı koridordaki gözcü ışınla vurulmaz", () => {
    const s = makeCitadel();
    s.player.angle = Math.PI;
    for (let i = 0; i < 120; i++)
      stepCitadel(s, { forward: 1, turn: 0, fire: false }, 1 / 60);
    expect(s.player.x).toBeGreaterThan(1.17);
    expect(trace(s, s.player.x, s.player.y, -1, 0).depth).toBeLessThan(0.25);
    Object.assign(s.player, { x: 3.5, y: 1.5, angle: Math.PI / 2 });
    Object.assign(s.wisps[0], { x: 3.5, y: 3.5 });
    expect(
      stepCitadel(s, { forward: 0, turn: 0, fire: true }, 1 / 60),
    ).not.toContain("dispel");
  });
  it("tüm kristaller gelmeden geçit açılmaz", () => {
    const s = makeCitadel();
    Object.assign(s.player, s.exit);
    expect(
      stepCitadel(s, { turn: 0, forward: 0, fire: false }, 1 / 60),
    ).not.toContain("gate");
    expect(s.done).toBe(false);
  });
});
describe("Ada Komutanı", () => {
  it("mekik madeni limana taşır, üretim üç maden harcar", () => {
    const s = makeCommand();
    expect(issueOrder(s, "recruit")).toBe("build");
    expect(s.energy).toBe(0);
    expect(issueOrder(s, "recruit")).toBe("funds");
    expect(issueOrder(s, "gather")).toBe("work");
    expect(issueOrder(s, "gather")).toBe("already");
    for (let i = 0; i < 60 * 11; i++) stepCommand(s, 1 / 60);
    expect(s.energy).toBeGreaterThanOrEqual(4);
    expect(s.squad.length).toBe(3);
  });
  for (let i = 0; i < MISSIONS.length; i++)
    it(`${i + 1}. kıyı üretim ve gerçek zamanlı filo emirleriyle tamamlanır`, () => {
      const s = makeCommand(i);
      issueOrder(s, "gather");
      issueOrder(s, "recruit");
      for (let relay = 0; relay < s.relays.length; relay++) {
        expect(issueOrder(s, "advance", relay)).toBe("move");
        for (let t = 0; t < 60 * 40 && s.relays[relay].charge < 1; t++) {
          if (s.energy >= 3 && s.squad.length < 6) issueOrder(s, "recruit");
          stepCommand(s, 1 / 60);
        }
        expect(s.relays[relay].charge).toBe(1);
      }
      expect(s.hull).toBeGreaterThan(0);
      expect(s.done).toBe(true);
      expect(s.score).toBeGreaterThanOrEqual(s.relays.length * 90);
      const frozen = s.time;
      stepCommand(s, 0.05);
      expect(s.time).toBe(frozen);
    });
  it("geri çağırma filo hedefini limana çevirir ve korumasız liman düşer", () => {
    const s = makeCommand();
    issueOrder(s, "advance");
    issueOrder(s, "defend");
    expect(s.rally).toEqual(DOCK);
    s.squad = [];
    s.drones = [{ ...DOCK, id: 9, health: 3, shot: 0 }];
    for (let i = 0; i < 60 * 25; i++) stepCommand(s, 1 / 60);
    expect(s.done).toBe(true);
    expect(s.hull).toBe(0);
  });
});

it("kristal kalkanı ilk teması emer, kalkan bitince gözcü can götürür", () => {
  const s = makeCitadel();
  const still = { forward: 0, turn: 0, fire: false };
  Object.assign(s.player, s.crystals[0]);
  expect(stepCitadel(s, still, 1 / 60)).toContain("gem");
  const health = s.health,
    wisp = s.wisps[0];
  for (const event of ["ward", "hurt"]) {
    Object.assign(wisp, s.player, { stunned: 0 });
    s.invulnerable = 0;
    expect(stepCitadel(s, still, 1 / 60)).toContain(event);
    expect(s.health).toBe(event === "ward" ? health : health - 1);
  }
  expect(s.ward).toBe(false);
});

it("yakılan kule yalnız menzilindeki akıncıya belirli aralıklarla ışın yollar", () => {
  const s = makeCommand();
  s.squad = [];
  const node = s.relays[0],
    drone = s.drones[0];
  const hp = drone.health;
  stepCommand(s, 0.01);
  expect(drone.health).toBe(hp);
  node.charge = 1;
  expect(stepCommand(s, 0.01)).toContain("tower");
  expect(drone.health).toBe(hp - 1);
  expect(s.sparks.some((spark) => spark.beacon)).toBe(true);
  expect(stepCommand(s, 0.01)).not.toContain("tower");
  Object.assign(drone, { x: node.x + 3, y: node.y });
  node.cooldown = 0;
  expect(stepCommand(s, 0.01)).not.toContain("tower");
});
