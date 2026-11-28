import {
  CARS,
  CLASSIC,
  TRACKS,
  sectionAt,
  type CarId,
  type RouteId,
  type TrackId,
} from "./garage";

export const CIRCUITS = [
  "Mercan Kıyısı",
  "Bakır Geçidi",
  "Gece Limanı",
] as const;
export const CIRCUIT_LENGTH = 960;
export const FINISH = CIRCUITS.length * CIRCUIT_LENGTH;
export type RoadItem = {
  at: number;
  lane: number;
  kind: "rival" | "star" | "shield" | "cell" | "rock";
  speed: number;
  paint: number;
  wake?: number;
};
export type RaceEvent =
  | "draft"
  | "pass"
  | "hit"
  | "save"
  | "star"
  | "shield"
  | "cell"
  | "slalom"
  | "strip"
  | "clock"
  | "launch"
  | "land"
  | "clear"
  | "scuff"
  | "lit"
  | "pair"
  | "stage"
  | "win"
  | "out";
export type Race = ReturnType<typeof newRace>;
const slots = [0, -1, 1, 0, 1, -1, -1, 0, 1, 1, 0, -1];
export const JUMP_TIME = 1.12;

export function newRace(car: CarId = "mercan", route: RouteId = "klasik") {
  const finish = route === "klasik" ? FINISH : TRACKS[route].length;
  const limit = route === "klasik" ? 75 : TRACKS[route].seconds;
  return {
    car,
    route,
    finish,
    limit,
    gateAt: 148,
    gateCount: 0,
    gates: 0,
    gateFlash: 0,
    air: 0,
    rocksCleared: 0,
    rockForGate: -1,
    beaconLit: false,
    pairs: 0,
    distance: 0,
    elapsed: 0,
    remaining: limit,
    speed: 32,
    lane: 0,
    lateral: 0,
    tilt: 0,
    cells: car === "kirlangic" ? 2 : 1,
    boost: 0,
    stun: 0,
    shield: false,
    body: Number(CARS[car].hull),
    bonus: 0,
    score: 0,
    passed: 0,
    draft: 0,
    draftFlash: 0,
    stage: 0,
    done: false,
    next: 0,
    nextAt: 79,
    traffic: [] as RoadItem[],
    flash: 0,
  };
}

export function steer(s: Race, direction: number) {
  if (s.done) return;
  s.lane = Math.max(-1, Math.min(1, s.lane + direction));
}

export function boostRace(s: Race) {
  if (s.done || !s.cells || s.boost > 0 || s.stun > 0) return false;
  s.cells--;
  s.boost = CARS[s.car].boostTime;
  return true;
}

export function trackAt(s: Race): TrackId {
  return s.route === "klasik" ? CLASSIC[s.stage] : s.route;
}

const GATE_LINES = {
  cam: { style: "cam", lanes: [0, -1, 1, 0, 1, -1] },
  buz: { style: "buz", lanes: [0, 1, 1, -1, 0] },
  kanyon: { style: "kanyon", lanes: [0, -1, 0, 1, -1] },
  ruzgar: { style: "buz", lanes: [1, 0, -1, -1, 1, 0] },
  kemer: { style: "cam", lanes: [-1, 1, 0, 1, -1, 0] },
  lav: { style: "ramp", lanes: [0, 1, -1, 0, -1, 1] },
  bogaz: { style: "beacon", lanes: [0, 1, 0, -1, 1, 0, -1, 1] },
} as const;

export function nextGate(s: Race) {
  const route = s.route;
  if (
    route === "klasik" ||
    route === "kiyi" ||
    route === "gecit" ||
    route === "liman"
  )
    return null;
  if (s.gateAt >= s.finish - 80) return null;
  const { lanes, style } = GATE_LINES[route];
  return {
    at: s.gateAt,
    lane: lanes[s.gateCount % lanes.length],
    route,
    style,
    second: style === "beacon" && s.gateCount % 2 === 1,
  };
}

