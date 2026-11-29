export type SeaCreature = {
  id: number;
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  icon: string;
  name: string;
  scanned: boolean;
  glow: number;
};

export type SunkenRelic = {
  id: number;
  x: number;
  y: number;
  icon: string;
  collected: boolean;
};

export type Bubble = {
  x: number;
  y: number;
  r: number;
  vy: number;
};

export type SubEvent =
  | "sonar"
  | "claw"
  | "scanned"
  | "salvaged"
  | "diveClear";

export const OCEAN_W = 1160;
export const OCEAN_H = 720;
export const VIEW_W = 760;
export const VIEW_H = 430;

type DiveSpec = {
  name: string;
  topColor: string;
  deepColor: string;
  sandColor: string;
  creatures: [x: number, y: number, icon: string, name: string][];
  relics: [x: number, y: number, icon: string][];
};

export const DIVES: readonly DiveSpec[] = [
  {
    name: "Güneşli Resif",
    topColor: "#0ea5e9",
    deepColor: "#1e3a8a",
    sandColor: "#d9b478",
    creatures: [
      [340, 210, "🐢", "Kaplumbağa"],
      [680, 290, "🐬", "Yunus"],
      [940, 420, "🐙", "Ahtapot"],
    ],
    relics: [
      [480, 646, "🦪"],
      [860, 648, "🏺"],
    ],
  },
  {
    name: "Yosun Kanyonu",
    topColor: "#0284c7",
    deepColor: "#172554",
    sandColor: "#b59264",
    creatures: [
      [310, 260, "🐠", "Mercan Balığı"],
      [620, 390, "🪼", "Denizanası"],
      [920, 280, "🐢", "Kaplumbağa"],
    ],
    relics: [
      [410, 648, "💎"],
      [740, 648, "🦪"],
      [1010, 646, "🏺"],
    ],
  },
  {
    name: "Yakamoz Mağarası",
    topColor: "#0369a1",
    deepColor: "#090d24",
    sandColor: "#8c735b",
    creatures: [
      [300, 350, "🪼", "Işıklı Denizanası"],
      [610, 480, "🐙", "Derin Ahtapot"],
      [880, 320, "🐋", "Mavi Balina"],
      [1020, 510, "🐬", "Yunus"],
    ],
    relics: [
      [440, 648, "💎"],
      [760, 648, "🏺"],
      [980, 648, "🦪"],
    ],
  },
];

export function createDive(diveIndex = 0, score = 0) {
  const idx = ((diveIndex % DIVES.length) + DIVES.length) % DIVES.length;
  const spec = DIVES[idx];
  return {
    diveIndex: idx,
    spec,
    score,
    x: 150,
    y: 190,
    vx: 0,
    vy: 0,
    facing: 1 as 1 | -1,
    beamAngle: 0,
    sonarPulse: 0,
    clawActive: false,
    clawReach: 0,
    carryingRelic: null as string | null,
    lastFoundLabel: "",
    labelTimer: 0,
    creatures: spec.creatures.map(([x, y, icon, name], id): SeaCreature => ({
      id,
      x,
      y,
      anchorX: x,
      anchorY: y,
      icon,
      name,
      scanned: false,
      glow: 0,
    })),
    relics: spec.relics.map(([x, y, icon], id): SunkenRelic => ({
      id,
      x,
      y,
      icon,
      collected: false,
    })),
    bubbles: Array.from({ length: 22 }, (_, i): Bubble => ({
      x: (i * 97 + 60) % OCEAN_W,
      y: (i * 63 + 40) % (OCEAN_H - 90),
      r: 2 + (i % 4) * 1.5,
      vy: 24 + (i % 3) * 12,
    })),
    won: false,
    time: 0,
  };
}

export type DiveWorld = ReturnType<typeof createDive>;

export function pulseSonar(world: DiveWorld): SubEvent[] {
  if (world.won) return [];
  world.sonarPulse = 1;
  const events: SubEvent[] = ["sonar"];
  for (const cr of world.creatures) {
    if (cr.scanned) continue;
    if (Math.hypot(cr.x - world.x, cr.y - world.y) < 205) {
      cr.scanned = true;
      cr.glow = 1;
      world.score += 85;
      world.lastFoundLabel = `${cr.icon} ${cr.name} keşfedildi!`;
      world.labelTimer = 2.2;
      events.push("scanned");
    }
  }
  return events;
}

