import { attackGround, guardian } from "./encounterMesh";
import {
  box,
  beam,
  loft,
  patch,
  polygon,
  prism,
  ring,
  rotated,
  type Mesh,
  type Point,
} from "./geometry";
import {
  ACTION_DURATION,
  TARGET_TIMES,
  TARGET_HEALTH,
  type SkyTarget,
  type Platform,
  type SkyWorld,
  type Stage,
} from "./world";

type Rig = (x: number, y: number, z: number) => Point;
const sides = [-1, 1];
const tau = Math.PI * 2;

function rigBox(
  mesh: Mesh,
  point: Rig,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
) {
  const face = (py: number) =>
    [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ].map(([dx, dz]) => point(x + (dx * w) / 2, py, z + (dz * d) / 2));
  loft(mesh, face(y), face(y + h), color);
  polygon(mesh, face(y), color, 0.72);
}

function stroke(
  mesh: Mesh,
  point: Rig,
  arc: (progress: number) => Point,
  color: string,
  width: number,
) {
  const steps = 10;
  let previous = arc(0);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps,
      next = arc(t);
    const a = point(...previous),
      b = point(...next);
    const edge = (q: Point, u: number) =>
      point(q[0], q[1] + width * Math.sin(u * Math.PI), q[2]);
    polygon(
      mesh,
      [a, b, edge(next, t), edge(previous, (i - 1) / steps)],
      color,
    );
    previous = next;
  }
}

function pulse(mesh: Mesh, x: number, y: number, z: number, progress: number) {
  const radius = 0.46 + progress * 2.1,
    width = (1 - progress) * 0.16;
  const inner = ring(x, y + 0.04, z, radius - width, radius - width, 16);
  const outer = ring(x, y + 0.04, z, radius, radius, 16);
  for (let k = 0; k < 16; k++) {
    const j = (k + 1) % 16;
    if (k % 4 !== 0)
      polygon(
        mesh,
        [inner[k], outer[k], outer[j], inner[j]],
        k % 3 ? "#ffe9a0" : "#f7ae45",
      );
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * tau,
      reach = radius * (i % 2 ? 0.85 : 0.98),
      size = 0.08 + 0.12 * (1 - progress);
    const lift = Math.sin(progress * Math.PI) * 0.5;
    box(
      mesh,
      x + Math.sin(a) * reach,
      y + lift,
      z + Math.cos(a) * reach,
      size,
      size * 0.78,
      size,
      "#f7d99d",
      a,
    );
  }
}

function glide(mesh: Mesh, rig: Rig) {
  const nose = rig(0, 2.1, 0.88),
    keel = rig(0, 1.86, -0.9);
  for (const side of sides) {
    const tip = rig(side * 1.65, 1.73, -0.64);
    const band = rig(side * 1.1, 1.79, -0.71),
      mid = rig(side * 0.88, 1.84, -0.74);
    polygon(mesh, [nose, tip, band], side < 0 ? "#42c8bf" : "#23979f");
    polygon(mesh, [nose, band, mid], "#ffcd58");
    polygon(mesh, [nose, mid, keel], side < 0 ? "#168a91" : "#40b7ad");
    beam(mesh, rig(side * 0.3, 1.0, 0.02), band, 0.026, "#594d40");
  }
}

