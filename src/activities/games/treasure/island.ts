export const finds = [
  {
    x: 0,
    z: -8,
    hint: "Üç pembe kabuğun yanında kaz.",
    name: "Sedef düğme",
    mark: "shell",
  },
  {
    x: 10,
    z: -6,
    hint: "Kırmızı yelkenli kayığın burnunu bul.",
    name: "Mercan toka",
    mark: "boat",
  },
  {
    x: 9,
    z: 8,
    hint: "Taş kemerin altındaki kumda kaz.",
    name: "Bakır anahtar",
    mark: "arch",
  },
  {
    x: -1,
    z: 14,
    hint: "Güneş saatinin güneyine git.",
    name: "Güneş mührü",
    mark: "dial",
  },
  {
    x: -10,
    z: 8,
    hint: "İki uzun palmiyenin arasına gir.",
    name: "Yeşim boncuk",
    mark: "palms",
  },
  {
    x: -5,
    z: -4.4,
    hint: "Asma köprünün güney ucunda kaz.",
    name: "Gümüş çapa",
    mark: "bridge",
  },
  {
    x: -11.3,
    z: -5,
    hint: "Çarkın yanındaki kumu incele.",
    name: "Altın dişli",
    mark: "wheel",
  },
  {
    x: 5,
    z: 14,
    hint: "Fenerin kapısının önünde kaz.",
    name: "Kaptanın pusulası",
    mark: "tower",
  },
  {
    x: 10.3,
    z: 9.5,
    hint: "Dört bakır boruyu bul. En kısa borunun önünde kaz.",
    name: "Rüzgâr burgusu",
    mark: "harp",
  },
  {
    x: -12,
    z: -8.3,
    hint: "Köprüden güneye geç. İki üçgen yelkenin arasındaki kumu kaz.",
    name: "Yıldız haritası",
    mark: "sextant",
  },
] as const;

export const piles = [
  { x: -6.4, z: 1.4, r: 0.86 },
  { x: 3.7, z: 1.7, r: 0.8 },
  { x: 4.2, z: 3.3, r: 0.86 },
  { x: 3.9, z: 4.8, r: 0.76 },
];
export const palms = [
  [-12, 8.4, 3.7],
  [-8.2, 8.7, 4.5],
  [7, -11, 3.6],
  [11, -9, 3.1],
  [-9, -11, 3.2],
  [-12.1, -0.8, 3.5],
  [2, 16.2, 3.1],
  [13.3, 4.1, 3.3],
] as const;
export const creek = (x: number) => 1.4 + 2 * Math.sin(x * 0.22);
const limit = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function land(x: number, z: number) {
  const radius = Math.hypot(x / 17.8, (z - 0.2) / 19.9);
  const coast = Math.min(2.55, (1 - radius) * 7.4);
  const ridges =
    0.23 * Math.sin(x * 0.45 + z * 0.21) + 0.18 * Math.cos(z * 0.49);
  return Math.max(
    -2.4,
    Math.min(coast + ridges, (Math.abs(z - creek(x)) - 1.35) * 0.98),
  );
}

// Sample the same two triangles per square that the terrain mesh displays.
export function terrainHeight(x: number, z: number) {
  const a = Math.floor(x / 2) * 2,
    b = Math.floor(z / 2) * 2;
  const u = (x - a) * 0.5,
    v = (z - b) * 0.5;
  const h00 = land(a, b),
    h11 = land(a + 2, b + 2);
  return u > v
    ? h00 * (1 - u) + land(a + 2, b) * (u - v) + h11 * v
    : h00 * (1 - v) + land(a, b + 2) * (v - u) + h11 * u;
}
export const deckY = (z: number) =>
  1.95 - 0.3 * Math.cos(((z - 0.2) * Math.PI) / 7.8);
export const stoneTop = (i: number) => 0.64 + 0.15 * (i % 2);

export function footing(x: number, z: number) {
  let h = Math.max(-0.57, terrainHeight(x, z));
  if (Math.abs(x + 5) < 1.04 && z > -3.8 && z < 4.2) h = Math.max(h, deckY(z));
  piles.forEach((p, i) => {
    if (Math.hypot(x - p.x, z - p.z) < p.r + 0.04) h = Math.max(h, stoneTop(i));
  });
  return h;
}

