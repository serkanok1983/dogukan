import { CIRCUITS, LENGTH, ROAD, type CircuitId } from "./circuit";

export const LAPS = 2;
export const FINISH = LENGTH * LAPS;
const grid = [
  { color: "#156ca6", topSpeed: 32.3, cornerGrip: 16.8 },
  { color: "#e8b64e", topSpeed: 35, cornerGrip: 18.7 },
  { color: "#25a18c", topSpeed: 38, cornerGrip: 20.8 },
  { color: "#8c65c7", topSpeed: 41.4, cornerGrip: 23 },
];
export type Controls = { steer: number; gas: boolean; brake: boolean };
export const neutral = (): Controls => ({ steer: 0, gas: false, brake: false });
export const clamp = (x: number, min: number, max: number) =>
  Math.max(min, Math.min(max, x));
export const GP_CARS = {
  mercan: {
    name: "Mercan GT",
    hint: "Dengeli sürüş",
    color: "#e65b37",
    pull: 9.6,
    brake: 17.5,
    grip: 1,
    steer: 1,
  },
  kartal: {
    name: "Kartal Prototip",
    hint: "Alçak gövde, güçlü hızlanma",
    color: "#20bec0",
    pull: 11.3,
    brake: 19,
    grip: 0.98,
    steer: 1.05,
  },
  bora: {
    name: "Bora Ralli",
    hint: "Geniş lastik, sıkı yol tutuşu",
    color: "#f6bc49",
    pull: 9.3,
    brake: 20,
    grip: 1.24,
    steer: 1.12,
  },
  akim: {
    name: "Akım E",
    hint: "Elektrikli · Gazı bırakınca yavaşlar",
    color: "#83e5cb",
    pull: 12.6,
    brake: 19,
    grip: 1.08,
    steer: 1.04,
  },
  tufan: {
    name: "Tufan Pikap",
    hint: "Dört çeker · Çakılda hızını korur",
    color: "#f49354",
    pull: 9.9,
    brake: 18.4,
    grip: 1.11,
    steer: 0.96,
  },
} as const;
export type PrixCar = keyof typeof GP_CARS;
export function newPrix(track: CircuitId = "fener", car: PrixCar = "mercan") {
  return {
    track,
    car,
    distance: 0,
    offset: -2.35,
    angle: 0,
    speed: 0,
    steering: 0,
    time: 0,
    lights: 2.4,
    sectorStart: 0,
    lastLap: 0,
    bestLap: 0,
    lap: 1,
    place: 5,
    hit: 0,
    tireLoad: 0,
    drafting: false,
    done: false,
    rivals: grid.map((spec, i) => ({
      distance: 4 + i * 5.1,
      offset: i % 2 ? -2.1 : 2.1,
      speed: 0,
      ...spec,
      finishTime: 0,
      touching: false,
    })),
  };
}
export type Prix = ReturnType<typeof newPrix>;
export type RaceSignal = "go" | "contact" | "pass" | "lap" | "finish" | "kerb";

/** Read the approaching bend early enough to lift or brake before turn-in. */
export function cornerAdvice(
  distance: number,
  speed: number,
  track: CircuitId = "fener",
) {
  if (speed < 8) return null;
  let bend = 0;
  let brake = false;
  const preview = clamp(speed * 1.25, 16, 48);
  for (let ahead = 3; ahead <= preview; ahead += 7) {
    const curve = CIRCUITS[track].roadAt(distance + ahead).curve;
    if (Math.abs(curve) < 0.022) continue;
    if (!bend) bend = Math.sign(curve);
    if (bend !== Math.sign(curve)) break;
    if (speed * speed > 22 / Math.abs(curve) + 18 * ahead) brake = true;
  }
  return bend ? { direction: bend > 0 ? "Sağ" : "Sol", brake } : null;
}