// Four overlapping flight feathers share an articulated spar on each side.
// The sail used when coasting is a separate triangular shape.
function poweredWings(mesh: Mesh, rig: Rig, time: number) {
  const flap = Math.sin(time * 13.5),
    sweep = Math.cos(time * 13.5);
  for (const side of sides) {
    const pin = rig(side * 0.2, 1.0, -0.29);
    const elbow = rig(side * 0.9, 1.4 + flap * 0.21, -0.37);
    const outer = rig(side * 1.59, 1.44 + flap * 0.69, -0.43 + sweep * 0.07);
    beam(mesh, pin, elbow, 0.12, "#d89042");
    beam(mesh, elbow, outer, 0.08, "#ffdf87");
    for (let i = 0; i < 4; i++) {
      const reach = 0.33 + i * 0.29;
      const hinge = rig(
        side * reach,
        1.11 + i * 0.13 + flap * reach * 0.3,
        -0.34,
      );
      const tip = rig(
        side * (reach + 0.36),
        1.05 + i * 0.13 + flap * (reach + 0.33) * 0.52,
        -1.05 + i * 0.09,
      );
      const joint = rig(
        side * (reach + 0.38),
        1.23 + i * 0.13 + flap * (reach + 0.38) * 0.37,
        -0.42,
      );
      const centre = rig(
        side * (reach + 0.17),
        1.2 + i * 0.13 + flap * (reach + 0.17) * 0.37,
        -0.72,
      );
      polygon(mesh, [hinge, centre, tip], i % 2 ? "#75e5ce" : "#4fc7bd");
      polygon(mesh, [hinge, joint, centre], i % 2 ? "#ffcb57" : "#278e97");
      polygon(mesh, [joint, tip, centre], "#2ca3a3");
    }
    stroke(
      mesh,
      rig,
      (u) => [
        side * (1.2 + u * 0.18),
        1.31 + flap * 0.45 - u * 0.28,
        -0.73 - u * 0.67,
      ],
      "#ddfff2",
      0.06,
    );
  }
}