export function bend(distance: number, track: TrackId = "kiyi") {
  if (track === "lav")
    return (
      Math.sin(distance / 156) * 0.63 +
      Math.sin(distance / 48) * (0.12 + (0.22 * distance) / TRACKS.lav.length)
    );
  if (track === "bogaz")
    return (
      Math.sin(distance / 108 + Math.sin(distance / 270)) * 0.75 +
      Math.sin(distance / 54) * 0.16
    );
  if (track === "ruzgar")
    return Math.sin(distance / 184) * 0.92 + Math.sin(distance / 39) * 0.07;
  if (track === "kemer")
    return Math.sin(distance / 91) * 0.67 + Math.sin(distance / 34) * 0.31;
  if (track === "cam")
    return Math.sin(distance / 59) * 0.77 + Math.sin(distance / 31) * 0.21;
  if (track === "buz")
    return Math.sin(distance / 209) * 0.86 + Math.sin(distance / 74) * 0.12;
  if (track === "kanyon")
    return (
      Math.tanh(2.1 * Math.sin(distance / 99)) * 0.79 +
      Math.sin(distance / 43) * 0.17
    );
  return Math.sin(distance / 115) * 0.72 + Math.sin(distance / 207) * 0.28;
}

export function stepRace(s: Race, dt: number): RaceEvent[] {
  const events: RaceEvent[] = [];
  if (s.done) return events;
  s.elapsed += dt;
  s.remaining = Math.max(0, s.limit - s.elapsed);
  s.boost = Math.max(0, s.boost - dt);
  s.stun = Math.max(0, s.stun - dt);
  s.flash = Math.max(0, s.flash - dt);
  const vehicle = CARS[s.car];
  const track = trackAt(s);
  const surface =
    sectionAt(track, s.distance)?.surface ?? TRACKS[track].surface;
  const grip =
    surface === "ice"
      ? 0.55
      : surface === "gravel" || (track === "lav" && surface === "sand")
        ? 0.79
        : 1;
  const fullGrip =
    s.car === "kaya" ||
    s.car === "bora" ||
    (s.car === "vasak" && surface !== "ice");
  const steering = vehicle.shift * (fullGrip ? 1 : grip);
  const targetSpeed =
    s.stun > 0
      ? 20
      : s.boost > 0
        ? vehicle.turbo
        : vehicle.cruise + s.stage * 1.8;
  s.speed += (targetSpeed - s.speed) * (1 - Math.exp(-vehicle.accel * dt));
  s.lateral += (s.lane - s.lateral) * (1 - Math.exp(-steering * dt));
  const traction = bend(s.distance, track) * 0.13;
  s.tilt += (s.lane - s.lateral + traction - s.tilt) * (1 - Math.exp(-9 * dt));
  s.distance = Math.min(s.finish, s.distance + s.speed * dt);
  s.gateFlash = Math.max(0, s.gateFlash - dt);
  if (s.air > 0) {
    s.air = Math.max(0, s.air - dt);
    if (!s.air) events.push("land");
  }
  const gate = nextGate(s);
  if (
    gate?.style === "ramp" &&
    gate.at - s.distance < 375 &&
    s.rockForGate !== s.gateCount
  ) {
    s.rockForGate = s.gateCount;
    s.traffic.push({
      at: gate.at + 21,
      lane: gate.lane,
      kind: "rock",
      speed: 0,
      paint: 0,
    });
  }
  if (gate && s.distance >= gate.at) {
    const through = Math.abs(s.lateral - gate.lane) < 0.55 && !s.stun;
    if (through) {
      s.gates++;
      s.gateFlash = 1.1;
      s.bonus += 80;
      if (gate.style === "cam") {
        if (s.gates % 2 === 0) s.cells = Math.min(3, s.cells + 1);
        events.push("slalom");
      } else if (gate.style === "buz") {
        s.boost = Math.max(s.boost, 1.5);
        events.push("strip");
      } else if (gate.style === "ramp") {
        s.air = JUMP_TIME;
        events.push("launch");
      } else if (gate.style === "beacon") {
        if (!gate.second) {
          events.push("lit");
        } else if (s.beaconLit) {
          s.pairs++;
          s.shield = true;
          events.push("pair");
        }
      } else {
        s.limit += 3;
        s.remaining += 3;
        events.push("clock");
      }
    }
    if (gate.style === "beacon") s.beaconLit = through && !gate.second;
    s.gateCount++;
    const spacing = {
      cam: 173,
      buz: 239,
      kanyon: 204,
      ramp: 218,
      beacon: gate.second ? 224 : 106,
    };
    s.gateAt += spacing[gate.style];
  }
  while (s.nextAt < s.distance + 420 && s.nextAt < s.finish - 12) {
    const n = s.next++;
    const offset = s.route === "klasik" ? 0 : TRACKS[track].scenery * 2;
    const lane =
      slots[(n + offset + Math.floor(n / slots.length) * 3) % slots.length];
    const kind =
      n % 11 === 6
        ? "shield"
        : n % 7 === 3
          ? "cell"
          : n % 4 === 1
            ? "star"
            : "rival";
    s.traffic.push({
      at: s.nextAt,
      lane,
      kind,
      speed: kind === "rival" ? 10 + (n % 5) : 0,
      paint: n % 4,
    });
    s.nextAt += 57 + ((n * 17) % 31);
  }
  s.draft = 0;
  s.draftFlash = Math.max(0, s.draftFlash - dt);
  s.traffic = s.traffic.filter((item) => {
    item.at += item.speed * dt;
    const gap = item.at - s.distance;
    if (gap > 0) {
      if (item.kind === "rival" && (item.wake ?? 0) < 1) {
        const inWake =
          gap >= 9 &&
          gap <= 58 &&
          Math.abs(s.lateral - item.lane) < 0.38 &&
          !s.stun;
        item.wake = Math.max(
          0,
          Math.min(1, (item.wake ?? 0) + dt * (inWake ? 1.3 : -2.4)),
        );
        s.draft = Math.max(s.draft, item.wake);
        if (item.wake === 1) {
          s.cells = Math.min(3, s.cells + 1);
          s.bonus += 90;
          s.draftFlash = 1.3;
          events.push("draft");
        }
      }
      return true;
    }
    const sameLane = Math.abs(s.lateral - item.lane) < 0.55;
    if (item.kind === "rock") {
      if (sameLane && s.air > 0) {
        s.rocksCleared++;
        s.bonus += 70;
        events.push("clear");
      } else if (sameLane && !s.stun) {
        s.stun = 0.45;
        events.push("scuff");
      }
    } else if (item.kind === "rival" && (!sameLane || s.air > 0)) {
      s.passed++;
      s.bonus += 55;
      if (s.passed % 3 === 0) s.cells = Math.min(3, s.cells + 1);
      events.push("pass");
    } else if (sameLane && item.kind === "rival" && !s.stun) {
      if (s.shield) {
        s.shield = false;
        events.push("save");
      } else {
        s.body--;
        s.boost = 0;
        s.stun = 1.1;
        s.flash = 0.3;
        events.push("hit");
      }
    } else if (sameLane && item.kind !== "rival") {
      if (item.kind === "shield") s.shield = true;
      if (item.kind === "cell") s.cells = Math.min(3, s.cells + 1);
      s.bonus += item.kind === "star" ? 60 : 25;
      events.push(item.kind);
    }
    return false;
  });
  s.score = Math.floor(s.distance * 0.68) + s.bonus;
  const stage = Math.min(2, Math.floor((3 * s.distance) / s.finish));
  if (stage !== s.stage) {
    s.stage = stage;
    events.push("stage");
  }
  if (s.body <= 0 || s.remaining <= 0 || s.distance >= s.finish) {
    s.done = true;
    events.push(s.distance >= s.finish ? "win" : "out");
  }
  return events;
}