export function stepPrix(s: Prix, control: Controls, dt: number): RaceSignal[] {
  const events: RaceSignal[] = [];
  if (s.done || dt <= 0) return events;
  if (s.lights > 0) {
    s.lights = Math.max(0, s.lights - dt);
    if (s.lights === 0) events.push("go");
    return events;
  }
  const { length: LENGTH, roadAt } = CIRCUITS[s.track],
    FINISH = LAPS * LENGTH;
  const vehicle = GP_CARS[s.car];
  const oldPlace = s.place,
    oldOffset = s.offset,
    oldDistance = s.distance;
  s.time += dt;
  s.hit = Math.max(0, s.hit - dt);
  s.steering +=
    (clamp(control.steer, -1, 1) - s.steering) * (1 - Math.exp(-9 * dt));
  const gravel = Math.abs(oldOffset) > ROAD;
  const throttle = control.gas && !control.brake;
  s.drafting =
    !gravel &&
    throttle &&
    s.speed >= 13 &&
    s.rivals.some((rival) => {
      const gap = rival.distance - s.distance;
      return (
        !rival.finishTime &&
        gap > 4 &&
        gap < 22 &&
        Math.abs(rival.offset - oldOffset) < 2.3
      );
    });
  const curve = roadAt(s.distance).curve;
  const cornerLoad = Math.abs(curve) * s.speed ** 2;
  const turnIn = Math.max(0, s.steering * Math.sign(curve));
  const excessLoad = Math.max(0, cornerLoad - vehicle.grip * (8 + 27 * turnIn));
  const resistance =
    0.8 +
    (s.drafting ? 0.0022 : 0.0035) * s.speed * s.speed +
    (gravel ? (5 + 0.85 * s.speed) * (s.car === "tufan" ? 0.56 : 1) : 0) +
    (s.car === "akim" && !control.gas && !control.brake
      ? Math.min(4.8, s.speed * 0.35)
      : 0) +
    Math.min(18, excessLoad * 0.58);
  s.speed = clamp(
    s.speed +
      ((throttle ? vehicle.pull : 0) -
        (control.brake ? vehicle.brake : 0) -
        resistance) *
        dt,
    0,
    54,
  );
  // The chassis aligns with the road tangent as the wheel unwinds. Above the grip
  // limit the car runs wide, so braking and choosing a line still matter.
  const sideSpeed = Math.min(s.speed * 0.46, 9.5) * (gravel ? 0.82 : 1);
  const pushWide = Math.sign(curve) * Math.min(10, excessLoad * 0.35);
  const pastEdge = Math.max(0, Math.abs(oldOffset) - (ROAD - 1.35));
  const towardsEdge = Math.max(0, Math.sign(oldOffset) * s.steering);
  const recovery =
    Math.sign(oldOffset) * Math.min(8, pastEdge * 2.6) * (1 - towardsEdge);
  const wantSideSpeed =
    s.steering * sideSpeed * vehicle.steer - pushWide - recovery;
  const targetAngle = clamp(
    Math.atan2(wantSideSpeed, Math.max(5, s.speed)),
    -0.64,
    0.64,
  );
  s.angle +=
    (targetAngle - s.angle) * (1 - Math.exp(-(gravel ? 4.9 : 6.8) * dt));
  const forward =
    (s.speed * Math.cos(s.angle)) / Math.max(0.65, 1 - curve * s.offset);
  s.tireLoad = clamp(
    Math.abs(wantSideSpeed) / 18 +
      cornerLoad / 74 +
      (control.brake ? s.speed / 64 : 0),
    0,
    1,
  );
  s.offset += s.speed * Math.sin(s.angle) * dt;
  s.distance = Math.min(FINISH, s.distance + Math.max(0, forward) * dt);
  if (
    Math.abs(oldOffset) < ROAD - 0.65 &&
    Math.abs(s.offset) >= ROAD - 0.65 &&
    s.speed > 12
  )
    events.push("kerb");
  if (Math.abs(s.offset) > ROAD + 4) {
    if (!s.hit && s.speed > 10) {
      events.push("contact");
      s.speed *= 0.82;
      s.hit = 0.75;
    }
    s.offset = Math.sign(s.offset) * (ROAD + 3.7);
    s.angle = -Math.sign(s.offset) * 0.08;
  }
  const traffic = [s, ...s.rivals];
  for (let i = 0; i < s.rivals.length; i++) {
    const car = s.rivals[i];
    if (car.finishTime) {
      // After the flag, clear the racing line and park one behind another.
      const stop = FINISH + 50 + i * 10;
      car.speed = Math.min(
        car.speed,
        Math.sqrt(7 * Math.max(0, stop - car.distance)),
      );
      car.distance = Math.min(stop, car.distance + car.speed * dt);
      car.offset += clamp(ROAD - 0.7 - car.offset, -2 * dt, 2 * dt);
      continue;
    }
    const ahead = roadAt(car.distance + 11),
      next = roadAt(car.distance + 28);
    const corner = Math.max(Math.abs(ahead.curve), Math.abs(next.curve));
    const target = Math.min(
      car.topSpeed,
      Math.sqrt(car.cornerGrip / Math.max(0.009, corner)),
    );
    car.speed += (target - car.speed) * (1 - Math.exp(-(0.4 + i * 0.024) * dt));
    let line =
      clamp(ahead.curve * 72, -2.7, 2.7) +
      Math.sin(car.distance / 63 + i) * 0.62 +
      (i % 2 ? -0.9 : 0.9);
    let nearest = 13;
    for (const other of traffic) {
      const gap = other.distance - car.distance;
      if (
        gap > 0 &&
        gap < nearest &&
        Math.abs(car.offset - other.offset) < 2.5
      ) {
        nearest = gap;
        line = clamp(
          other.offset + (car.offset >= other.offset ? 3 : -3),
          -ROAD + 1.2,
          ROAD - 1.2,
        );
      }
    }
    car.offset += clamp(line - car.offset, -2.5 * dt, 2.5 * dt);
    const remaining = FINISH - car.distance;
    car.distance = Math.min(FINISH, car.distance + car.speed * dt);
    if (car.distance >= FINISH)
      car.finishTime = s.time - dt + remaining / car.speed;
    const gap = Math.abs(car.distance - s.distance);
    const sideGap = Math.abs(s.offset - car.offset);
    if (gap < 3.7 && sideGap < 1.8) {
      const side = s.offset >= car.offset ? 1 : -1;
      const overlap = 1.81 - sideGap;
      s.offset += side * overlap * 0.55;
      car.offset -= side * overlap * 0.45;
      if (!car.touching) {
        s.speed = Math.max(
          0,
          s.speed - 1.4 - Math.max(0, s.speed - car.speed) * 0.38,
        );
        s.hit = 0.45;
        events.push("contact");
        car.touching = true;
      }
    } else if (gap > 4.8 || sideGap > 2.4) {
      car.touching = false;
    }
  }
  if (s.distance >= FINISH && forward > 0)
    s.time = s.time - dt + (FINISH - oldDistance) / forward;
  s.place =
    1 +
    s.rivals.filter(
      (car) =>
        car.distance > s.distance ||
        (car.finishTime > 0 && car.finishTime <= s.time),
    ).length;
  if (s.place < oldPlace) events.push("pass");
  if (Math.floor(oldDistance / LENGTH) !== Math.floor(s.distance / LENGTH)) {
    s.lastLap = s.time - s.sectorStart;
    s.sectorStart = s.time;
    s.bestLap = s.bestLap ? Math.min(s.bestLap, s.lastLap) : s.lastLap;
    if (s.distance >= FINISH) {
      s.done = true;
      events.push("finish");
    } else {
      s.lap++;
      events.push("lap");
    }
  }
  return events;
}

export const timeStamp = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds) % 60).padStart(2, "0")}.${String(Math.floor(seconds * 10) % 10)}`;