export function bear(mesh: Mesh, world: SkyWorld, time: number) {
  const p = world.player,
    action = p.action;
  const punch =
    action === "punch1" || action === "punch2" || action === "punch3";
  const upper = action === "uppercut",
    dive = action === "dive",
    dash = action === "dash";
  const activeTime =
    punch || upper || dash || dive
      ? Math.max(0, Math.min(1, 1 - p.actionTime / ACTION_DURATION[action]))
      : 0;
  const phase = Math.max(0, Math.min(1, (activeTime - 0.08) / 0.84));
  const reach = Math.sin(phase * Math.PI);
  const sideHit = action === "punch2" ? -1 : 1;
  const speed = Math.min(1, Math.hypot(p.vx, p.vz) / 4);
  const stride = p.grounded ? Math.sin(time * 12) * speed : 0.65;
  const climbing = Math.sin(p.y * 6.5),
    slam = Math.max(0, p.slamTime / 0.36);
  const bob = p.grounded ? Math.abs(stride) * 0.028 : 0;
  const yaw =
    p.heading +
    (action === "punch3"
      ? activeTime * tau
      : punch
        ? sideHit * (0.42 - 0.95 * reach)
        : 0);
  const lean = p.flying
    ? 0.75
    : dash
      ? 0.63
      : dive
        ? -0.29
        : upper
          ? -0.3 * reach
          : punch
            ? 0.24 * reach
            : 0;
  const crouch = dive ? 0.23 : dash ? 0.28 : 0.16 * slam;
  const landingScale = 1 - 0.18 * slam;
  const rig: Rig = (x, y, z) => {
    const offsetY = (y - 0.44) * landingScale;
    return rotated(
      p.x,
      p.y + bob,
      p.z,
      x,
      0.44 + offsetY * Math.cos(lean) - z * Math.sin(lean) - crouch,
      z * Math.cos(lean) + offsetY * Math.sin(lean),
      yaw,
    );
  };
  const block = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
  ) => rigBox(mesh, rig, x, y, z, w, h, d, color);
  for (const side of sides) {
    const legLift = p.climbing
      ? (1 + side * climbing) * 0.15
      : dive
        ? 0.29
        : dash
          ? 0.17
          : p.flying
            ? 0.1
            : 0;
    const footZ = p.climbing
      ? 0.17
      : p.flying
        ? -0.31
        : dive
          ? 0.25
          : side * stride * 0.17;
    const hip = rig(side * 0.17, 0.45, 0),
      knee = rig(side * 0.19, 0.22 + legLift, footZ + 0.02);
    beam(mesh, hip, knee, 0.24, "#895c44");
    block(
      side * 0.19,
      0.015 + legLift,
      footZ + 0.045,
      0.27,
      0.19,
      0.35,
      "#594738",
    );
  }
  block(0, 0.33, 0, 0.6, 0.61, 0.41, "#c48a52");
  block(0.28, 0.66, -0.16, 0.16, 0.25, 0.15, "#ffc157");
  for (const side of sides) {
    const shoulder = rig(side * 0.31, 0.85, 0);
    let elbow: Point = [side * 0.39, 0.6, -side * stride * 0.12];
    let hand: Point = [side * 0.38, 0.42, -side * stride * 0.16 + 0.02];
    if (p.climbing) {
      elbow = [side * 0.46, 0.96 + 0.18 * side * climbing, 0.15];
      hand = [side * 0.36, 1.13 + side * climbing * 0.39, 0.36];
    } else if (punch) {
      const firing = side === sideHit || action === "punch3";
      elbow = [side * (0.46 + (firing ? 0.12 * reach : 0)), 0.78, 0.11];
      hand = firing
        ? [
            side * (0.4 + 0.42 * reach),
            0.78 + 0.13 * reach,
            0.18 + 0.78 * reach,
          ]
        : [side * 0.31, 0.82, 0.3];
    } else if (upper && side === 1) {
      elbow = [side * 0.53, 0.71 + reach * 0.4, 0.14];
      hand = [side * 0.49, 0.81 + reach * 0.98, 0.35];
    } else if (dive) {
      elbow = [side * 0.45, 0.84, 0.06];
      hand = [side * 0.24, 0.72, 0.38];
    } else if (p.flying || dash) {
      elbow = [side * 0.54, 0.83, -0.1];
      hand = [side * 0.72, 0.72, -0.25];
    }
    beam(mesh, shoulder, rig(...elbow), 0.19, "#b77c47");
    beam(mesh, rig(...elbow), rig(...hand), 0.17, "#a16a41");
    const size = punch || upper ? 0.27 : 0.21;
    block(hand[0], hand[1] - size / 2, hand[2], size, size, size, "#bd8553");
  }
  block(0, 0.86, 0, 0.69, 0.16, 0.48, "#ffd465");
  block(0.2, 0.67, 0.2, 0.14, 0.25, 0.06, "#ec9b39");
  block(0, 0.99, 0.018, 0.7, 0.48, 0.55, "#d09a63");
  for (const side of sides) {
    block(side * 0.26, 1.41, -0.025, 0.22, 0.19, 0.24, "#ae794e");
    block(side * 0.26, 1.44, 0.106, 0.11, 0.1, 0.035, "#e1b286");
    block(side * 0.16, 1.25, 0.3, 0.072, 0.08, 0.025, "#3c3c35");
  }
  block(0, 1.04, 0.33, 0.31, 0.17, 0.15, "#e6c498");
  block(0, 1.17, 0.41, 0.12, 0.07, 0.04, "#423d33");
  block(0, 0.44, -0.245, 0.43, 0.43, 0.18, "#208f91");
  block(0, 0.7, -0.34, 0.47, 0.15, 0.08, "#5cc6af");
  block(0, 0.64, -0.392, 0.08, 0.11, 0.04, "#f0c66f");
  block(0, 0.89, -0.26, 0.57, 0.15, 0.18, "#efb76d");
  for (const side of sides)
    block(side * 0.16, 0.88, -0.26, 0.047, 0.17, 0.2, "#81593e");
  if (p.flying) poweredWings(mesh, rig, time);
  else if (p.gliding) glide(mesh, rig);
  if (punch && reach > 0.12) {
    const radius = action === "punch3" ? 1.22 : 0.89;
    const span = action === "punch3" ? Math.PI * 1.4 : 1.65;
    stroke(
      mesh,
      rig,
      (u) => {
        const angle = -1.2 + u * span + phase * 0.62;
        return [
          sideHit * Math.cos(angle) * radius,
          0.8 + u * 0.19,
          0.25 + Math.sin(angle) * radius,
        ];
      },
      "#ffe89b",
      0.18 * reach,
    );
  }
  if (upper)
    stroke(
      mesh,
      rig,
      (u) => [
        0.58 + 0.26 * Math.sin(u * Math.PI),
        0.65 + 1.37 * u,
        0.3 + u * 0.22,
      ],
      "#ffdf72",
      0.26 * reach,
    );
  if (dash || dive) {
    for (const side of sides) {
      const end = dive
        ? rig(side * 0.49, 1.9, -0.17)
        : rig(side * 0.44, 0.65, -1.21);
      polygon(
        mesh,
        [rig(side * 0.33, 0.59, 0.04), rig(side * 0.44, 0.68, 0.03), end],
        "#fff1a8",
      );
    }
  }
  if (p.slamTime > 0) pulse(mesh, p.x, p.y, p.z, 1 - slam);
}

