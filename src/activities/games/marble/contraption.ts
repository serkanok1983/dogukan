export type Ramp = {
  id: number;
  x: number;
  y: number;
  halfLen: number;
  angles: [number, number];
  state: 0 | 1;
  rotatable: boolean;
  hitGlow: number;
};

export type ChimeBell = {
  id: number;
  x: number;
  y: number;
  r: number;
  note: number;
  lit: boolean;
  glow: number;
};

export type Marble = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  trail: { x: number; y: number }[];
};

export type MarbleEvent =
  | "drop"
  | "flip"
  | "select"
  | "woodTap"
  | "chime0"
  | "chime1"
  | "chime2"
  | "chime3"
  | "goal"
  | "stageClear";

export const BOARD_W = 680;
export const BOARD_H = 520;
const MARBLE_GRAVITY = 470;
const MARBLE_COLORS = ["#38bdf8", "#fb7185", "#34d399", "#fbbf24", "#c084fc"];

type StageSpec = {
  name: string;
  dropX: number;
  goalX: number;
  quota: number;
  ramps: [
    x: number,
    y: number,
    halfLen: number,
    a0: number,
    a1: number,
    initial: 0 | 1,
    rotatable: boolean,
  ][];
  chimes: [x: number, y: number, note: number][];
};

export const MARBLE_STAGES: readonly StageSpec[] = [
  {
    name: "Pirinç Çanlar",
    dropX: 220,
    goalX: 178,
    quota: 3,
    ramps: [
      [230, 145, 92, -0.28, 0.28, 0, true],
      [405, 272, 98, -0.3, 0.3, 0, false],
    ],
    chimes: [
      [330, 192, 0],
      [255, 338, 2],
    ],
  },
  {
    name: "Su Değirmeni",
    dropX: 460,
    goalX: 502,
    quota: 3,
    ramps: [
      [450, 145, 92, 0.28, -0.28, 0, true],
      [275, 272, 98, 0.3, -0.3, 0, false],
    ],
    chimes: [
      [350, 192, 1],
      [425, 338, 3],
    ],
  },
  {
    name: "İkiz Oluk",
    dropX: 230,
    goalX: 435,
    quota: 3,
    ramps: [
      [240, 132, 88, -0.28, 0.28, 0, true],
      [410, 244, 92, 0.28, -0.28, 0, true],
      [270, 354, 94, 0.28, -0.28, 0, false],
    ],
    chimes: [
      [338, 178, 0],
      [295, 294, 2],
      [392, 408, 3],
    ],
  },
  {
    name: "Gökkuşağı Köprüsü",
    dropX: 450,
    goalX: 245,
    quota: 4,
    ramps: [
      [440, 132, 88, 0.28, -0.28, 0, true],
      [270, 244, 92, -0.28, 0.28, 0, true],
      [410, 354, 94, 0.28, -0.28, 1, true],
    ],
    chimes: [
      [342, 178, 0],
      [385, 294, 1],
      [288, 408, 3],
    ],
  },
  {
    name: "Büyük Orkestra",
    dropX: 225,
    goalX: 440,
    quota: 4,
    ramps: [
      [235, 128, 88, -0.28, 0.28, 0, true],
      [405, 238, 92, 0.28, -0.28, 0, true],
      [265, 348, 94, -0.28, 0.28, 0, true],
    ],
    chimes: [
      [332, 174, 0],
      [290, 288, 1],
      [380, 402, 2],
      [425, 438, 3],
    ],
  },
];

export function createContraption(stageIndex = 0, score = 0) {
  const idx =
    ((stageIndex % MARBLE_STAGES.length) + MARBLE_STAGES.length) %
    MARBLE_STAGES.length;
  const spec = MARBLE_STAGES[idx];
  const ramps: Ramp[] = spec.ramps.map(
    ([x, y, halfLen, a0, a1, state, rotatable], id) => ({
      id,
      x,
      y,
      halfLen,
      angles: [a0, a1],
      state,
      rotatable,
      hitGlow: 0,
    }),
  );
  const firstRot = ramps.findIndex((r) => r.rotatable);
  return {
    stageIndex: idx,
    spec,
    score,
    selectedRamp: firstRot >= 0 ? firstRot : 0,
    ramps,
    chimes: spec.chimes.map(([x, y, note], id): ChimeBell => ({
      id,
      x,
      y,
      r: 17,
      note,
      lit: false,
      glow: 0,
    })),
    marbles: [] as Marble[],
    burstLeft: 0,
    burstDelay: 0,
    colorSeq: 0,
    caught: 0,
    won: false,
    time: 0,
  };
}

export type ContraptionWorld = ReturnType<typeof createContraption>;

export function selectNextRamp(world: ContraptionWorld): MarbleEvent[] {
  const rotIndices = world.ramps
    .map((r, i) => (r.rotatable ? i : -1))
    .filter((i) => i >= 0);
  if (!rotIndices.length) return [];
  const pos = rotIndices.indexOf(world.selectedRamp);
  world.selectedRamp = rotIndices[(pos + 1) % rotIndices.length];
  return ["select"];
}

export function flipSelectedRamp(world: ContraptionWorld): MarbleEvent[] {
  const r = world.ramps[world.selectedRamp];
  if (!r || !r.rotatable || world.won) return [];
  r.state = r.state === 0 ? 1 : 0;
  r.hitGlow = 0.6;
  return ["flip"];
}

