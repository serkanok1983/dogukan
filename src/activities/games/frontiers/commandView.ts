import { DOCK, type CommandWorld, type Point } from "./command";

type Box = { x: number; y: number; width: number; height: number };
export function commandChart(area: Box) {
  const upright = area.height > area.width;
  const scale = Math.min(area.width / (upright ? 280 : 440), area.height / (upright ? 357 : 224));
  const cx = area.x + area.width / 2;
  const cy = area.y + area.height / 2;
  function project(p: Point) {
    const dx = p.x - 3, dy = p.y - 2.5;
    return upright
      ? { x: (17 * dx + 25 * dy) * scale + cx, y: (-35 * dx + 16 * dy + 13) * scale + cy }
      : { x: (dx - dy) * 34 * scale + cx, y: ((dx + dy) * 16 + 7) * scale + cy };
  }
  return { project, scale };
}
export type CommandChart = ReturnType<typeof commandChart>;
type Ctx = CanvasRenderingContext2D;
function poly(c: Ctx, points: number[], color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fill();
}
function ring(
  c: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  lw = 1,
) {
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.stroke();
}
function pedestal(c: Ctx, x: number, y: number, r: number, top: string) {
  const h = r * 0.42;
  poly(
    c,
    [x - r, y, x, y + h, x + r, y, x + r, y + 6, x, y + h + 6, x - r, y + 6],
    "#214450",
  );
  poly(c, [x, y + h, x + r, y, x + r, y + 6, x, y + h + 6], "#37666b");
  poly(c, [x - r, y, x, y - h, x + r, y, x, y + h], top);
  poly(c, [x - r, y, x, y + h, x + r, y, x, y + h - 2], "#c4d39c");
}
function tower(c: Ctx, x: number, y: number, s: CommandWorld, i: number) {
  const relay = s.relays[i],
    on = relay.charge >= 1,
    sel = s.target === i;
  pedestal(c, x, y, 24, s.mission.sand);
  if (sel || on) ring(c, x, y, 31, 13, on ? "#81ffe4" : "#fff594", 2);
  poly(
    c,
    [
      x - 10,
      y - 1,
      x - 8,
      y - 17,
      x,
      y - 24,
      x + 9,
      y - 18,
      x + 11,
      y - 1,
      x,
      y + 3,
    ],
    "#273f49",
  );
  poly(c, [x, y + 2, x, y - 20, x + 8, y - 17, x + 10, y - 2], "#526b67");
  c.fillStyle = on ? "#b6ffe8" : "#eca95f";
  c.fillRect(x - 2, y - 30, 4, 16);
  const light = on ? "#92ffee" : "#ffe898";
  poly(c, [x - 6, y - 29, x, y - 39, x + 7, y - 29, x, y - 21], light);
  if (relay.shipyard) {
    c.strokeStyle = "#ffce84";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x - 6, y - 9);
    c.lineTo(x + 4, y - 19);
    c.arc(x + 5, y - 20, 3, 0.4, 4.5);
    c.stroke();
  }
  if (on) {
    ring(c, x, y - 30, 11, 3, "#72ffe7");
  }
  if (relay.charge > 0 && !on) {
    c.fillStyle = "#172c3c";
    c.fillRect(x - 16, y + 11, 32, 5);
    c.fillStyle = "#8bffe4";
    c.fillRect(x - 15, y + 12, 30 * relay.charge, 3);
  }
}
function ship(
  c: Ctx,
  x: number,
  y: number,
  enemy: boolean,
  worker = false,
  loaded = false,
) {
  const base = enemy ? "#9b4950" : worker ? "#d78d45" : "#428aaf";
  const lit = enemy ? "#ff9a80" : worker ? "#ffe398" : "#a3e9ed";
  c.fillStyle = "#172c3944";
  c.beginPath();
  c.ellipse(x, y + 3, 9, 3, 0, 0, Math.PI * 2);
  c.fill();
  poly(
    c,
    [
      x - 10,
      y - 2,
      x - 6,
      y - 6,
      x + 6,
      y - 7,
      x + 12,
      y - 4,
      x + 6,
      y + 2,
      x - 5,
      y + 2,
    ],
    "#203744",
  );
  poly(
    c,
    [
      x - 10,
      y - 4,
      x - 5,
      y - 8,
      x + 7,
      y - 8,
      x + 12,
      y - 5,
      x + 3,
      y - 1,
      x - 5,
      y - 1,
    ],
    base,
  );
  poly(c, [x - 3, y - 7, x - 1, y - 13, x + 5, y - 12, x + 6, y - 8], lit);
  c.fillStyle = "#264452";
  c.fillRect(x, y - 11, 4, 2);
  if (loaded) {
    c.fillStyle = "#fff387";
    c.fillRect(x - 7, y - 11, 4, 4);
  }
  c.fillStyle = enemy ? "#ff9a83" : "#a2f9ff";
  c.fillRect(x - 10, y - 3, 3, 1);
}
function dock(c: Ctx, x: number, y: number, s: CommandWorld) {
  pedestal(c, x, y, 38, s.mission.grass);
  poly(
    c,
    [
      x - 22,
      y - 1,
      x - 22,
      y - 18,
      x - 5,
      y - 25,
      x + 11,
      y - 18,
      x + 11,
      y - 3,
      x - 6,
      y + 5,
    ],
    "#637b79",
  );
  poly(
    c,
    [x - 6, y + 5, x - 6, y - 10, x + 11, y - 18, x + 11, y - 3],
    "#344d59",
  );
  poly(
    c,
    [x - 25, y - 18, x - 8, y - 30, x + 12, y - 20, x - 6, y - 10],
    "#d4a26b",
  );
  c.fillStyle = "#bfffee";
  for (let i = 0; i < 3; i++)
    c.fillRect(x - 19 + i * 4, y - 14 + i * 1.8, 2, 4);
  c.fillStyle = "#d3b993";
  c.fillRect(x + 12, y - 33, 2, 27);
  poly(c, [x + 14, y - 33, x + 28, y - 30, x + 14, y - 25], "#85ffde");
}
function reef(
  c: Ctx,
  x: number,
  y: number,
  size: number,
  light: string,
  grass: string,
) {
  const r = size;
  poly(
    c,
    [
      x - r,
      y,
      x - r * 0.5,
      y - r * 0.48,
      x + r * 0.3,
      y - r * 0.56,
      x + r,
      y,
      x + r * 0.45,
      y + r * 0.38,
      x - r * 0.45,
      y + r * 0.35,
    ],
    "#38505a",
  );
  poly(
    c,
    [
      x - r,
      y - 2,
      x - r * 0.52,
      y - r * 0.55,
      x + r * 0.2,
      y - r * 0.68,
      x + r,
      y - 2,
      x + r * 0.4,
      y + r * 0.22,
      x - r * 0.45,
      y + r * 0.18,
    ],
    light,
  );
  poly(
    c,
    [
      x - r * 0.6,
      y - 3,
      x - r * 0.27,
      y - r * 0.55,
      x + r * 0.16,
      y - r * 0.62,
      x + r * 0.55,
      y - 2,
      x,
      y + r * 0.13,
    ],
    grass,
  );
  for (let i = 0; i < 2; i++) {
    const px = x + (i - 0.5) * r * 0.42,
      py = y - i * 4;
    poly(c, [px - 4, py - 3, px, py - r * 0.83, px + 4, py - 3], "#22484d");
    poly(c, [px, py - r * 0.83, px + 5, py - 4, px, py - 3], "#57826a");
  }
}
export function drawCommand(c: Ctx, s: CommandWorld, reduced: boolean, chart: CommandChart, width: number, height: number) {
  const { project, scale } = chart;
  const m = s.mission;
  const water = c.createLinearGradient(0, 0, width, height);
  water.addColorStop(0, "#101b32");
  water.addColorStop(0.48, m.sea);
  water.addColorStop(1, "#111c32");
  c.fillStyle = water;
  c.fillRect(0, 0, width, height);
  const clock = reduced ? 0 : s.time;
  for (let i = 0; i < Math.min(380, Math.ceil(width * height / 950)); i++) {
    const x = (i * 137.6 + Math.sin(clock * 0.44 + i) * 2) % width,
      y = (i * 72.7 + 19) % height;
    c.fillStyle = i % 3 ? "#b4e4df21" : "#b4e4df43";
    c.fillRect(x, y, 3 + (i % 9), 1);
  }
  // A faint isometric navigation grid shows the sea lanes.
  c.strokeStyle = "#a9e3df15";
  c.lineWidth = 1;
  for (let i = 0; i <= 7; i++) {
    const a = project({ x: i - 0.5, y: -0.5 }),
      b = project({ x: i - 0.5, y: 5.5 });
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
  }
  for (let j = 0; j <= 6; j++) {
    const a = project({ x: -0.5, y: j - 0.5 }),
      b = project({ x: 6.5, y: j - 0.5 });
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
  }
  const route = [DOCK, ...s.relays];
  c.save();
  c.strokeStyle = "#a5e7d77a";
  c.setLineDash([3, 6]);
  c.beginPath();
  route.forEach((p, i) => {
    const v = project(p);
    if (i === 0) c.moveTo(v.x, v.y);
    else c.lineTo(v.x, v.y);
  });
  c.stroke();
  c.restore();
  type Obj = { sort: number; draw: () => void };
  const objects: Obj[] = [];
  const add = (p: Point, draw: (x: number, y: number) => void) => {
    const v = project(p);
    objects.push({ sort: v.y, draw: () => {
      c.save();
      c.translate(v.x, v.y);
      c.scale(scale, scale);
      draw(0, 0);
      c.restore();
    } });
  };
  [
    [-0.7, 0.1, 26],
    [1.1, -1, 22],
    [4.1, -0.8, 28],
    [6.4, 0.3, 17],
    [-0.9, 3, 24],
    [2, 5.9, 28],
    [5.3, 5.5, 28],
    [7, 4.7, 20],
  ].forEach(([x, y, n]) => {
    add({ x, y }, (u, v) => reef(c, u, v, n, m.sand, m.grass));
  });
  add(DOCK, (x, y) => dock(c, x, y, s));
  s.relays.forEach((r, i) => add(r, (x, y) => tower(c, x, y, s, i)));
  add(s.ore, (x, y) => {
    pedestal(c, x, y, 22, m.grass);
    for (let i = 0; i < 3; i++) {
      const px = x - 9 + i * 8,
        py = y + (i % 2) * 4;
      poly(
        c,
        [
          px - 4,
          py - 2,
          px - 3,
          py - 13,
          px,
          py - 20,
          px + 5,
          py - 12,
          px + 5,
          py - 3,
          px,
          py,
        ],
        "#70e5d5",
      );
      poly(
        c,
        [px, py - 20, px + 5, py - 12, px + 5, py - 3, px, py],
        "#479ba2",
      );
    }
  });
  for (const u of s.squad)
    add(u, (x, y) => {
      if (!reduced) ring(c, x, y + 2, 11, 4, "#9ef6ed38", 1);
      ship(c, x, y + Math.sin(clock * 2 + u.id), false);
    });
  for (const d of s.drones)
    add(d, (x, y) => {
      if (!reduced) ring(c, x, y + 2, 11, 4, "#ff9d8438", 1);
      ship(c, x, y + Math.sin(clock * 2 + d.id), true);
    });
  add(s.workers, (x, y) => {
    if (!reduced) ring(c, x, y + 2, 10, 3.5, "#ffe59638", 1);
    ship(c, x, y, false, true, s.workers.carrying);
  });
  objects.sort((a, b) => a.sort - b.sort).forEach((o) => o.draw());
  for (const k of s.sparks) {
    const a = project(k.from),
      b = project(k.to);
    c.strokeStyle = k.beacon ? "#fff193" : k.hostile ? "#ffb78c" : "#affff5";
    c.lineWidth = (k.beacon ? 3.5 : 2) * scale;
    c.beginPath();
    c.moveTo(a.x, a.y - (k.beacon ? 30 : 5) * scale);
    c.lineTo(b.x, b.y - 5 * scale);
    c.stroke();
    ring(
      c,
      b.x,
      b.y - 5 * scale,
      4 + (1 - k.life / 0.22) * 4,
      3,
      k.hostile ? "#ffb78c" : "#affff5",
    );
  }
}
