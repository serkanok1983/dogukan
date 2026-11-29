export type Material = "wood" | "ice" | "stone" | "barrel";
export type AmmoKind = "acorn" | "triple" | "pinecone";

export type Block = {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  material: Material;
  tilt: number;
};

export type FriendCage = {
  id: number;
  x: number;
  y: number;
  vy: number;
  icon: string;
  freed: boolean;
  lift: number;
};

export type ShotBall = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: AmmoKind;
  specialUsed: boolean;
  trail: { x: number; y: number }[];
};

export type Debris = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
};

export type SlingEvent =
  | "launch"
  | "split"
  | "slam"
  | "woodHit"
  | "iceHit"
  | "stoneHit"
  | "barrelPop"
  | "freed"
  | "stageClear"
  | "reload";

export const WORLD_W = 760;
export const WORLD_H = 420;
export const FLOOR_Y = 362;
export const SLING_X = 128;
export const SLING_Y = 296;
export const GRAVITY = 520;
export const MAX_PULL = 86;

type Blueprint = {
  name: string;
  sky: [string, string, string];
  hill: string;
  ammo: AmmoKind[];
  blocks: [x: number, y: number, w: number, h: number, mat: Material][];
  friends: [x: number, y: number, icon: string][];
};

export const CASTLES: readonly Blueprint[] = [
  {
    name: "Çam Kulesi",
    sky: ["#355c7d", "#c06c84", "#f8b195"],
    hill: "#5b8c5a",
    ammo: ["acorn", "triple", "pinecone", "acorn"],
    blocks: [
      [470, 302, 22, 60, "wood"],
      [546, 302, 22, 60, "wood"],
      [462, 282, 114, 20, "wood"],
      [486, 226, 20, 56, "ice"],
      [532, 226, 20, 56, "ice"],
      [478, 208, 82, 18, "wood"],
    ],
    friends: [
      [508, 338, "🦉"],
      [508, 258, "🐿️"],
    ],
  },
  {
    name: "Buz Köprüsü",
    sky: ["#243b55", "#4b79a1", "#b6e3e9"],
    hill: "#6d98a8",
    ammo: ["triple", "acorn", "pinecone", "triple"],
    blocks: [
      [430, 298, 22, 64, "ice"],
      [510, 298, 22, 64, "ice"],
      [590, 298, 22, 64, "ice"],
      [424, 278, 194, 20, "wood"],
      [510, 244, 34, 34, "barrel"],
      [456, 220, 20, 58, "ice"],
      [564, 220, 20, 58, "ice"],
      [448, 202, 144, 18, "ice"],
    ],
    friends: [
      [470, 338, "🐧"],
      [550, 338, "🦔"],
      [510, 180, "🦉"],
    ],
  },
  {
    name: "Kemerli Avlu",
    sky: ["#2c3e50", "#ca6f4e", "#fad390"],
    hill: "#7e8d54",
    ammo: ["pinecone", "triple", "acorn", "pinecone"],
    blocks: [
      [440, 296, 24, 66, "stone"],
      [528, 296, 24, 66, "wood"],
      [616, 296, 24, 66, "stone"],
      [434, 276, 108, 20, "stone"],
      [538, 276, 108, 20, "wood"],
      [484, 242, 34, 34, "barrel"],
      [574, 218, 22, 58, "ice"],
      [554, 200, 68, 18, "wood"],
    ],
    friends: [
      [484, 338, "🐿️"],
      [576, 338, "🐰"],
      [584, 178, "🦉"],
    ],
  },
  {
    name: "Rüzgâr Değirmeni",
    sky: ["#1f3c4d", "#51829b", "#f6d6ad"],
    hill: "#628b61",
    ammo: ["acorn", "triple", "pinecone", "triple", "acorn"],
    blocks: [
      [432, 298, 22, 64, "wood"],
      [500, 298, 22, 64, "ice"],
      [568, 298, 22, 64, "wood"],
      [636, 298, 22, 64, "stone"],
      [426, 278, 168, 20, "wood"],
      [564, 278, 98, 20, "stone"],
      [534, 244, 34, 34, "barrel"],
      [468, 222, 20, 56, "ice"],
      [602, 222, 22, 56, "wood"],
      [458, 204, 172, 18, "wood"],
    ],
    friends: [
      [466, 338, "🦔"],
      [602, 338, "🐿️"],
      [534, 182, "🦉"],
    ],
  },
  {
    name: "Altın Hisar",
    sky: ["#2b1e3e", "#8e4a69", "#f8c291"],
    hill: "#6f7d58",
    ammo: ["pinecone", "triple", "pinecone", "acorn", "triple"],
    blocks: [
      [418, 296, 24, 66, "stone"],
      [492, 296, 22, 66, "wood"],
      [566, 296, 22, 66, "ice"],
      [640, 296, 24, 66, "stone"],
      [414, 276, 104, 20, "stone"],
      [518, 276, 150, 20, "wood"],
      [466, 242, 34, 34, "barrel"],
      [604, 242, 34, 34, "barrel"],
      [516, 216, 22, 60, "ice"],
      [566, 216, 22, 60, "ice"],
      [506, 198, 92, 18, "stone"],
    ],
    friends: [
      [456, 338, "🦉"],
      [530, 338, "🐰"],
      [604, 338, "🐿️"],
      [552, 176, "🦔"],
    ],
  },
];