export const cottages = [
  { x: -4.1, z: 13.2, w: 2.9, h: 1.75, cloth: "#bd6d52" },
  { x: 2.65, z: 13.6, w: 2.35, h: 1.9, cloth: "#548f86" },
  { x: 10.3, z: 12.4, w: 1.8, h: 1.35, cloth: "#c78246" },
];
const obstacles = [
  [5.1, 16, 1.13],
  [10, -8.2, 0.86],
  [7.05, 8.1, 0.46],
  [10.95, 8.1, 0.46],
  [-1, 15.45, 0.88],
  [-12.9, -5.15, 0.48],
  ...palms.map(([x, z]) => [x, z, 0.23]),
];
function canEnter(x: number, z: number) {
  return (
    Math.hypot(x / 20.8, z / 22.2) <= 1 &&
    cottages.every(
      (c) =>
        Math.abs(x - c.x) > c.w * 0.5 + 0.22 ||
        Math.abs(z - c.z) > c.w * 0.41 + 0.22,
    ) &&
    obstacles.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + 0.27)
  );
}
// Retract the chase camera when a building or raised bank would hide the explorer.
export function cameraReach(s: Hunt, desired: number, eye: number) {
  const si = Math.sin(s.yaw),
    co = Math.cos(s.yaw);
  for (let d = 0.6; d < desired; d += 0.3) {
    const x = s.x - d * si,
      z = s.z - d * co,
      y = s.y + 1 + ((eye - 1) * d) / desired;
    const floor = terrainHeight(x, z);
    if (
      y < floor + 0.13 ||
      (Math.hypot(x - 5.1, z - 16) < 1.32 && y < floor + 5.7) ||
      cottages.some(
        (c) =>
          Math.abs(x - c.x) < c.w * 0.5 + 0.16 &&
          Math.abs(z - c.z) < c.w * 0.41 + 0.17 &&
          y < floor + c.h + 0.28,
      )
    )
      return Math.max(0.56, d - 0.29);
  }
  return desired;
}
export const bearingName = (dx: number, dz: number) =>
  [
    "Kuzey",
    "Kuzeydoğu",
    "Doğu",
    "Güneydoğu",
    "Güney",
    "Güneybatı",
    "Batı",
    "Kuzeybatı",
  ][(Math.round(Math.atan2(dx, dz) / (Math.PI / 4)) + 8) % 8];

export function startHunt(saved: unknown = 0) {
  const count =
    typeof saved === "number" && Number.isInteger(saved)
      ? limit(saved, 0, finds.length)
      : 0;
  const x: number = count ? finds[count - 1].x : 0,
    z: number = count ? finds[count - 1].z : -13.7;
  return {
    x,
    z,
    y: footing(x, z),
    vx: 0,
    vz: 0,
    vy: 0,
    yaw: 0,
    facing: 0,
    count,
    time: 0,
    stride: 0,
    grounded: true,
    coyote: 0.12,
    water: false,
    dig: 0,
    lastDigX: x,
    lastDigZ: z,
    flash: 0,
    foundTime: -10,
    lastFound: -1,
    footstep: 0,
  };
}
export type Hunt = ReturnType<typeof startHunt>;
export type HuntEvent =
  "jump" | "splash" | "step" | "dig" | "miss" | "found" | "finish";
export function huntStep(
  s: Hunt,
  move: { x: number; forward: number; jump: boolean; dig: boolean },
  dt: number,
): HuntEvent[] {
  const events: HuntEvent[] = [];
  s.time += dt;
  s.flash = Math.max(0, s.flash - dt);
  const oldWater = s.water,
    oldY = s.y;
  if (move.jump && s.coyote > 0 && !s.dig) {
    s.vy = s.water ? 5.8 : 7.4;
    s.grounded = false;
    s.coyote = 0;
    events.push("jump");
  }
  if (move.dig && !s.dig && s.grounded && s.count < finds.length) {
    s.dig = 0.56;
    s.lastDigX = s.x;
    s.lastDigZ = s.z;
    events.push("dig");
  }
  const magnitude = Math.max(1, Math.hypot(move.x, move.forward));
  const scale = (s.dig ? 0.25 : s.water ? 3.2 : 5.45) / magnitude;
  const si = Math.sin(s.yaw),
    co = Math.cos(s.yaw);
  const vx = (move.x * co + move.forward * si) * scale,
    vz = (move.forward * co - move.x * si) * scale;
  const follow = 1 - Math.exp(-dt * (s.grounded ? 13 : 6.8));
  s.vx += (vx - s.vx) * follow;
  s.vz += (vz - s.vz) * follow;
  const nextX = s.x + s.vx * dt,
    nextZ = s.z + s.vz * dt;
  if (canEnter(nextX, s.z) && footing(nextX, s.z) <= s.y + 0.46) s.x = nextX;
  else s.vx = 0;
  if (canEnter(s.x, nextZ) && footing(s.x, nextZ) <= s.y + 0.46) s.z = nextZ;
  else s.vz = 0;
  const pace = Math.hypot(s.vx, s.vz),
    floor = footing(s.x, s.z);
  s.vy -= 20 * dt;
  s.y += s.vy * dt;
  const wasGrounded = s.grounded;
  s.grounded =
    s.y <= floor || (wasGrounded && s.vy <= 0 && oldY - floor < 0.25);
  if (s.grounded) {
    s.y = floor;
    s.vy = 0;
    s.coyote = 0.12;
  } else s.coyote = Math.max(0, s.coyote - dt);
  s.water = floor < -0.04 && s.y < 0.18;
  if (oldWater !== s.water) events.push("splash");
  if (pace > 0.15) {
    const turn = Math.atan2(s.vx, s.vz) - s.facing;
    s.facing +=
      Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 16));
    s.stride += pace * dt * 2.75;
    if (s.grounded) {
      s.footstep += pace * dt;
      if (s.footstep > 1.9) {
        s.footstep = 0;
        events.push("step");
      }
    }
  }
  if (s.dig > 0) {
    const before = s.dig;
    s.dig = Math.max(0, before - dt);
    if (before > 0.28 && s.dig <= 0.28) {
      const target = finds[s.count];
      if (
        target &&
        Math.hypot(target.x - s.lastDigX, target.z - s.lastDigZ) < 1.85
      ) {
        s.lastFound = s.count++;
        s.foundTime = s.time;
        events.push("found");
        if (s.count === finds.length) events.push("finish");
      } else {
        s.flash = 1.4;
        events.push("miss");
      }
    }
  }
  return events;
}