const WALL_MATERIALS: Record<
  Stage["biome"],
  readonly [string, string, string, string, string]
> = {
  kelp: ["#759186", "#babc9c", "#88a093", "#9aab97", "#849b90"],
  falls: ["#899cad", "#c2cace", "#9cabb9", "#b2bdc5", "#98a9b4"],
  vane: ["#81999b", "#d2c095", "#93a5a2", "#b8b08f", "#879d9a"],
  phosphor: ["#718395", "#aeb9b6", "#8897a4", "#98aaa9", "#7e909a"],
  meadow: ["#889678", "#c2bc8e", "#99a181", "#a9b18b", "#959b7f"],
  terraces: ["#948774", "#c3b18a", "#ab9880", "#b3a488", "#9e8f7c"],
  post: ["#80918b", "#babc9d", "#94a49b", "#a7afa1", "#8a9b92"],
  tide: ["#77918b", "#bcb79a", "#88a099", "#a6aba0", "#849b92"],
  nacre: ["#817f94", "#c3b2be", "#9290a6", "#a9a0b2", "#8b899e"],
  chime: ["#7f828b", "#baa99a", "#97969c", "#a6a29c", "#8a8a92"],
  glade: ["#64796d", "#99a78a", "#7a8f7f", "#889b87", "#748575"],
  dew: ["#809b94", "#b4c1aa", "#9aafa4", "#a7bcaa", "#91a79f"],
  orrery: ["#746e83", "#b3a4ac", "#8e879b", "#a099a8", "#837c91"],
  grove: ["#819b83", "#a2bd86", "#90a48c", "#a2af93", "#879d87"],
  canyon: ["#b67a56", "#e8ba7e", "#c48c68", "#cf9871", "#b98968"],
  frost: ["#84a8b6", "#d1e9e6", "#95b4c0", "#a8c6cb", "#8baab9"],
  wind: ["#96845d", "#c4b778", "#ab996d", "#b5a67e", "#9c8d68"],
  echo: ["#5a637f", "#9c9cbc", "#747998", "#7d83a3", "#6c7597"],
  delta: ["#768c78", "#abb594", "#8a9a84", "#9ca88d", "#84957e"],
  yard: ["#777875", "#b99e7e", "#8f9089", "#a29c8e", "#87877f"],
  dawn: ["#998b83", "#d8b799", "#b2a08f", "#bbab95", "#a99489"],
  reef: ["#77988e", "#b1c5a3", "#8eafa0", "#a7bb9c", "#84a798"],
  basalt: ["#555665", "#a08b78", "#777379", "#817c7a", "#6d6c72"],
  aurora: ["#7797ac", "#c4d1d7", "#94b1c0", "#9fb7ca", "#819dae"],
  harbor: ["#586573", "#9d988c", "#74808a", "#838a8b", "#6b7682"],
};
export function climbHolds(mesh: Mesh, wall: Platform, biome: Stage["biome"]) {
  const { x, y, z, w, h, d } = wall;
  const bottom = y - h,
    front = z - d / 2;
  const [stone, cap, ...masonry] = WALL_MATERIALS[biome];
  box(mesh, x, bottom, z, w - 0.06, h - 0.05, d - 0.06, stone);
  const rows = Math.ceil(h / 0.78),
    band = h / rows;
  for (let row = 0; row < rows; row++) {
    const columns = 2 + (row % 2),
      width = w / columns;
    for (let col = 0; col < columns; col++) {
      box(
        mesh,
        x - w / 2 + (col + 0.5) * width,
        bottom + row * band + 0.035,
        z,
        width - 0.035,
        band - 0.053,
        d,
        masonry[(row + col) % 3],
      );
    }
  }
  box(mesh, x, y - 0.14, z, w + 0.09, 0.14, d + 0.09, cap);
  const levels = Math.ceil(h / 0.56);
  for (let i = 0; i < levels; i++) {
    const py = bottom + ((i + 0.52) * h) / levels,
      side = i % 2 ? 1 : -1;
    const spread = Math.min(0.42, w * 0.16);
    box(
      mesh,
      x + side * spread,
      py,
      front - 0.1,
      0.43,
      0.14,
      0.25,
      "#fdd166",
      0,
      "#ffe6a2",
    );
    box(
      mesh,
      x - side * spread,
      py - 0.22,
      front - 0.045,
      0.22,
      0.085,
      0.12,
      "#cf984f",
    );
  }
  for (const side of sides) {
    const px = x + side * Math.min(0.75, w * 0.32),
      rope = biome === "grove" ? "#386c55" : "#776349";
    beam(
      mesh,
      [px, bottom + 0.15, front - 0.08],
      [px, y + 0.05, front - 0.08],
      0.09,
      rope,
    );
    box(mesh, px, y - 0.1, front, 0.22, 0.18, 0.36, "#e5b367");
    if (biome === "grove") {
      for (let j = 0; j < levels; j += 2) {
        const py = bottom + ((j + 0.7) * h) / levels;
        polygon(
          mesh,
          [
            [px, py, front - 0.13],
            [px + side * 0.3, py + 0.14, front - 0.18],
            [px + side * 0.22, py - 0.02, front - 0.2],
          ],
          "#77bc7d",
        );
      }
    }
  }
  const postX = x + w * 0.39,
    postZ = z + d * 0.26;
  box(mesh, postX, y, postZ, 0.08, 0.85, 0.08, "#795743");
  polygon(
    mesh,
    [
      [postX, y + 0.82, postZ],
      [postX - 0.46, y + 0.68, postZ - 0.04],
      [postX, y + 0.48, postZ],
    ],
    "#f1b747",
  );
}

