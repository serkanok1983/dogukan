export type Point = { x: number; y: number };
export type Crew = Point & { health: number; shot: number; id: number };
type Link = Point & { charge: number; cooldown: number; shipyard: boolean };
export type Spark = {
  from: Point;
  to: Point;
  life: number;
  hostile: boolean;
  beacon?: boolean;
};
export const MISSIONS = [
  {
    name: "Sedef Sığlığı",
    sea: "#16455c",
    grass: "#548870",
    sand: "#baae77",
    ore: { x: 2, y: 2 },
    relays: [
      { x: 4, y: 3 },
      { x: 5, y: 1 },
    ],
  },
  {
    name: "Paslı Takımada",
    sea: "#353457",
    grass: "#9a6d56",
    sand: "#d4a879",
    ore: { x: 1, y: 2 },
    relays: [
      { x: 3, y: 1 },
      { x: 6, y: 3 },
    ],
  },
  {
    name: "Çam Nöbeti",
    sea: "#164448",
    grass: "#457367",
    sand: "#91b49a",
    ore: { x: 3, y: 4 },
    relays: [
      { x: 5, y: 3 },
      { x: 2, y: 1 },
      { x: 6, y: 1 },
    ],
  },
  {
    name: "Mercan Tersanesi", sea: "#185369", grass: "#478e76", sand: "#dfac85",
    ore: { x: 1, y: 2 },
    relays: [{ x: 3, y: 3 }, { x: 5, y: 1 }, { x: 6, y: 4 }],
    shipyard: 0,
  },
  {
    name: "Ay Hilali Boğazı", sea: "#30385d", grass: "#7e6978", sand: "#d6b689",
    ore: { x: 2, y: 1 },
    relays: [{ x: 3, y: 4 }, { x: 5, y: 2 }, { x: 3, y: 0 }, { x: 6, y: 3 }],
    shipyard: 1,
  },
] as const;
export const DOCK = { x: 1, y: 4 };
export type Order = "gather" | "recruit" | "advance" | "defend";
export type CommandEvent =
  | "work"
  | "build"
  | "move"
  | "stock"
  | "tower"
  | "link"
  | "repair"
  | "hit"
  | "sink"
  | "win"
  | "loss"
  | "funds"
  | "capacity"
  | "already";
const dist = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
function towards(p: Point, target: Point, speed: number, dt: number) {
  const d = dist(p, target);
  if (d < 0.02) return true;
  const t = Math.min(1, (speed * dt) / d);
  p.x += (target.x - p.x) * t;
  p.y += (target.y - p.y) * t;
  return t === 1;
}
function unit(p: Point, id: number, health: number): Crew {
  return { ...p, health, id, shot: 0 };
}
export function makeCommand(level = 0, score = 0) {
  const mission = MISSIONS[level % MISSIONS.length];
  const relays: Link[] = mission.relays.map((r, index) => ({
    ...r,
    charge: 0,
    cooldown: 0,
    shipyard: "shipyard" in mission && mission.shipyard === index,
  }));
  return {
    mission,
    level,
    score,
    relays,
    ore: { ...mission.ore },
    energy: 3,
    hull: 10,
    time: 0,
    workers: { ...DOCK, carrying: false, active: false, wait: 0 },
    rally: { ...DOCK },
    target: -1,
    nextId: 4,
    squad: [unit(DOCK, 1, 5), unit({ x: DOCK.x + 0.4, y: DOCK.y }, 2, 5)],
    drones: [unit({ ...relays[0], x: relays[0].x + 0.42 }, 3, 2 + level)],
    sparks: [] as Spark[],
    nextRaid: 15,
    lastWave: 0,
    done: false,
  };
}
export type CommandWorld = ReturnType<typeof makeCommand>;

