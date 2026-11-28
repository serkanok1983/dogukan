export type Vec = { x: number; y: number };
export type Rock = Vec & {
  z: number;
  radius: number;
  spin: number;
  shape: number;
  fragment: boolean;
};
export type Spark = Vec & {
  vx: number;
  vy: number;
  life: number;
  color: string;
};
export type Flight = {
  pilot: Vec;
  target: Vec;
  rocks: Rock[];
  gate: (Vec & { z: number }) | null;
  gateIn: number;
  passed: number;
  sparks: Spark[];
  age: number;
  spawnIn: number;
  wave: number;
  cleared: number;
  score: number;
  hull: number;
  beam: number;
  firingDelay: number;
  shield: number;
  echo: number;
  recharge: number;
  grace: number;
  shotAt: Vec;
  done: boolean;
};
export type FlightEvent =
  "gate" | "fire" | "split" | "crystal" | "hit" | "shield" | "wave" | "echo" | "end";
const BELTS = [
  { name: "Kaya Denizi", gates: 0, drift: 0 },
  { name: "Bakır Geçit", gates: 1, drift: 0 },
  { name: "Kuyruklu Yıldız Akıntısı", gates: 1, drift: .28 },
  { name: "Çifte Ay Tüneli", gates: 2, drift: .16 },
] as const;
export const belt = (wave: number) => BELTS[(wave - 1) % BELTS.length];
export const quota = (wave: number) => 4 + Math.min(wave, 8);
export const clamp = (n: number, bound: number) =>
  Math.min(bound, Math.max(-bound, n));