function hpFor(mat: Material): number {
  if (mat === "ice") return 1;
  if (mat === "barrel") return 1;
  if (mat === "wood") return 2;
  return 3;
}

export function createCastle(stageIndex = 0, score = 0) {
  const idx = ((stageIndex % CASTLES.length) + CASTLES.length) % CASTLES.length;
  const spec = CASTLES[idx];
  const blocks: Block[] = spec.blocks.map(([x, y, w, h, material], id) => {
    const hp = hpFor(material);
    return { id, x, y, w, h, vx: 0, vy: 0, hp, maxHp: hp, material, tilt: 0 };
  });
  const friends: FriendCage[] = spec.friends.map(([x, y, icon], id) => ({
    id,
    x,
    y,
    vy: 0,
    icon,
    freed: false,
    lift: 0,
  }));
  return {
    stageIndex: idx,
    spec,
    score,
    angle: 0.56,
    power: 0.78,
    pullX: 0,
    pullY: 0,
    aiming: false,
    queue: [...spec.ammo],
    shots: [] as ShotBall[],
    blocks,
    friends,
    debris: [] as Debris[],
    settleTimer: 0,
    stageWon: false,
    time: 0,
    shake: 0,
  };
}

export type CastleWorld = ReturnType<typeof createCastle>;

export function launchVelocity(world: CastleWorld): { vx: number; vy: number } {
  if (world.aiming && Math.hypot(world.pullX, world.pullY) > 10) {
    return {
      vx: -world.pullX * 7.8,
      vy: -world.pullY * 7.8,
    };
  }
  const speed = 360 + world.power * 340;
  return {
    vx: Math.cos(world.angle) * speed,
    vy: -Math.sin(world.angle) * speed,
  };
}

export function previewTrajectory(world: CastleWorld, steps = 16): { x: number; y: number }[] {
  const { vx, vy } = launchVelocity(world);
  const startX = world.aiming ? SLING_X + world.pullX : SLING_X;
  const startY = world.aiming ? SLING_Y + world.pullY : SLING_Y;
  const pts: { x: number; y: number }[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i * 0.065;
    const x = startX + vx * t;
    const y = startY + vy * t + 0.5 * GRAVITY * t * t;
    if (y > FLOOR_Y || x > WORLD_W) break;
    pts.push({ x, y });
  }
  return pts;
}

export function setAimPull(world: CastleWorld, dx: number, dy: number) {
  const len = Math.hypot(dx, dy);
  const scale = len > MAX_PULL ? MAX_PULL / len : 1;
  world.pullX = Math.min(20, dx * scale);
  world.pullY = Math.max(-MAX_PULL, Math.min(MAX_PULL * 0.72, dy * scale));
  world.aiming = true;
  const { vx, vy } = launchVelocity(world);
  if (vx > 20) {
    world.angle = Math.max(0.18, Math.min(1.22, Math.atan2(-vy, vx)));
    world.power = Math.max(0.35, Math.min(1, Math.hypot(vx, vy) / 700));
  }
}

export function nudgeAim(world: CastleWorld, dAngle: number, dPower = 0) {
  world.aiming = false;
  world.pullX = 0;
  world.pullY = 0;
  world.angle = Math.max(0.18, Math.min(1.22, world.angle + dAngle));
  world.power = Math.max(0.35, Math.min(1, world.power + dPower));
}

function addDebris(world: CastleWorld, x: number, y: number, mat: Material, count = 9) {
  const color =
    mat === "ice"
      ? "#bae6fd"
      : mat === "stone"
        ? "#94a3b8"
        : mat === "barrel"
          ? "#fde047"
          : "#d99b52";
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + world.time;
    const spd = 70 + (i % 4) * 45;
    world.debris.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 90,
      size: 4 + (i % 3) * 2,
      color,
      life: 0.55 + (i % 3) * 0.14,
    });
  }
}