export function issueOrder(
  s: CommandWorld,
  order: Order,
  relay?: number,
): CommandEvent {
  if (s.done) return "already";
  if (order === "gather") {
    if (s.workers.active) return "already";
    s.workers.active = true;
    return "work";
  }
  if (order === "recruit") {
    if (s.squad.length >= 6) return "capacity";
    if (s.energy < 3) return "funds";
    s.energy -= 3;
    s.squad.push(unit(DOCK, s.nextId++, 5));
    return "build";
  }
  if (order === "defend") {
    s.target = -1;
    s.rally = { ...DOCK };
    return "move";
  }
  const i = relay ?? s.relays.findIndex((r) => r.charge < 1);
  if (i < 0 || !s.relays[i]) return "already";
  s.target = i;
  s.rally = { ...s.relays[i] };
  return "move";
}
function closest<T extends Point>(p: Point, targets: T[]) {
  return targets.reduce<T | undefined>(
    (a, b) => (!a || dist(p, b) < dist(p, a) ? b : a),
    undefined,
  );
}
function fire(s: CommandWorld, a: Crew, b: Point, hostile: boolean) {
  a.shot = hostile ? 1.5 : 0.97;
  s.sparks.push({
    from: { x: a.x, y: a.y },
    to: { x: b.x, y: b.y },
    life: 0.22,
    hostile,
  });
}
export function stepCommand(s: CommandWorld, dt: number): CommandEvent[] {
  if (s.done) return [];
  const events: CommandEvent[] = [];
  s.time += dt;
  s.nextRaid -= dt;
  s.sparks = s.sparks.filter((e) => (e.life -= dt) > 0);
  const w = s.workers;
  if (w.active) {
    if (w.wait > 0) w.wait -= dt;
    else if (towards(w, w.carrying ? DOCK : s.ore, 1.35, dt)) {
      if (w.carrying) {
        s.energy += 2;
        s.score += 5;
        events.push("stock");
      }
      w.carrying = !w.carrying;
      w.wait = 0.5;
    }
  }
  if (s.nextRaid <= 0) {
    s.lastWave++;
    s.drones.push(
      unit({ x: 6, y: s.lastWave % 2 ? 4 : 0 }, s.nextId++, 2 + s.level),
    );
    s.nextRaid = Math.max(6.5, 15 - s.level - s.lastWave * 0.45);
  }
  // A lit relay holds its own stretch of coast while the fleet sails onward.
  for (const relay of s.relays) {
    if (relay.charge < 1) continue;
    relay.cooldown = Math.max(0, relay.cooldown - dt);
    if (relay.cooldown > 0) continue;
    const target = closest(
      relay,
      s.drones.filter((d) => d.health > 0),
    );
    if (!target || dist(relay, target) > 2.15) continue;
    target.health--;
    relay.cooldown = 2.4;
    s.sparks.push({
      from: { x: relay.x, y: relay.y },
      to: { x: target.x, y: target.y },
      life: 0.22,
      hostile: false,
      beacon: true,
    });
    events.push("tower");
  }
  for (const a of s.squad) {
    a.shot = Math.max(0, a.shot - dt);
    const nearby = closest(
      a,
      s.drones.filter((d) => d.health > 0),
    );
    if (nearby && dist(a, nearby) < 1.8) {
      if (!a.shot) {
        fire(s, a, nearby, false);
        nearby.health--;
      }
    } else {
      const angle = a.id * 2.4;
      towards(
        a,
        {
          x: s.rally.x + 0.36 * Math.cos(angle),
          y: s.rally.y + 0.36 * Math.sin(angle),
        },
        1.05,
        dt,
      );
    }
  }
  for (const d of s.drones) {
    if (d.health <= 0) {
      s.score += 12;
      events.push("sink");
      continue;
    }
    d.shot = Math.max(0, d.shot - dt);
    // Sentinels hold the first relay until the fleet approaches. Later raiders sail for the dock.
    const a = closest(
      d,
      s.squad.filter((u) => u.health > 0),
    );
    const chase = a && dist(a, d) < 2.6;
    const target = chase ? a : DOCK;
    if (dist(d, target) < 1.27) {
      if (!d.shot) {
        fire(s, d, target, true);
        if (chase) a.health--;
        else {
          s.hull--;
          events.push("hit");
        }
      }
    } else if (chase || d.id !== 3)
      towards(d, target, 0.55 + s.level * 0.05, dt);
  }
  s.drones = s.drones.filter((d) => d.health > 0);
  s.squad = s.squad.filter((a) => a.health > 0);
  const link = s.relays[s.target];
  if (link && link.charge < 1) {
    const helpers = s.squad.filter((a) => dist(a, link) < 0.86).length;
    const contested = s.drones.some((d) => dist(d, link) < 1.4);
    if (helpers && !contested) {
      link.charge = Math.min(1, link.charge + dt * 0.22 * Math.min(3, helpers));
      if (link.charge === 1) {
        s.score += 90;
        events.push("link");
        if (link.shipyard) {
          for (const ship of s.squad) ship.health = Math.min(5, ship.health + 2);
          s.hull = Math.min(10, s.hull + 3);
          events.push("repair");
        }
      }
    }
  }
  if (s.relays.every((r) => r.charge === 1)) {
    s.done = true;
    events.push("win");
  }
  if (s.hull <= 0 && !s.done) {
    s.done = true;
    events.push("loss");
  }
  return events;
}
