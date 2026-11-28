type Ctx = CanvasRenderingContext2D;
type Bumper = { x: number; y: number; r: number; color: string };
type Ball = { x: number; y: number; vx: number; vy: number; r: number };
const BEND_Y = 94;
const BEND_RADIUS = 54;
export type Shot = { distance: number; speed: number };
export function launchShot(power: number): Shot {
  return { distance: 0, speed: 780 + Math.max(0, Math.min(1, power)) * 440 };
}

// The plunger lane feeds a quarter-turn above the bumpers before open-table physics takes over.
export function rideShooter(ball: Ball, shot: Shot, dt: number, width = 900, height = 560) {
  const SHOOTER_X = width - 42, SHOOTER_Y = height - 54;
  shot.distance += shot.speed * dt;
  const straight = SHOOTER_Y - BEND_Y;
  if (shot.distance < straight) {
    ball.x = SHOOTER_X;
    ball.y = SHOOTER_Y - shot.distance;
    return false;
  }
  const angle = Math.min(Math.PI / 2, (shot.distance - straight) / BEND_RADIUS);
  ball.x = SHOOTER_X - BEND_RADIUS + BEND_RADIUS * Math.cos(angle);
  ball.y = BEND_Y - BEND_RADIUS * Math.sin(angle);
  if (angle < Math.PI / 2) return false;
  ball.vx = -(290 + (shot.speed - 780) * 0.77);
  ball.vy = 0;
  return true;
}