export const depthScale = (z: number) => 2.5 / (2 + z);
export function position(r: Rock) {
  const s = depthScale(r.z);
  return { x: r.x * s, y: r.y * s, r: r.radius * s };
}
function asteroid(x: number, y: number, z: number, pick: () => number): Rock {
  return {
    x,
    y,
    z,
    radius: 0.25 + pick() * 0.07,
    spin: pick() * 6,
    shape: Math.floor(pick() * 31),
    fragment: false,
  };
}
export function launch(pick = Math.random): Flight {
  return {
    pilot: { x: 0, y: 0 },
    target: { x: 0, y: 0 },
    rocks: [
      asteroid(0.03, -0.02, 3.4, pick),
      asteroid(-1.2, 0.52, 5, pick),
      asteroid(1.65, -0.9, 6.4, pick),
    ],
    sparks: [],
    age: 0,
    spawnIn: 1.8,
    gate: null, gateIn: .5, passed: 0,
    wave: 1,
    cleared: 0,
    score: 0,
    hull: 3,
    beam: 0,
    firingDelay: 0,
    shield: 0,
    echo: 0,
    recharge: 0,
    grace: 0,
    shotAt: { x: 0, y: 0 },
    done: false,
  };
}
function burst(f: Flight, p: Vec, color: string, pick: () => number) {
  for (let i = 0; i < 16; i++) {
    const a = pick() * 2 * Math.PI,
      v = 0.08 + pick() * 0.48;
    f.sparks.push({
      ...p,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.25 + pick() * 0.4,
      color,
    });
  }
}
export function step(
  f: Flight,
  dt: number,
  fire: boolean,
  shield: boolean,
  pick = Math.random,
): FlightEvent[] {
  if (f.done || dt <= 0) return [];
  const events: FlightEvent[] = [];
  f.age += dt;
  f.firingDelay = Math.max(0, f.firingDelay - dt);
  f.echo = Math.max(0, f.echo - dt);
  f.beam = Math.max(0, f.beam - dt);
  f.grace = Math.max(0, f.grace - dt);
  f.shield = Math.max(0, f.shield - dt);
  f.recharge = Math.max(0, f.recharge - dt);
  const ease = 1 - Math.exp(-18 * dt);
  f.pilot.x += (f.target.x - f.pilot.x) * ease;
  f.pilot.y += (f.target.y - f.pilot.y) * ease;
  if (shield && f.recharge === 0) {
    f.shield = 1.6;
    f.recharge = 5;
    events.push("shield");
  }
  for (const p of f.sparks) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  f.sparks = f.sparks.filter((p) => p.life > 0);
  if (fire && f.firingDelay === 0) {
    f.beam = 0.13;
    f.firingDelay = 0.27;
    f.shotAt = { ...f.pilot };
    events.push("fire");
    // En yakın kaya, arkasındaki kayayı örter.
    let nearest: Rock | undefined;
    for (const rock of f.rocks) {
      const p = position(rock);
      if (
        (!nearest || rock.z < nearest.z) &&
        Math.hypot(p.x - f.pilot.x, p.y - f.pilot.y) <= p.r + 0.045
      )
        nearest = rock;
    }
    if (nearest) {
      const p = position(nearest);
      burst(f, p, nearest.fragment ? "#a8ffec" : "#ffae64", pick);
      f.rocks = f.rocks.filter((r) => r !== nearest);
      f.score += nearest.fragment ? 100 : 45;
      if (!nearest.fragment) {
        for (const dir of [-1, 1])
          f.rocks.push({
            ...nearest,
            x: nearest.x + dir * 0.27,
            y: nearest.y + dir * 0.06,
            z: nearest.z + 0.12,
            radius: 0.17,
            fragment: true,
            spin: nearest.spin * dir,
          });
        events.push("split");
      } else {
        f.cleared++;
        events.push("crystal");

      }
    }
  }
  const lane = belt(f.wave);
  if (lane.gates && f.passed < lane.gates) {
    f.gateIn -= dt;
    if (!f.gate && f.gateIn <= 0) {
      f.gate = { x: (pick() - .5) * 1.12, y: (pick() - .5) * .81, z: 4.3 };
    }
    if (f.gate) {
      f.gate.z -= dt * 1.1;
      if (f.gate.z <= .2) {
        const scale = depthScale(f.gate.z);
        if (Math.hypot(f.pilot.x - f.gate.x * scale, f.pilot.y - f.gate.y * scale) <= .29 * scale) {
          f.passed++;
          f.score += 150;
          f.recharge = Math.max(0, f.recharge - 2);
          burst(f, f.pilot, "#99fada", pick);
          events.push("gate");
        }
        f.gate = null;
        f.gateIn = 1;
      }
    }
  }
  if (f.cleared >= quota(f.wave) && f.passed >= lane.gates) {
    f.wave++; f.cleared = 0; f.passed = 0; f.gate = null; f.gateIn = .5;
    f.score += 200;
    f.hull = Math.min(3, f.hull + 1);
    events.push("wave");
  }
  f.spawnIn -= dt;
  if (f.spawnIn <= 0) {
    f.spawnIn = Math.max(0.7, 1.85 - f.wave * 0.075);
    f.rocks.push(
      asteroid(
        (pick() - 0.5) * 2.8,
        (pick() - 0.5) * 1.75,
        6 + pick() * 2,
        pick,
      ),
    );
  }
  for (const r of f.rocks) {
    r.x += dt * lane.drift * Math.cos(f.age * 1.2 + r.shape);
    r.z -= dt * Math.min(2.1, 0.76 + f.wave * 0.105);
    r.spin += dt * (r.fragment ? 1.25 : 0.55);
    if (r.z > 0.22) continue;
    const p = position(r);
    if (
      r.z > -0.35 &&
      Math.hypot(p.x - f.pilot.x, p.y - f.pilot.y) < p.r + 0.07
    ) {
      if (f.shield > 0) {
        burst(f, p, "#6bf3fb", pick);
        if (f.shield > 1.25 && !r.fragment && f.echo === 0) {
          f.echo = 0.85;
          f.score += 120;
          f.recharge = Math.min(f.recharge, 2.4);
          for (const direction of [-1, 1]) {
            f.rocks.push({
              ...r,
              fragment: true,
              radius: 0.21,
              z: 3.2,
              x: r.x + direction * 0.33,
            });
          }
          events.push("echo");
        } else events.push("split");
      } else if (f.grace === 0) {
        f.hull--;
        f.grace = 1.25;
        events.push("hit");
        if (f.hull <= 0) {
          f.done = true;
          events.push("end");
          break;
        }
      }
      r.z = -1;
    }
  }
  f.rocks = f.rocks.filter((r) => r.z > -0.35);
  return events;
}