export function triggerClaw(world: DiveWorld): SubEvent[] {
  if (world.won || world.clawActive) return [];
  world.clawActive = true;
  return ["claw"];
}

export function stepDive(
  world: DiveWorld,
  stickX: number,
  stickY: number,
  dt: number,
): SubEvent[] {
  const events: SubEvent[] = [];
  if (world.won || dt <= 0) return events;
  world.time += dt;
  world.sonarPulse = Math.max(0, world.sonarPulse - dt * 1.25);
  world.labelTimer = Math.max(0, world.labelTimer - dt);

  const targetVx = stickX * 210;
  const targetVy = stickY * 175;
  const ease = 1 - Math.exp(-5.5 * dt);
  world.vx += (targetVx - world.vx) * ease;
  world.vy += (targetVy - world.vy) * ease;
  if (Math.abs(stickX) > 0.1) world.facing = stickX > 0 ? 1 : -1;

  const targetBeam =
    Math.hypot(stickX, stickY) > 0.18
      ? Math.atan2(stickY, Math.abs(stickX) + 0.35) * 0.65
      : 0.1;
  world.beamAngle += (targetBeam - world.beamAngle) * Math.min(1, dt * 6);

  world.x = Math.max(64, Math.min(OCEAN_W - 64, world.x + world.vx * dt));
  world.y = Math.max(58, Math.min(OCEAN_H - 96, world.y + world.vy * dt));

  // Kıskaç uzanma ve geri çekilme
  if (world.clawActive) {
    if (!world.carryingRelic && world.clawReach < 92) {
      world.clawReach = Math.min(92, world.clawReach + dt * 210);
      const tipX = world.x;
      const tipY = world.y + 24 + world.clawReach;
      for (const rel of world.relics) {
        if (rel.collected) continue;
        if (Math.hypot(tipX - rel.x, tipY - rel.y) < 38) {
          rel.collected = true;
          world.carryingRelic = rel.icon;
          world.score += 110;
          world.lastFoundLabel = `${rel.icon} Hazine çıkarıldı!`;
          world.labelTimer = 2.2;
          events.push("salvaged");
          break;
        }
      }
      if (world.clawReach >= 92 && !world.carryingRelic) {
        world.carryingRelic = "";
      }
    } else {
      world.clawReach = Math.max(0, world.clawReach - dt * 230);
      if (world.clawReach === 0) {
        world.clawActive = false;
        world.carryingRelic = null;
      }
    }
  }

  // Deniz canlıları yüzüşü + fener konisiyle otomatik keşif
  const beamDirX = world.facing * Math.cos(world.beamAngle);
  const beamDirY = Math.sin(world.beamAngle);
  for (const cr of world.creatures) {
    cr.x = cr.anchorX + Math.sin(world.time * 1.1 + cr.id * 1.9) * 34;
    cr.y = cr.anchorY + Math.cos(world.time * 1.4 + cr.id * 1.3) * 18;
    cr.glow = Math.max(0, cr.glow - dt * 0.8);

    if (!cr.scanned) {
      const dx = cr.x - world.x;
      const dy = cr.y - world.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 175 && dist > 1) {
        const dot = (dx * beamDirX + dy * beamDirY) / dist;
        if (dot > 0.78 || dist < 68) {
          cr.scanned = true;
          cr.glow = 1;
          world.score += 85;
          world.lastFoundLabel = `${cr.icon} ${cr.name} keşfedildi!`;
          world.labelTimer = 2.2;
          events.push("scanned");
        }
      }
    }
  }

  // Deniz tabanındaki hazinelere çok yaklaşınca da otomatik kıskaç kolaylığı
  for (const rel of world.relics) {
    if (
      !rel.collected &&
      !world.clawActive &&
      Math.abs(world.x - rel.x) < 34 &&
      rel.y - world.y < 82
    ) {
      world.clawActive = true;
      events.push("claw");
    }
  }

  for (const b of world.bubbles) {
    b.y -= b.vy * dt;
    if (b.y < 12) {
      b.y = OCEAN_H - 80;
    }
  }

  if (
    !world.won &&
    world.creatures.every((c) => c.scanned) &&
    world.relics.every((r) => r.collected)
  ) {
    world.won = true;
    world.score += 170;
    events.push("diveClear");
  }

  return events;
}