export function fireOrSpecial(world: CastleWorld): SlingEvent[] {
  if (world.stageWon) return [];
  // Havada mermi varsa özel gücünü etkinleştirir.
  const lead = world.shots.find((s) => !s.specialUsed && s.kind !== "acorn");
  if (lead) {
    lead.specialUsed = true;
    if (lead.kind === "triple") {
      for (const offset of [-115, 115]) {
        world.shots.push({
          x: lead.x,
          y: lead.y,
          vx: lead.vx * 0.96,
          vy: lead.vy + offset,
          r: 11,
          kind: "triple",
          specialUsed: true,
          trail: [],
        });
      }
      return ["split"];
    }
    if (lead.kind === "pinecone") {
      lead.vx *= 0.45;
      lead.vy = Math.max(lead.vy + 420, 480);
      world.shake = Math.max(world.shake, 0.18);
      return ["slam"];
    }
  }

  if (world.shots.length > 0) return [];
  if (world.queue.length === 0) {
    world.queue = [...world.spec.ammo];
    return ["reload"];
  }
  const kind = world.queue.shift()!;
  const { vx, vy } = launchVelocity(world);
  const sx = world.aiming ? SLING_X + world.pullX : SLING_X;
  const sy = world.aiming ? SLING_Y + world.pullY : SLING_Y;
  world.aiming = false;
  world.pullX = 0;
  world.pullY = 0;
  world.shots.push({
    x: sx,
    y: sy,
    vx,
    vy,
    r: kind === "pinecone" ? 16 : 14,
    kind,
    specialUsed: false,
    trail: [],
  });
  world.settleTimer = 0;
  return ["launch"];
}

function explodeBarrel(world: CastleWorld, cx: number, cy: number, events: SlingEvent[]) {
  events.push("barrelPop");
  world.shake = Math.max(world.shake, 0.35);
  addDebris(world, cx, cy, "barrel", 16);
  for (const other of world.blocks) {
    if (other.hp <= 0) continue;
    const ox = other.x + other.w / 2;
    const oy = other.y + other.h / 2;
    const dist = Math.hypot(ox - cx, oy - cy);
    if (dist < 118) {
      other.hp = Math.max(0, other.hp - 2);
      other.vx += ((ox - cx) / Math.max(12, dist)) * 180;
      other.vy -= 140;
      if (other.hp === 0) {
        world.score += 45;
        addDebris(world, ox, oy, other.material, 8);
      }
    }
  }
  for (const f of world.friends) {
    if (!f.freed && Math.hypot(f.x - cx, f.y - cy) < 120) {
      f.freed = true;
      world.score += 120;
      events.push("freed");
    }
  }
}