export function flipRampAt(
  world: ContraptionWorld,
  x: number,
  y: number,
): MarbleEvent[] {
  if (world.won) return [];
  let best: Ramp | undefined;
  let bestDist = 66;
  for (const r of world.ramps) {
    if (!r.rotatable) continue;
    const d = Math.hypot(r.x - x, r.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = r;
    }
  }
  if (!best) return [];
  world.selectedRamp = best.id;
  best.state = best.state === 0 ? 1 : 0;
  best.hitGlow = 0.6;
  return ["flip"];
}

function spawnOneMarble(world: ContraptionWorld) {
  const color = MARBLE_COLORS[world.colorSeq % MARBLE_COLORS.length];
  world.colorSeq += 1;
  world.marbles.push({
    x: world.spec.dropX + ((world.colorSeq % 3) - 1) * 3,
    y: 52,
    vx: 0,
    vy: 25,
    r: 11,
    color,
    trail: [],
  });
}

export function releaseMarbleStream(world: ContraptionWorld): MarbleEvent[] {
  if (world.won || world.marbles.length >= 6) return [];
  spawnOneMarble(world);
  world.burstLeft = 4;
  world.burstDelay = 0.28;
  return ["drop"];
}

export function rampAngle(r: Ramp): number {
  return r.angles[r.state];
}

export function stepContraption(
  world: ContraptionWorld,
  dt: number,
): MarbleEvent[] {
  const events: MarbleEvent[] = [];
  if (dt <= 0) return events;
  world.time += dt;

  if (world.burstLeft > 0) {
    world.burstDelay -= dt;
    if (world.burstDelay <= 0) {
      world.burstLeft -= 1;
      world.burstDelay = 0.28;
      if (world.marbles.length < 7) {
        spawnOneMarble(world);
        events.push("drop");
      }
    }
  }

  for (const r of world.ramps) r.hitGlow = Math.max(0, r.hitGlow - dt * 2.2);
  for (const ch of world.chimes) ch.glow = Math.max(0, ch.glow - dt * 2);

  const subSteps = 3;
  const subDt = dt / subSteps;

  for (let s = 0; s < subSteps; s++) {
    for (let i = world.marbles.length - 1; i >= 0; i--) {
      const m = world.marbles[i];
      if (s === 0) {
        m.trail.push({ x: m.x, y: m.y });
        if (m.trail.length > 9) m.trail.shift();
      }
      m.vy += MARBLE_GRAVITY * subDt;
      m.x += m.vx * subDt;
      m.y += m.vy * subDt;

      if (m.x < 24 + m.r) {
        m.x = 24 + m.r;
        m.vx = Math.abs(m.vx) * 0.65;
      } else if (m.x > BOARD_W - 24 - m.r) {
        m.x = BOARD_W - 24 - m.r;
        m.vx = -Math.abs(m.vx) * 0.65;
      }

      // Rampalarla çarpışma ve eğik düzlemde yuvarlanma
      for (const r of world.ramps) {
        const a = rampAngle(r);
        const ux = Math.cos(a);
        const uy = Math.sin(a);
        const rx = m.x - r.x;
        const ry = m.y - r.y;
        const along = Math.max(-r.halfLen, Math.min(r.halfLen, rx * ux + ry * uy));
        const cx = r.x + ux * along;
        const cy = r.y + uy * along;
        const dx = m.x - cx;
        const dy = m.y - cy;
        const dist = Math.hypot(dx, dy);
        const thickness = 7;
        if (dist < m.r + thickness && dist > 0.0001) {
          const nx = dx / dist;
          const ny = dy / dist;
          m.x = cx + nx * (m.r + thickness + 0.3);
          m.y = cy + ny * (m.r + thickness + 0.3);
          const vn = m.vx * nx + m.vy * ny;
          if (vn < 0) {
            if (vn < -65 && r.hitGlow <= 0.05) {
              events.push("woodTap");
            }
            r.hitGlow = Math.max(r.hitGlow, 0.45);
            const bounce = vn < -70 ? 0.12 : 0;
            m.vx -= (1 + bounce) * vn * nx;
            m.vy -= (1 + bounce) * vn * ny;
            // Gerçek yuvarlanma sönümü (yerçekimi teğet bileşeni doğal olarak hızlandırır)
            m.vx *= 1 - 0.9 * subDt;
          }
        }
      }

      // Asılı müzikli çanlar: bilye içinden/yanından geçerken melodiyi çalar, akışı bozmaz
      for (const ch of world.chimes) {
        const dist = Math.hypot(m.x - ch.x, m.y - ch.y);
        if (dist < m.r + ch.r + 6 && ch.glow <= 0.15) {
          if (!ch.lit) {
            ch.lit = true;
            world.score += 55;
          } else {
            world.score += 15;
          }
          ch.glow = 1;
          events.push((`chime${ch.note % 4}`) as MarbleEvent);
        }
      }

      // Altın hedef huni (y >= 462)
      if (
        m.y >= BOARD_H - 58 &&
        Math.abs(m.x - world.spec.goalX) < 58
      ) {
        world.marbles.splice(i, 1);
        world.caught += 1;
        world.score += 90;
        events.push("goal");
        if (!world.won && world.caught >= world.spec.quota) {
          world.won = true;
          const allChimes = world.chimes.every((c) => c.lit);
          world.score += 140 + (allChimes ? 100 : 0);
          events.push("stageClear");
        }
        continue;
      }

      if (m.y > BOARD_H + 30) {
        world.marbles.splice(i, 1);
      }
    }
  }

  return events;
}
