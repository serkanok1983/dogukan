import { trace, type Citadel, type Wisp } from "./citadel";

const STRIPE = 2;
type Ctx = CanvasRenderingContext2D;
function polygon(c: Ctx, points: number[], color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fill();
}
function image(w: number, h: number, paint: (c: Ctx) => void) {
  const surface = document.createElement("canvas");
  surface.width = w;
  surface.height = h;
  const ctx = surface.getContext("2d");
  if (ctx) paint(ctx);
  return surface;
}
const textures = new Map<string, HTMLCanvasElement>();
function texture(world: Citadel) {
  const r = world.realm;
  const cached = textures.get(r.name);
  if (cached) return cached;
  const tile = image(64, 64, (c) => {
    c.fillStyle = r.dark;
    c.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 4; y++)
      for (let x = -1; x < 3; x++) {
        const px = x * 32 + (y % 2) * 16,
          py = y * 16;
        c.fillStyle = r.stone;
        c.fillRect(px + 1, py + 1, 30, 14);
        c.fillStyle = "#ffffff28";
        c.fillRect(px + 2, py + 2, 28, 1);
        c.fillStyle = "#13152544";
        c.fillRect(px + 2, py + 12, 28, 2);
        for (let k = 0; k < 9; k++) {
          c.fillStyle = k % 2 ? "#ffffff10" : "#21132826";
          c.fillRect(
            px + 2 + ((k * 11 + y * 3) % 27),
            py + 3 + ((k * 7 + 3) % 8),
            2,
            1,
          );
        }
      }
    c.fillStyle = r.dark;
    c.fillRect(0, 6, 64, 5);
    c.fillRect(0, 48, 64, 4);
    c.fillStyle = r.bright;
    c.fillRect(4, 7, 20, 1);
    c.fillRect(36, 7, 20, 1);
    if (world.level === 0) {
      c.fillStyle = r.light;
      c.fillRect(28, 3, 5, 53);
      c.fillRect(27, 18, 7, 4);
      c.fillStyle = r.bright;
      c.fillRect(30, 12, 1, 26);
    } else if (world.level === 1) {
      polygon(c, [32, 15, 38, 27, 32, 38, 26, 27], r.dark);
      polygon(c, [32, 21, 35, 27, 32, 31, 29, 27], r.bright);
    } else {
      c.fillStyle = r.dark;
      c.fillRect(27, 17, 9, 20);
      c.fillRect(23, 20, 17, 4);
      c.fillStyle = r.glow;
      c.fillRect(29, 20, 5, 7);
    }
  });
  textures.set(r.name, tile);
  return tile;
}
function sprite(world: Citadel, kind: string) {
  const key = world.realm.name + kind;
  const cached = textures.get(key);
  if (cached) return cached;
  const { bright, glow, dark } = world.realm;
  const tile = image(64, 80, (c) => {
    if (kind === "shard") {
      polygon(c, [32, 9, 48, 36, 32, 66, 16, 36], dark);
      polygon(c, [32, 8, 31, 35, 17, 35], "#faffff");
      polygon(c, [32, 8, 47, 35, 31, 35], bright);
      polygon(c, [17, 36, 31, 36, 32, 65], bright);
      polygon(c, [32, 65, 32, 36, 47, 36], "#35a6b2");
      c.fillStyle = "#fff";
      c.fillRect(12, 15, 2, 7);
      c.fillRect(9, 18, 8, 2);
    } else if (kind === "wisp") {
      polygon(
        c,
        [
          6, 22, 15, 15, 23, 24, 40, 24, 49, 14, 58, 20, 52, 40, 43, 55, 33, 61,
          18, 54, 12, 39,
        ],
        "#232839",
      );
      polygon(c, [7, 20, 15, 17, 21, 26, 13, 35], glow);
      polygon(c, [42, 26, 50, 16, 56, 21, 51, 35], glow);
      polygon(
        c,
        [12, 35, 23, 23, 41, 23, 52, 35, 45, 53, 32, 61, 19, 52],
        world.realm.stone,
      );
      polygon(c, [12, 35, 32, 41, 52, 35, 44, 48, 32, 51, 20, 47], dark);
      polygon(c, [17, 36, 29, 40, 28, 44, 20, 42], "#fff48a");
      polygon(c, [34, 40, 47, 36, 44, 42, 35, 44], "#fff48a");
      polygon(c, [25, 53, 32, 56, 40, 51, 37, 59, 32, 65, 27, 60], bright);
    } else {
      const color = kind === "gate" ? bright : "#737789";
      polygon(
        c,
        [
          5, 76, 5, 25, 17, 6, 46, 6, 60, 25, 60, 76, 49, 76, 49, 29, 41, 19,
          22, 19, 16, 29, 16, 76,
        ],
        dark,
      );
      polygon(
        c,
        [
          5, 74, 5, 25, 17, 6, 45, 6, 58, 25, 54, 28, 43, 12, 20, 12, 11, 27,
          11, 74,
        ],
        world.realm.stone,
      );
      c.strokeStyle = color;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(14, 73);
      c.lineTo(14, 27);
      c.lineTo(21, 16);
      c.lineTo(42, 16);
      c.lineTo(51, 28);
      c.lineTo(51, 73);
      c.stroke();
      c.fillStyle = kind === "gate" ? "#67f8e553" : "#242139a8";
      c.fillRect(17, 29, 31, 45);
      for (let j = 0; j < 5; j++) {
        c.fillStyle = color;
        c.fillRect(20, 32 + j * 8, 24, 1);
      }
    }
  });
  textures.set(key, tile);
  return tile;
}
export function drawCitadel(c: Ctx, world: Citadel, reduced: boolean) {
  const { player: p, realm: r } = world;
  const dx = Math.cos(p.angle),
    dy = Math.sin(p.angle);
  const width = c.canvas.width, height = c.canvas.height;
  const center = width / 2;
  const focal = Math.max(width * 0.61, height * 0.54);
  const horizon = height * 0.47 + (reduced ? 0 : Math.sin(world.stride) * 1.7);
  const sky = c.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, r.sky);
  sky.addColorStop(1, r.light);
  c.fillStyle = sky;
  c.fillRect(0, 0, width, horizon + 1);
  const floor = c.createLinearGradient(0, horizon, 0, height);
  floor.addColorStop(0, r.dark);
  floor.addColorStop(1, "#162834");
  c.fillStyle = floor;
  c.fillRect(0, horizon, width, height - horizon);
  // Perspective floor seams stay pinned to the world while the camera turns.
  c.lineWidth = 1;
  c.strokeStyle = "#b3d5db30";
  for (let i = 0; i < 12; i++)
    for (let axis = 0; axis < 2; axis++) {
      const a = axis ? { x: 0, y: i } : { x: i, y: 0 };
      const b = axis ? { x: 11, y: i } : { x: i, y: 7 };
      let d1 = (a.x - p.x) * dx + (a.y - p.y) * dy,
        d2 = (b.x - p.x) * dx + (b.y - p.y) * dy;
      if (d1 < 0.35 && d2 < 0.35) continue;
      let s1 = -(a.x - p.x) * dy + (a.y - p.y) * dx,
        s2 = -(b.x - p.x) * dy + (b.y - p.y) * dx;
      if (d1 < 0.35) {
        s1 += ((s2 - s1) * (0.35 - d1)) / (d2 - d1);
        d1 = 0.35;
      }
      if (d2 < 0.35) {
        s2 += ((s1 - s2) * (0.35 - d2)) / (d1 - d2);
        d2 = 0.35;
      }
      c.beginPath();
      c.moveTo(center + (focal * s1) / d1, horizon + (focal * 0.5) / d1);
      c.lineTo(center + (focal * s2) / d2, horizon + (focal * 0.5) / d2);
      c.stroke();
    }
  const wall = texture(world),
    depths = new Float32Array(Math.ceil(width / STRIPE));
  c.imageSmoothingEnabled = false;
  for (let x = 0; x < width; x += STRIPE) {
    const cam = (x + STRIPE / 2 - width / 2) / focal;
    const hit = trace(world, p.x, p.y, dx - dy * cam, dy + dx * cam);
    const wallHeight = focal / hit.depth;
    depths[x / STRIPE] = hit.depth;
    const top = horizon - wallHeight * 0.5;
    c.drawImage(
      wall,
      Math.min(63, Math.floor(hit.face * 64)),
      0,
      1,
      64,
      x,
      top,
      STRIPE + 0.1,
      wallHeight,
    );
    c.globalAlpha = Math.min(
      0.76,
      0.06 + hit.depth * 0.066 + (hit.side ? 0.13 : 0),
    );
    c.fillStyle = r.sky;
    c.fillRect(x, top, STRIPE, wallHeight);
    c.globalAlpha = 1;
  }
  const entities: { x: number; y: number; kind: string; wisp?: Wisp }[] = [
    ...world.crystals.map((p) => ({ ...p, kind: "shard" })),
    ...world.wisps
      .filter((w) => !w.stunned)
      .map((w) => ({ ...w, kind: "wisp", wisp: w })),
    { ...world.exit, kind: world.crystals.length ? "locked" : "gate" },
  ];
  const visible = entities
    .map((e) => ({
      ...e,
      z: (e.x - p.x) * dx + (e.y - p.y) * dy,
      side: -(e.x - p.x) * dy + (e.y - p.y) * dx,
    }))
    .filter((e) => e.z > 0.09)
    .sort((a, b) => b.z - a.z);
  for (const e of visible) {
    const gate = e.kind === "locked" || e.kind === "gate";
    const h = (focal / e.z) * (gate ? 0.96 : 0.67),
      w = h * 0.8;
    const left = center + (e.side * focal) / e.z - w / 2;
    const top =
      horizon +
      (focal * 0.5) / e.z -
      h -
      (gate
        ? 0
        : ((reduced ? 0.08 : 0.11 + 0.035 * Math.sin(world.time * 3 + e.x)) *
            focal) /
          e.z);
    const tile = sprite(world, e.kind);
    const start = Math.max(0, Math.floor(left / STRIPE)),
      end = Math.min(depths.length, Math.ceil((left + w) / STRIPE));
    let run = -1;
    for (let col = start; col <= end; col++) {
      if (col < end && e.z < depths[col]) {
        if (run < 0) run = col;
        continue;
      }
      if (run < 0) continue;
      c.save();
      c.beginPath();
      c.rect(run * STRIPE, 0, (col - run) * STRIPE, height);
      c.clip();
      c.drawImage(tile, left, top, w, h);
      c.restore();
      run = -1;
    }
  }
  // The pulse gauntlet and prism are drawn in camera space.
  const recoil = world.pulse / 0.19,
    bob = reduced ? 0 : Math.sin(world.stride * 0.5) * 3;
  const handScale = Math.min(width / 430, height / 310);
  const handX = width * 0.69, handY = height;
  c.save();
  c.translate(handX + bob, handY + recoil * 9);
  c.scale(handScale, handScale);
  c.translate(-342, -352);
  polygon(c, [288, 352, 310, 307, 337, 283, 362, 287, 422, 352], "#121d2a");
  polygon(c, [301, 352, 315, 311, 336, 299, 350, 307, 361, 352], r.stone);
  polygon(
    c,
    [318, 297, 324, 278, 342, 268, 359, 277, 367, 301, 345, 319],
    r.dark,
  );
  polygon(
    c,
    [321, 292, 328, 278, 342, 273, 350, 282, 344, 294, 331, 299],
    r.light,
  );
  polygon(c, [329, 285, 337, 263, 346, 281, 339, 294], r.bright);
  c.restore();
  const cx = center,
    cy = horizon;
  c.strokeStyle = "#e1fff3b8";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx - 8, cy);
  c.lineTo(cx - 3, cy);
  c.moveTo(cx + 3, cy);
  c.lineTo(cx + 8, cy);
  c.moveTo(cx, cy - 8);
  c.lineTo(cx, cy - 3);
  c.moveTo(cx, cy + 3);
  c.lineTo(cx, cy + 8);
  c.stroke();
  if (world.pulse) {
    if (!reduced)
      polygon(
        c,
        [handX - 6 * handScale, handY - 77 * handScale, cx - 3 * recoil, cy, cx + 3 * recoil, cy, handX + 2 * handScale, handY - 77 * handScale],
        r.bright,
      );
    c.strokeStyle = r.bright;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cx, cy, 6 + 13 * (1 - recoil), 0, Math.PI * 2);
    c.stroke();
  }
  if (world.ward || world.wardFlash) {
    const wardScale = reduced ? 1 : 1 + world.wardFlash * 0.12;
    c.save();
    c.translate(cx, cy);
    c.scale(wardScale, wardScale);
    c.strokeStyle = world.wardFlash ? "#c7fffd" : "#80ffcc";
    c.lineWidth = world.wardFlash ? 5 : 2;
    const radius = world.wardFlash ? 132 : 21;
    c.beginPath();
    for (let side = 0; side < 6; side++) {
      const a = ((side + 0.5) * Math.PI) / 3,
        x = radius * Math.cos(a),
        y = radius * Math.sin(a);
      if (side === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
    c.stroke();
    c.restore();
  }
  if (world.flash) {
    c.fillStyle = "#ff7b56";
    c.globalAlpha = world.flash * 0.44;
    c.fillRect(0, 0, width, height);
    c.globalAlpha = 1;
  }
  const cell = 5.5,
    mx = width - (world.realm.rows[0].length + 1) * cell - 10,
    my = 12;
  c.fillStyle = "#0b141de6";
  c.fillRect(mx - 4, my - 4, world.realm.rows[0].length * cell + 8, world.realm.rows.length * cell + 8);
  world.realm.rows.forEach((row, y) =>
    Array.from(row).forEach((ch, x) => {
      if (ch === "#") {
        c.fillStyle = r.light;
        c.fillRect(mx + x * cell, my + y * cell, cell - 0.45, cell - 0.45);
      }
    }),
  );
  for (const gem of world.crystals) {
    c.fillStyle = r.bright;
    c.fillRect(mx + gem.x * cell - 1.5, my + gem.y * cell - 1.5, 3, 3);
  }
  c.strokeStyle = world.crystals.length ? "#a59188" : r.glow;
  c.strokeRect(
    mx + world.exit.x * cell - 2,
    my + world.exit.y * cell - 2,
    4,
    4,
  );
  c.save();
  c.translate(mx + p.x * cell, my + p.y * cell);
  c.rotate(p.angle);
  polygon(c, [4, 0, -2.5, -2.5, -2.5, 2.5], "#fff");
  c.restore();
}