export function stepCastle(world: CastleWorld, dt: number): SlingEvent[] {
  const events: SlingEvent[] = [];
  if (dt <= 0) return events;
  world.time += dt;
  world.shake = Math.max(0, world.shake - dt);

  for (let i = world.shots.length - 1; i >= 0; i--) {
    const s = world.shots[i];
    s.trail.push({ x: s.x, y: s.y });
    if (s.trail.length > 14) s.trail.shift();

    s.vy += GRAVITY * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    if (s.y + s.r >= FLOOR_Y) {
      s.y = FLOOR_Y - s.r;
      s.vy = -Math.abs(s.vy) * 0.42;
      s.vx *= 0.72;
      if (Math.hypot(s.vx, s.vy) < 42) {
        world.shots.splice(i, 1);
        continue;
      }
    }

    if (s.x > WORLD_W + 40 || s.x < -40) {
      world.shots.splice(i, 1);
      continue;
    }

    // Kafesteki dostlara temas
    for (const f of world.friends) {
      if (f.freed) continue;
      if (Math.hypot(s.x - f.x, s.y - f.y) < s.r + 22) {
        f.freed = true;
        world.score += 120;
        addDebris(world, f.x, f.y, "wood", 8);
        events.push("freed");
      }
    }

    // Blok çarpışması
    for (const b of world.blocks) {
      if (b.hp <= 0) continue;
      const nearX = Math.max(b.x, Math.min(s.x, b.x + b.w));
      const nearY = Math.max(b.y, Math.min(s.y, b.y + b.h));
      const dx = s.x - nearX;
      const dy = s.y - nearY;
      const dist = Math.hypot(dx, dy);
      if (dist >= s.r) continue;

      const speed = Math.hypot(s.vx, s.vy);
      const power =
        s.kind === "pinecone" && s.specialUsed
          ? 3
          : s.kind === "triple" && b.material === "ice"
            ? 2
            : speed > 290
              ? 2
              : 1;
      b.hp = Math.max(0, b.hp - power);
      b.vx += s.vx * 0.28;
      b.vy += Math.min(0, s.vy * 0.18);
      world.shake = Math.max(world.shake, 0.14);

      if (b.material === "barrel") {
        b.hp = 0;
        explodeBarrel(world, b.x + b.w / 2, b.y + b.h / 2, events);
      } else {
        events.push(
          b.material === "ice"
            ? "iceHit"
            : b.material === "stone"
              ? "stoneHit"
              : "woodHit",
        );
        addDebris(world, nearX, nearY, b.material, b.hp === 0 ? 10 : 4);
      }

      if (b.hp === 0) {
        world.score += b.material === "stone" ? 50 : 35;
      } else {
        world.score += 10;
      }

      // Sekme veya delip geçme
      if (b.hp > 0 || b.material === "stone") {
        if (Math.abs(dx) > Math.abs(dy)) s.vx *= -0.48;
        else s.vy *= -0.48;
        const nx = dist > 0.001 ? dx / dist : 0;
        const ny = dist > 0.001 ? dy / dist : -1;
        s.x = nearX + nx * (s.r + 1);
        s.y = nearY + ny * (s.r + 1);
      } else {
        s.vx *= 0.72;
        s.vy *= 0.72;
      }
      break;
    }
  }

  // Blok yerçekimi ve üstten çökme fiziği
  const aliveBlocks = world.blocks.filter((b) => b.hp > 0);
  aliveBlocks.sort((a, b) => b.y - a.y);
  for (const b of aliveBlocks) {
    let supportY = FLOOR_Y;
    for (const below of aliveBlocks) {
      if (below === b) continue;
      const overlapX =
        Math.min(b.x + b.w, below.x + below.w) - Math.max(b.x, below.x);
      if (overlapX > 6 && below.y >= b.y + b.h - 6) {
        supportY = Math.min(supportY, below.y);
      }
    }
    const bottom = b.y + b.h;
    if (bottom < supportY - 1 || Math.abs(b.vx) > 2) {
      b.vy += GRAVITY * 0.85 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= Math.exp(-3.5 * dt);
      b.tilt = Math.max(-0.22, Math.min(0.22, b.vx * 0.0015));
      if (b.y + b.h >= supportY) {
        const impact = b.vy;
        b.y = supportY - b.h;
        b.vy = 0;
        b.tilt *= 0.3;
        if (impact > 210) {
          b.hp = Math.max(0, b.hp - 1);
          addDebris(world, b.x + b.w / 2, b.y + b.h, b.material, 6);
          if (b.material === "barrel" && b.hp === 0) {
            explodeBarrel(world, b.x + b.w / 2, b.y + b.h / 2, events);
          } else if (b.hp === 0) {
            world.score += 30;
          }
        }
      }
    } else {
      b.y = supportY - b.h;
      b.vy = 0;
      b.tilt *= 0.8;
    }

    // Düşen blok kafesi kırar
    if (Math.hypot(b.vx, b.vy) > 95) {
      for (const f of world.friends) {
        if (
          !f.freed &&
          f.x > b.x - 16 &&
          f.x < b.x + b.w + 16 &&
          Math.abs(f.y - (b.y + b.h)) < 26
        ) {
          f.freed = true;
          world.score += 120;
          events.push("freed");
        }
      }
    }
  }
  world.blocks = world.blocks.filter((b) => b.hp > 0);

  // Kafeslerin destek kontrolü: altındaki blok kırılınca kafes yere inip açılır
  for (const f of world.friends) {
    if (f.freed) {
      f.lift = Math.min(90, f.lift + dt * 65);
      continue;
    }
    let supportY = FLOOR_Y;
    for (const b of world.blocks) {
      if (f.x >= b.x - 10 && f.x <= b.x + b.w + 10 && b.y >= f.y + 12) {
        supportY = Math.min(supportY, b.y);
      }
    }
    const targetY = supportY - 24;
    if (f.y < targetY - 2) {
      f.vy += GRAVITY * 0.8 * dt;
      f.y += f.vy * dt;
      if (f.y >= targetY) {
        const dropSpeed = f.vy;
        f.y = targetY;
        f.vy = 0;
        if (dropSpeed > 135) {
          f.freed = true;
          world.score += 120;
          addDebris(world, f.x, f.y, "wood", 7);
          events.push("freed");
        }
      }
    }
  }

  for (const d of world.debris) {
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += 380 * dt;
    d.life -= dt;
  }
  world.debris = world.debris.filter((d) => d.life > 0);

  if (!world.stageWon && world.friends.every((f) => f.freed)) {
    world.stageWon = true;
    world.score += 150 + world.queue.length * 40;
    events.push("stageClear");
  } else if (
    !world.stageWon &&
    world.shots.length === 0 &&
    world.queue.length === 0
  ) {
    // Çocuk takılmasın: mermiler biterse taze kese otomatik yenilenir
    world.settleTimer += dt;
    if (world.settleTimer > 0.75) {
      world.settleTimer = 0;
      world.queue = [...world.spec.ammo];
      events.push("reload");
    }
  }

  return events;
}