function star(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  r: number,
  yaw: number,
  spin: number,
) {
  const centre: Point = [x, y, z];
  for (let i = 0; i < 8; i++) {
    const tip = (j: number) => {
      const a = spin + (j / 8) * tau,
        size = j % 2 ? r * 0.3 : r;
      return rotated(x, y, z, Math.cos(a) * size, Math.sin(a) * size, 0, yaw);
    };
    polygon(mesh, [centre, tip(i), tip(i + 1)], i % 2 ? "#ffba3e" : "#fff1a2");
  }
}

function springSprite(
  mesh: Mesh,
  t: SkyTarget,
  heading: number,
  time: number,
  variant: number,
) {
  const { x, y, z, phase } = t;
  const hit = clampHit(t.hitTime);
  const charge =
    phase === "warn" ? 1 - t.phaseTime / TARGET_TIMES.spring.warn : 0;
  const lift =
    1 -
    hit * 0.14 -
    (phase === "warn" ? 0.16 + 0.19 * charge : 0) +
    (phase === "attack" ? 0.13 : 0);
  const point: Rig = (dx, dy, dz) =>
    rotated(x, y, z, dx, dy * lift, dz, heading);
  const block = (
    dx: number,
    dy: number,
    dz: number,
    w: number,
    h: number,
    d: number,
    color: string,
  ) => rigBox(mesh, point, dx, dy, dz, w, h, d, color);
  const shell = hit > 0.6 ? "#ffd890" : variant % 2 ? "#a45b83" : "#9a5e91";
  // Compress the copper coil during its wind-up; the simulation locks its heading.
  for (let i = 0; i < 12; i++) {
    const coil = (n: number) =>
      point(
        Math.cos((n / 6) * tau) * 0.16,
        0.06 + n * 0.021,
        Math.sin((n / 6) * tau) * 0.16,
      );
    beam(mesh, coil(i), coil(i + 1), 0.065, "#d79b62");
  }
  prism(mesh, x, y + 0.01, z, 0.29, 0.085, 0.25, "#45575a", 8);
  loft(
    mesh,
    ring(x, y + 0.29 * lift, z, 0.31, 0.32, 8, heading),
    ring(x, y + 0.5 * lift, z, 0.49, 0.45, 8, heading),
    shell,
  );
  loft(
    mesh,
    ring(x, y + 0.5 * lift, z, 0.49, 0.45, 8, heading),
    ring(x, y + 0.81 * lift, z, 0.42, 0.4, 8, heading),
    shell,
  );
  loft(
    mesh,
    ring(x, y + 0.81 * lift, z, 0.42, 0.4, 8, heading),
    ring(x, y + 0.94 * lift, z, 0.23, 0.23, 8, heading),
    shell,
  );
  block(0, 0.5, 0.39, 0.58, 0.22, 0.04, "#513f5b");
  for (const side of sides) {
    block(
      side * 0.13,
      0.55,
      0.427,
      0.1,
      phase === "rest" ? 0.055 : 0.1,
      0.022,
      phase === "warn" || phase === "attack" ? "#ffba68" : "#fff2ce",
    );
    block(side * 0.13, 0.57, 0.444, 0.045, 0.06, 0.02, "#343b47");
    beam(
      mesh,
      point(side * 0.3, 0.49, 0),
      point(side * 0.62, 0.6, -0.1),
      0.12,
      "#ce9baa",
    );
  }
  if (phase === "attack") {
    for (const side of sides)
      polygon(
        mesh,
        [
          point(side * 0.31, 0.42, -0.1),
          point(side * 0.41, 0.49, -0.18),
          point(side * 0.38, 0.36, -0.78),
        ],
        "#ffdaa0",
      );
  }
  prism(mesh, x, y + 0.9 * lift, z, 0.12, 0.15, 0.09, "#ddb671");
  const spin = phase === "warn" ? variant + charge * 1.3 : time * 5 + variant;
  for (const side of sides) {
    const a = spin + (side < 0 ? Math.PI : 0);
    polygon(
      mesh,
      [
        [x, y + 1.02 * lift, z],
        rotated(x, y, z, 0.46, 1.11 * lift, -0.07, a),
        rotated(x, y, z, 0.42, 1.08 * lift, 0.13, a),
      ],
      "#6cd5c9",
    );
  }
}

