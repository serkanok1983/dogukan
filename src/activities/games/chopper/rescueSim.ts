export type IslandLedge = {
  x: number;
  y: number;
  w: number;
  helipad?: boolean;
};

export type StrandedAnimal = {
  id: number;
  x: number;
  y: number;
  icon: string;
  state: "waiting" | "aboard" | "safe";
};

export type SmokeSpot = {
  id: number;
  x: number;
  y: number;
  heat: number;
};

export type WaterDrop = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
};

export type ChopperEvent =
  | "scoop"
  | "splash"
  | "doused"
  | "ropeToggle"
  | "pickup"
  | "deliver"
  | "zoneClear";

export const SKY_W = 920;
export const SKY_H = 440;
export const SEA_Y = 384;
export const MAX_CABIN = 2;

type ZoneSpec = {
  name: string;
  sky: [string, string, string];
  sea: string;
  rock: string;
  ledges: IslandLedge[];
  animals: [x: number, y: number, icon: string][];
  smokes: [x: number, y: number][];
};

export const RESCUE_ZONES: readonly ZoneSpec[] = [
  {
    name: "Mercan Adaları",
    sky: ["#1d4e89", "#5aa9e6", "#d8f3dc"],
    sea: "#0284c7",
    rock: "#b08968",
    ledges: [
      { x: 48, y: 292, w: 138, helipad: true },
      { x: 380, y: 310, w: 150 },
      { x: 676, y: 266, w: 168 },
    ],
    animals: [
      [432, 310, "🦊"],
      [748, 266, "🐐"],
    ],
    smokes: [[485, 310]],
  },
  {
    name: "Çam Yamaçları",
    sky: ["#264653", "#2a9d8f", "#e9c46a"],
    sea: "#0369a1",
    rock: "#7f5539",
    ledges: [
      { x: 44, y: 300, w: 136, helipad: true },
      { x: 320, y: 248, w: 144 },
      { x: 560, y: 320, w: 136 },
      { x: 744, y: 232, w: 138 },
    ],
    animals: [
      [370, 248, "🐿️"],
      [615, 320, "🦔"],
      [805, 232, "🐐"],
    ],
    smokes: [
      [422, 248],
      [780, 232],
    ],
  },
  {
    name: "Buzul Koyu",
    sky: ["#1e3a5f", "#5c9ead", "#e0fbfc"],
    sea: "#075985",
    rock: "#94a3b8",
    ledges: [
      { x: 46, y: 296, w: 140, helipad: true },
      { x: 336, y: 316, w: 148 },
      { x: 566, y: 254, w: 144 },
      { x: 752, y: 298, w: 134 },
    ],
    animals: [
      [392, 316, "🐧"],
      [626, 254, "🐻‍❄️"],
      [812, 298, "🐧"],
    ],
    smokes: [
      [444, 316],
      [664, 254],
    ],
  },
  {
    name: "Volkan Feneri",
    sky: ["#2b2d42", "#bc4749", "#f4a261"],
    sea: "#0c4a6e",
    rock: "#6c584c",
    ledges: [
      { x: 44, y: 298, w: 140, helipad: true },
      { x: 304, y: 278, w: 140 },
      { x: 528, y: 224, w: 148 },
      { x: 738, y: 288, w: 142 },
    ],
    animals: [
      [352, 278, "🦊"],
      [584, 224, "🐐"],
      [796, 288, "🦔"],
    ],
    smokes: [
      [398, 278],
      [632, 224],
      [836, 288],
    ],
  },
];

export function createRescueZone(zoneIndex = 0, score = 0) {
  const idx = ((zoneIndex % RESCUE_ZONES.length) + RESCUE_ZONES.length) % RESCUE_ZONES.length;
  const spec = RESCUE_ZONES[idx];
  const pad = spec.ledges[0];
  return {
    zoneIndex: idx,
    spec,
    score,
    x: pad.x + pad.w / 2,
    y: pad.y - 46,
    vx: 0,
    vy: 0,
    facing: 1 as 1 | -1,
    tilt: 0,
    ropeOut: false,
    ropeLen: 18,
    ropeAngle: 0,
    ropeVel: 0,
    waterTank: 1,
    aboard: 0,
    animals: spec.animals.map(([x, y, icon], id): StrandedAnimal => ({
      id,
      x,
      y,
      icon,
      state: "waiting",
    })),
    smokes: spec.smokes.map(([x, y], id): SmokeSpot => ({
      id,
      x,
      y,
      heat: 1,
    })),
    drops: [] as WaterDrop[],
    won: false,
    time: 0,
  };
}

export type RescueWorld = ReturnType<typeof createRescueZone>;

export function toggleRope(world: RescueWorld): ChopperEvent[] {
  if (world.won) return [];
  world.ropeOut = !world.ropeOut;
  return ["ropeToggle"];
}

export function releaseWater(world: RescueWorld): ChopperEvent[] {
  if (world.won) return [];
  if (world.waterTank <= 0.08) return [];
  world.waterTank = Math.max(0, world.waterTank - 0.34);
  for (let i = 0; i < 11; i++) {
    world.drops.push({
      x: world.x + (i - 5) * 4,
      y: world.y + 24,
      vx: world.vx * 0.4 + (i - 5) * 16,
      vy: 140 + (i % 3) * 35,
      life: 0.95,
    });
  }
  return ["splash"];
}