const constellations = [0b10101, 0b01011, 0b11100, 0b10011, 0b01101] as const;
export const newConstellation = () => ({
  round: 0,
  lamps: constellations[0] as number,
  lit: 0,
});
export function strikeSatellite(
  state: ReturnType<typeof newConstellation>,
  index: number,
) {
  if (!(state.lamps & (1 << index))) return 0;
  state.lamps &= ~(1 << index);
  state.lit++;
  if (state.lamps) return 50;
  state.round++;
  state.lit = 0;
  state.lamps = constellations[state.round % constellations.length];
  return 360;
}
export function targetStar(c: Ctx, b: Bumper) {
  const x = b.x,
    y = b.y - b.r - 17;
  c.fillStyle = "#ffe99a";
  c.strokeStyle = "#574428";
  c.lineWidth = 2;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      r = i % 2 ? 5 : 14;
    const px = x + Math.sin(a) * r,
      py = y - Math.cos(a) * r;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.stroke();
  c.fill();
}
export const GUIDES = [
  { ax: 7, ay: 361, bx: 294, by: 494 },
  { ax: 831, ay: 365, bx: 602, by: 494 },
];
export function reflectGuide(b: Ball, g: (typeof GUIDES)[number]) {
  const dx = g.bx - g.ax,
    dy = g.by - g.ay;
  const t = Math.max(
    0,
    Math.min(1, ((b.x - g.ax) * dx + (b.y - g.ay) * dy) / (dx * dx + dy * dy)),
  );
  const px = g.ax + t * dx,
    py = g.ay + t * dy;
  const d = Math.hypot(b.x - px, b.y - py),
    radius = b.r + 5;
  if (d >= radius || d === 0) return false;
  const nx = (b.x - px) / d,
    ny = (b.y - py) / d;
  const approach = b.vx * nx + b.vy * ny;
  b.x = px + nx * (radius + 0.1);
  b.y = py + ny * (radius + 0.1);
  if (approach >= 0) return false;
  b.vx -= 1.57 * approach * nx;
  b.vy -= 1.57 * approach * ny;
  return true;
}
function line(
  c: Ctx,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width: number,
) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}
function oval(
  c: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string | CanvasGradient,
) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}
function rim(
  c: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  width: number,
  angle = 0,
) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  c.stroke();
}
export function tableArt(bumpers: readonly Bumper[], W: number, H: number, guides: typeof GUIDES) {
  const plate = document.createElement("canvas");
  plate.width = W;
  plate.height = H;
  const SHOOTER_X = W - 42;
  const c = plate.getContext("2d")!;
  const surface = c.createLinearGradient(0, 0, W, H);
  surface.addColorStop(0, "#243b50");
  surface.addColorStop(0.48, "#111f39");
  surface.addColorStop(1, "#30404d");
  c.fillStyle = surface;
  c.fillRect(0, 0, W, H);
  for (let i = -5; i < 14; i++)
    line(c, W * .45 + (i - 4) * 31, -6, W * .45 + (i - 4) * 120, H + 6, "#89b3be22", 1);
  for (const y of [34, 61, 95, 138, 190, 254, 334, 430, 548])
    line(c, 0, y * H / 560, W - 64, y * H / 560, "#96bad226", 1.5);
  for (let i = 0; i < 133; i++) {
    const x = (i * 147.43 + 39) % (W - 76),
      y = (i * 112.81 + 11) % (H - 25);
    c.fillStyle = i % 5 ? "#c0e4e05c" : "#f9dcb3a6";
    c.fillRect(x, y, i % 5 ? 1.7 : 3, i % 5 ? 1.7 : 3);
  }
  // Screen-printed orbital chart and Saturn beneath the hardware.
  c.save();
  c.translate(W * .47, H * .59);
  c.rotate(-0.24);
  for (const r of [40, 66, 104, 149]) rim(c, 0, 0, r, r * 0.49, "#7ab8bc55", 2);
  const planet = c.createLinearGradient(0, -36, 0, 36);
  planet.addColorStop(0, "#b19e81");
  planet.addColorStop(0.48, "#657e85");
  planet.addColorStop(1, "#2a485c");
  oval(c, 0, 0, 52, 32, planet);
  c.save();
  c.beginPath();
  c.ellipse(0, 0, 52, 32, 0, 0, 7);
  c.clip();
  for (let n = 0; n < 7; n++)
    line(
      c,
      -54,
      -30 + n * 9,
      58,
      -17 + n * 9,
      n % 2 ? "#e7ca8b55" : "#335e7755",
      4 + (n % 3),
    );
  c.restore();
  rim(c, 0, 0, 81, 13, "#d0bf8f", 4, 0.06);
  c.restore();
  const metal = c.createLinearGradient(0, 0, 0, 20);
  metal.addColorStop(0, "#dbeddf");
  metal.addColorStop(0.3, "#7e93a4");
  metal.addColorStop(0.56, "#35495d");
  metal.addColorStop(1, "#8ca8aa");
  c.fillStyle = metal;
  c.fillRect(0, 1, W - 65, 13);
  for (const g of guides) {
    c.lineCap = "round";
    line(c, g.ax, g.ay + 8, g.bx, g.by + 8, "#0b1425", 17);
    line(c, g.ax, g.ay, g.bx, g.by, "#546575", 12);
    line(c, g.ax, g.ay - 2, g.bx, g.by - 2, "#bcd1cc", 6);
    line(c, g.ax, g.ay - 4, g.bx, g.by - 4, "#fcce89", 2);
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      oval(
        c,
        g.ax + (g.bx - g.ax) * t,
        g.ay + (g.by - g.ay) * t + 13,
        4,
        2.5,
        "#95f5df",
      );
    }
  }
  for (const bp of bumpers) {
    oval(c, bp.x + 4, bp.y + 9, bp.r + 9, bp.r - 1, "#0a1429ae");
    oval(c, bp.x, bp.y + 4, bp.r + 3, bp.r + 1, "#263948");
    rim(c, bp.x, bp.y + 2, bp.r + 2, bp.r - 1, "#95acb1", 4);
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4;
      oval(
        c,
        bp.x + Math.cos(a) * (bp.r + 10),
        bp.y + Math.sin(a) * (bp.r + 8),
        2.2,
        2,
        "#eedaaa",
      );
    }
  }
  const lane = c.createLinearGradient(W - 66, 0, W, 0);
  lane.addColorStop(0, "#bbc6c4");
  lane.addColorStop(0.06, "#3a4b59");
  lane.addColorStop(0.24, "#17263a");
  lane.addColorStop(0.84, "#314052");
  lane.addColorStop(1, "#b4c4bf");
  c.fillStyle = lane;
  c.fillRect(W - 66, 0, 66, H);
  // Curved steel channel, open to the left at the top of the playfield.
  c.save();
  c.lineCap = "round";
  for (const width of [38, 32]) {
    c.strokeStyle = width === 38 ? "#99abaf" : "#203344";
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(SHOOTER_X, BEND_Y + 16);
    c.arc(SHOOTER_X - BEND_RADIUS, BEND_Y, BEND_RADIUS, 0, -Math.PI / 2, true);
    c.lineTo(SHOOTER_X - BEND_RADIUS - 30, BEND_Y - BEND_RADIUS);
    c.stroke();
  }
  c.restore();
  for (let i = 0; i < 22; i++) {
    c.fillStyle = i % 4 ? "#78969a" : "#d2d3b9";
    c.fillRect(W - 17, 19 + i * (H - 50) / 22, i % 4 ? 5 : 9, 2);
  }
  for (let i = 0; i < 3; i++) {
    const y = 109 + i * 43;
    c.beginPath();
    c.moveTo(W - 50, y + 9);
    c.lineTo(W - 39, y);
    c.lineTo(W - 28, y + 9);
    c.strokeStyle = "#b9d2bd";
    c.lineWidth = 3;
    c.stroke();
  }
  return plate;
}
export function launcher(c: Ctx, power: number, width = 900, height = 560) {
  c.save();
  c.translate(width - 900, height - 560);
  const head = 521 + power * 21;
  for (let i = 0; i < 6; i++) {
    const y = head + 5 + ((555 - head) * i) / 6;
    line(c, 849, y, 876, y + 3, "#b9c6c4", 2);
  }
  c.fillStyle = "#657783";
  c.fillRect(846, head, 33, 6);
  c.fillStyle = "#e9cf8d";
  c.fillRect(846, head, 33, 2);
  c.fillStyle = "#e7bd72";
  c.fillRect(838, 520 - power * 330, 4, power * 330);
  c.restore();
}
export function bumper(c: Ctx, b: Bumper, light: number) {
  const r = b.r,
    y = b.y - light * 3;
  const chrome = c.createLinearGradient(0, y - r, 0, y + r);
  chrome.addColorStop(0, "#e3eddb");
  chrome.addColorStop(0.23, b.color);
  chrome.addColorStop(0.55, "#46596b");
  chrome.addColorStop(0.78, "#1e2b43");
  chrome.addColorStop(1, "#d5c59b");
  oval(c, b.x, y, r, r * 0.91, chrome);
  oval(c, b.x, y - 3, r * 0.78, r * 0.66, "#1d3041");
  const glow = c.createRadialGradient(b.x - 8, y - 13, 2, b.x, y - 2, r * 0.68);
  glow.addColorStop(0, light ? "#ffffff" : "#fffae5");
  glow.addColorStop(0.33, b.color);
  glow.addColorStop(1, "#374457");
  oval(c, b.x, y - 5, r * 0.65, r * 0.55, glow);
  rim(c, b.x, y - 5, r * 0.66, r * 0.55, "#f4e2ac", 1.8);
  if (light > 0.02) {
    c.save();
    c.globalAlpha = light;
    rim(
      c,
      b.x,
      y,
      r + 3 + (1 - light) * 22,
      (r + 3 + (1 - light) * 22) * 0.88,
      b.color,
      2 + light * 2,
    );
    c.restore();
  }
}
export function paddle(
  c: Ctx,
  x: number,
  y: number,
  angle: number,
  color: string,
  held: boolean,
  length = 104,
) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(length / 104, 1);
  c.lineCap = "round";
  line(c, 0, 4, 103, 4, "#102333", 23);
  line(c, 0, 0, 104, 0, color, 22);
  line(c, 2, -3, 101, -3, held ? "#fff2c0" : "#bfd3d1", 9);
  line(c, 3, -5, 99, -5, "#f8ffeb", 2.5);
  oval(c, 0, 0, 14, 14, "#86999a");
  oval(c, 0, 0, 9, 9, "#2b3e4a");
  oval(c, -1, -2, 4, 4, "#d5dec4");
  c.restore();
}
export function chromeBall(c: Ctx, b: Ball) {
  oval(c, b.x + 4, b.y + 6, b.r, b.r * 0.7, "#081426aa");
  const metal = c.createRadialGradient(
    b.x - b.r * 0.38,
    b.y - b.r * 0.52,
    0.7,
    b.x,
    b.y,
    b.r,
  );
  metal.addColorStop(0, "#fff");
  metal.addColorStop(0.18, "#f1fffc");
  metal.addColorStop(0.43, "#bdced1");
  metal.addColorStop(0.58, "#7896a1");
  metal.addColorStop(0.7, "#314861");
  metal.addColorStop(1, "#a7c0c6");
  oval(c, b.x, b.y, b.r, b.r, metal);
}