function skyCrate(mesh: Mesh, x: number, y: number, z: number, hit: number) {
  const lift = hit * 0.07,
    py = y + lift;
  box(
    mesh,
    x,
    py,
    z,
    0.92,
    0.78,
    0.92,
    hit > 0.6 ? "#eeb574" : "#b77946",
    0,
    "#dfa263",
  );
  for (const side of sides) {
    box(mesh, x + side * 0.32, py - 0.01, z, 0.12, 0.82, 0.96, "#497d78");
    box(mesh, x, py + 0.17, z + side * 0.47, 0.91, 0.085, 0.035, "#865d43");
    box(mesh, x, py + 0.59, z + side * 0.47, 0.91, 0.075, 0.035, "#865d43");
    const face = z + side * 0.492;
    polygon(
      mesh,
      [
        [x - 0.17, py + 0.4, face],
        [x, py + 0.65, face],
        [x + 0.17, py + 0.4, face],
        [x, py + 0.21, face],
      ],
      "#ffce56",
    );
  }
  box(mesh, x, py + 0.785, z, 0.34, 0.02, 0.35, "#fbc665", Math.PI / 4);
}

function clampHit(time: number) {
  return Math.max(0, Math.min(1, time / 0.32));
}

export function expeditionTargets(
  mesh: Mesh,
  world: SkyWorld,
  time: number,
  cameraYaw: number,
) {
  const p = world.player;
  for (let i = 0; i < world.targets.length; i++) {
    const t = world.targets[i];
    if (!t.alive && t.hitTime <= 0) continue;
    const hit = clampHit(t.hitTime);
    if (t.alive) {
      if (t.kind === "crate") skyCrate(mesh, t.x, t.y, t.z, hit);
      else {
        patch(
          mesh,
          t.x,
          t.anchor.y + 0.018,
          t.z,
          t.kind === "guardian" ? 0.67 : 0.37,
          t.kind === "guardian" ? 0.48 : 0.25,
          world.stage.biome === "frost"
            ? "#90bbc2"
            : world.stage.biome === "canyon"
              ? "#c9986f"
              : "#729d6b",
        );
        attackGround(mesh, t);
        const facing =
          t.phase === "warn" || t.phase === "attack"
            ? t.heading
            : Math.atan2(p.x - t.x, p.z - t.z);
        if (t.kind === "guardian") guardian(mesh, t, facing);
        else springSprite(mesh, t, facing, time, i);
        if (
          t.lastStrike >= 0 &&
          (hit > 0 ||
            (t.phase !== "wait" && Math.hypot(p.x - t.x, p.z - t.z) < 3.3))
        ) {
          const high = t.y + (t.kind === "guardian" ? 2.12 : 1.35);
          const slots = TARGET_HEALTH[t.kind];
          for (let pip = 0; pip < slots; pip++) {
            const centre = rotated(
              t.x,
              high,
              t.z,
              (pip - (slots - 1) / 2) * 0.17,
              0,
              0,
              cameraYaw,
            );
            box(
              mesh,
              ...centre,
              0.135,
              0.08,
              0.055,
              pip < t.health ? "#a2ead3" : "#53696c",
              cameraYaw,
            );
          }
        }
      }
    }
    if (hit > 0) {
      const age = 1 - hit,
        crate = t.kind === "crate";
      // Anchor a single readable contact mark to the surface facing the bear.
      // This stays stationary and short even when multiple targets are hit.
      if (t.hitTime > 0.18) {
        const dx = p.x - t.x, dz = p.z - t.z;
        const span = Math.max(0.16, Math.hypot(dx, dz));
        const x = t.x + 0.48 * dx / span, z = t.z + 0.48 * dz / span;
        const radius = crate || !t.alive ? 0.53 : 0.39;
        star(mesh, x, t.y + (t.kind === "guardian" ? 1.18 : 0.8), z, radius, cameraYaw, 0.28);
      }
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * tau + i * 0.71;
        const radius = 0.27 + age * (crate ? 1.05 : 0.79);
        const x = t.x + Math.sin(a) * radius,
          z = t.z + Math.cos(a) * radius,
          y =
            t.y +
            0.54 +
            Math.sin((age * 0.9 + 0.06) * Math.PI) * (0.52 + (k % 2) * 0.28);
        if ((crate || t.kind === "guardian") && !t.alive && k % 2 === 0)
          box(
            mesh,
            x,
            y,
            z,
            0.12 + hit * 0.12,
            0.09 + hit * 0.09,
            0.17,
            crate ? "#c79759" : "#899793",
            a + age * 3,
          );
        else star(mesh, x, y, z, 0.055 + hit * 0.16, cameraYaw, a + age * 1.7);
      }
    }
  }
}