export function stepChopper(
  world: RescueWorld,
  stickX: number,
  stickY: number,
  dt: number,
): ChopperEvent[] {
  const events: ChopperEvent[] = [];
  if (world.won || dt <= 0) return events;
  world.time += dt;

  const targetVx = stickX * 235;
  const targetVy = stickY * 185;
  const accel = 1 - Math.exp(-6.5 * dt);
  world.vx += (targetVx - world.vx) * accel;
  world.vy += (targetVy - world.vy) * accel;
  if (Math.abs(stickX) > 0.12) world.facing = stickX > 0 ? 1 : -1;
  world.tilt = Math.max(-0.24, Math.min(0.24, world.vx * 0.00095));

  world.x = Math.max(46, Math.min(SKY_W - 46, world.x + world.vx * dt));
  world.y = Math.max(44, Math.min(SEA_Y - 26, world.y + world.vy * dt));

  // Kaya adaların üst yüzeyine yumuşak iniş desteği
  for (const ledge of world.spec.ledges) {
    if (
      world.x > ledge.x - 12 &&
      world.x < ledge.x + ledge.w + 12 &&
      world.y + 22 > ledge.y &&
      world.y - 16 < ledge.y + 20
    ) {
      world.y = ledge.y - 22;
      if (world.vy > 0) world.vy = 0;
    }
  }

  // Deniz yüzeyine alçalınca su deposu otomatik dolar
  const overIsland = world.spec.ledges.some(
    (l) => world.x >= l.x - 10 && world.x <= l.x + l.w + 10,
  );
  if (!overIsland && world.y > SEA_Y - 76 && world.waterTank < 1) {
    const before = world.waterTank;
    world.waterTank = Math.min(1, world.waterTank + dt * 0.95);
    if (before < 0.98 && world.waterTank >= 0.98) {
      events.push("scoop");
    }
  }

  // Halat sarkaç fiziği
  const targetLen = world.ropeOut ? 78 : 16;
  world.ropeLen += (targetLen - world.ropeLen) * Math.min(1, dt * 6.5);
  const swayForce = -world.vx * 0.0022 - Math.sin(world.ropeAngle) * 7.5;
  world.ropeVel = (world.ropeVel + swayForce * dt) * Math.exp(-3.2 * dt);
  world.ropeAngle = Math.max(-0.55, Math.min(0.55, world.ropeAngle + world.ropeVel));

  const hookX = world.x + Math.sin(world.ropeAngle) * world.ropeLen;
  const hookY = world.y + 18 + Math.cos(world.ropeAngle) * world.ropeLen;

  // Halatla ya da adaya inerek yavru hayvanları alma
  if (world.aboard < MAX_CABIN) {
    for (const a of world.animals) {
      if (a.state !== "waiting") continue;
      // Yanında tütmekte olan kıvılcım varsa önce suyla söndürmek daha güvenli ama yakın temasta yine kurtarılır
      const catchDist =
        Math.min(
          Math.hypot(hookX - a.x, hookY - (a.y - 12)),
          Math.hypot(world.x - a.x, world.y + 18 - (a.y - 12)),
        );
      if (catchDist < 34) {
        a.state = "aboard";
        world.aboard += 1;
        world.score += 80;
        events.push("pickup");
        if (world.aboard >= MAX_CABIN) break;
      }
    }
  }

  // Helikopter pistine ("H") iniş veya halatla indirme
  const pad = world.spec.ledges[0];
  const overPad =
    world.x >= pad.x &&
    world.x <= pad.x + pad.w &&
    (world.y + 28 >= pad.y - 18 || hookY >= pad.y - 14);
  if (overPad && world.aboard > 0) {
    let deliveredNow = 0;
    for (const a of world.animals) {
      if (a.state === "aboard") {
        a.state = "safe";
        a.x = pad.x + 28 + (a.id * 26) % (pad.w - 48);
        a.y = pad.y;
        deliveredNow += 1;
      }
    }
    world.aboard = 0;
    world.ropeOut = false;
    world.score += deliveredNow * 110;
    events.push("deliver");
  }

  // Su damlaları ve kıvılcım söndürme
  for (const d of world.drops) {
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += 280 * dt;
    d.life -= dt;
    for (const sm of world.smokes) {
      if (sm.heat <= 0) continue;
      if (Math.hypot(d.x - sm.x, d.y - (sm.y - 14)) < 34) {
        sm.heat = Math.max(0, sm.heat - 0.24);
        d.life = 0;
        if (sm.heat === 0) {
          world.score += 95;
          events.push("doused");
        }
      }
    }
  }
  world.drops = world.drops.filter((d) => d.life > 0 && d.y < SEA_Y + 8);

  if (
    !world.won &&
    world.animals.every((a) => a.state === "safe") &&
    world.smokes.every((s) => s.heat <= 0)
  ) {
    world.won = true;
    world.score += 160;
    events.push("zoneClear");
  }

  return events;
}
