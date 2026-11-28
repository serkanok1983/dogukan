import { position, type Flight, type Rock } from "./flight";
export const sceneScale = (w: number, h: number) =>
  Math.min(w / 2.05, h / 1.62);
const TAU = Math.PI * 2;
const noise = (n: number) => {
  const d = Math.sin(n * 78.233 + 3.2) * 43758.54;
  return d - Math.floor(d);
};
type Point3 = [number, number, number];
const meshes = Array.from({ length: 31 }, (_, shape) => {
  const points: Point3[] = [[0, -0.94, 0]];
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 7; i++) {
      const angle = ((i + row * 0.5) * TAU) / 7,
        r = 0.72 + noise(shape * 17 + row * 7 + i) * 0.38;
      points.push([
        Math.cos(angle) * r,
        row - 0.5 + (noise(i + shape) - 0.5) * 0.22,
        Math.sin(angle) * r,
      ]);
    }
  }
  points.push([0.13, 1, -0.08]);
  const faces: number[][] = [];
  for (let i = 0; i < 7; i++) {
    const a = 1 + i,
      b = 1 + ((i + 1) % 7);
    faces.push([0, a, b], [a, a + 7, b], [b, a + 7, b + 7], [15, b + 7, a + 7]);
  }
  return { points, faces };
});
function rockMesh(
  c: CanvasRenderingContext2D,
  rock: Rock,
  x: number,
  y: number,
  size: number,
) {
  const mesh = meshes[rock.shape],
    sin = Math.sin(rock.spin),
    cos = Math.cos(rock.spin);
  const vertices = mesh.points.map(([vx, vy, vz]) => {
    const side = vx * cos - vz * sin,
      front = vx * sin + vz * cos;
    return [side, vy * 0.87 + front * 0.49, front * 0.87 - vy * 0.49];
  });
  const faces = mesh.faces
    .map((face, i) => ({
      face,
      i,
      z: face.reduce((n, v) => n + vertices[v][2], 0),
    }))
    .sort((a, b) => a.z - b.z);
  for (const { face, i } of faces.slice(10)) {
    const [a, b, d] = face.map((v) => vertices[v]);
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2];
    const vx = d[0] - a[0],
      vy = d[1] - a[1],
      vz = d[2] - a[2];
    const nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const light =
      ((-nx - ny * 1.7 + nz * 0.5) * Math.sign(nz)) /
      (Math.hypot(nx, ny, nz) || 1);
    const tone = 28 + light * 12 + noise(i + rock.shape) * 13;
    c.fillStyle = rock.fragment
      ? `hsl(169 70% ${tone + 20}%)`
      : `hsl(${light > 0.3 ? 28 : 252} ${light > 0.3 ? 46 : 19}% ${tone}%)`;
    c.beginPath();
    c.moveTo(x + a[0] * size, y + a[1] * size);
    c.lineTo(x + b[0] * size, y + b[1] * size);
    c.lineTo(x + d[0] * size, y + d[1] * size);
    c.closePath();
    c.strokeStyle = c.fillStyle;
    c.lineWidth = 0.9;
    c.fill();
    c.stroke();
  }
}
export function backdrop(w: number, h: number, wave: number) {
  const layer = document.createElement("canvas");
  layer.width = w;
  layer.height = h;
  const c = layer.getContext("2d");
  if (!c) return layer;
  c.fillStyle = "#060d20";
  c.fillRect(0, 0, w, h);
  const nebula = c.createLinearGradient(w * 0.1, h, w * 0.88, 0);
  const palettes = [
    ["#0d1737", "#154555", "#15192b"],
    ["#191637", "#44324d", "#161b32"],
    ["#111b39", "#23405c", "#1c1934"],
  ];
  const colors = palettes[(wave - 1) % palettes.length];
  [0, 0.53, 1].forEach((at, i) => nebula.addColorStop(at, colors[i]));
  c.fillStyle = nebula;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 380; i++) {
    const x = noise(i * 4) * w,
      y = noise(i * 4 + 1) * h,
      r = 0.3 + noise(i * 4 + 2) * 1.35;
    c.globalAlpha = 0.32 + noise(i * 4 + 3) * 0.68;
    c.fillStyle = i % 5 ? "#e2e9fa" : "#ffcb83";
    c.fillRect(x, y, r, r);
  }
  c.globalAlpha = 1;
  const px = w * 0.75,
    py = h * 0.24,
    pr = Math.min(w, h) * 0.15;
  c.save();
  c.translate(px, py);
  c.rotate(-0.33);
  const ring = (front: boolean) => {
    for (let k = 0; k < 18; k++) {
      c.beginPath();
      c.strokeStyle = `rgba(254,200,139,${0.16 + noise(k) * 0.47})`;
      c.lineWidth = Math.max(1, pr * 0.022);
      c.ellipse(
        0,
        0,
        pr * (1.31 + k * 0.036),
        pr * (0.34 + k * 0.009),
        0,
        front ? 0 : Math.PI,
        front ? Math.PI : TAU,
      );
      c.stroke();
    }
  };
  ring(false);
  c.save();
  c.beginPath();
  c.arc(0, 0, pr, 0, TAU);
  c.clip();
  c.fillStyle = "#edaa73";
  c.fillRect(-pr, -pr, 2 * pr, 2 * pr);
  for (let n = 0; n < 43; n++) {
    c.fillStyle = `rgba(101,48,66,${noise(n + 2) * 0.4})`;
    c.fillRect(
      -pr,
      -pr + (n * pr) / 21,
      2 * pr,
      pr * (0.024 + noise(n) * 0.055),
    );
  }
  const shade = c.createRadialGradient(
    -pr * 0.72,
    -pr * 0.6,
    pr * 0.2,
    -pr * 0.4,
    -pr * 0.44,
    pr * 1.7,
  );
  shade.addColorStop(0, "#ffe6bf66");
  shade.addColorStop(0.55, "#592c4508");
  shade.addColorStop(0.9, "#1c1d38ee");
  shade.addColorStop(1, "#0d1d31");
  c.fillStyle = shade;
  c.fillRect(-pr, -pr, 2 * pr, 2 * pr);
  c.restore();
  ring(true);
  c.restore();
  return layer;
}
export function renderFlight(
  c: CanvasRenderingContext2D,
  f: Flight,
  sky: HTMLCanvasElement,
  reduced: boolean,
) {
  const w = c.canvas.width,
    h = c.canvas.height,
    scale = sceneScale(w, h),
    ox = w / 2,
    oy = h / 2;
  c.drawImage(sky, 0, 0);
  if (!reduced)
    for (let i = 0; i < 58; i++) {
      const phase = (noise(i) + f.age * (0.06 + noise(i + 80) * 0.1)) % 1;
      const a = i * 2.4,
        dx = Math.cos(a) * w * 0.75,
        dy = Math.sin(a) * h * 0.75;
      const d = phase * phase;
      c.strokeStyle = `rgba(177,221,250,${phase * 0.69})`;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(ox + dx * d, oy + dy * d);
      c.lineTo(ox + dx * (d + 0.014 * phase), oy + dy * (d + 0.014 * phase));
      c.stroke();
    }
  if (f.gate) {
    const sz = 2.5 / (2 + f.gate.z), x = ox + f.gate.x * sz * scale, y = oy + f.gate.y * sz * scale;
    const r = .29 * sz * scale;
    c.save(); c.translate(x,y);
    c.lineWidth = Math.max(2,r*.16); c.strokeStyle="#195760";
    c.beginPath(); c.arc(0,0,r,0,Math.PI*2); c.stroke();
    c.lineWidth=Math.max(1.7,r*.055); c.strokeStyle="#87ffdb";
    c.beginPath(); c.arc(0,0,r,0,Math.PI*2); c.stroke();
    for(let i=0;i<8;i++){
      c.rotate(Math.PI/4); c.fillStyle=i%2?"#ffe6a0":"#69dfbe";
      c.fillRect(-r*.11,-r*1.09,r*.22,r*.13);
    }
    c.fillStyle="#e9ffe9"; c.beginPath();c.arc(0,0,2,0,Math.PI*2);c.fill();c.restore();
  }
  for (const rock of [...f.rocks].sort((a, b) => b.z - a.z)) {
    const p = position(rock);
    const x = ox + p.x * scale,
      y = oy + p.y * scale;
    rockMesh(c, rock, x, y, p.r * scale);
    if (
      !rock.fragment &&
      rock.z < 0.95 &&
      Math.hypot(p.x - f.pilot.x, p.y - f.pilot.y) < p.r + 0.2
    ) {
      c.strokeStyle = "#ffb65d";
      c.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        c.beginPath();
        c.arc(x, y, (p.r + 0.028) * scale, angle - 0.35, angle + 0.35);
        c.stroke();
      }
    }
  }
  for (const p of f.sparks) {
    c.globalAlpha = Math.min(1, p.life * 3);
    c.strokeStyle = p.color;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(ox + p.x * scale, oy + p.y * scale);
    c.lineTo(
      ox + (p.x - p.vx * 0.04) * scale,
      oy + (p.y - p.vy * 0.04) * scale,
    );
    c.stroke();
  }
  c.globalAlpha = 1;
  const tx = ox + f.pilot.x * scale,
    ty = oy + f.pilot.y * scale;
  if (f.beam > 0) {
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(ox + side * w * 0.44, h);
      c.lineTo(ox + f.shotAt.x * scale, oy + f.shotAt.y * scale);
      c.strokeStyle = "#38f7ff";
      c.lineWidth = 6;
      c.stroke();
      c.strokeStyle = "#efffff";
      c.lineWidth = 2;
      c.stroke();
    }
  }
  c.strokeStyle = f.shield > 0 ? "#97ffff" : "#ffc66d";
  c.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    c.beginPath();
    c.arc(tx, ty, Math.max(12, scale * 0.068), a + 0.15, a + 1.1);
    c.stroke();
  }
  if (f.echo > 0) {
    c.strokeStyle = "#b1ffec";
    c.globalAlpha = Math.min(1, f.echo * 3);
    c.lineWidth = 3;
    c.beginPath();
    c.arc(
      tx,
      ty,
      (reduced ? 0.2 : 0.08 + (0.85 - f.echo) * 0.85) * scale,
      0,
      TAU,
    );
    c.stroke();
    c.globalAlpha = 1;
  }
  c.fillStyle = "#f7ffff";
  c.fillRect(tx - 2, ty - 2, 4, 4);
  if (f.shield > 0 || f.grace > 0.9) {
    c.strokeStyle = f.shield > 0 ? "#77f4f9" : "#ff9471";
    c.lineWidth = 6;
    c.strokeRect(3, 3, w - 6, h - 6);
  }
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side < 0 ? 0 : w, h);
    c.scale(side < 0 ? 1 : -1, 1);
    c.fillStyle = "#172b40";
    c.strokeStyle = "#52758b";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, -h * 0.17);
    c.lineTo(w * 0.16, -h * 0.06);
    c.lineTo(w * 0.31, -h * 0.025);
    c.lineTo(w * 0.34, 0);
    c.lineTo(0, 0);
    c.closePath();
    c.fill();
    c.stroke();
    for (let j = 0; j < 5; j++) {
      c.fillStyle = j > 2 ? "#54949e" : "#bbfaff";
      c.fillRect(w * (0.026 + j * 0.017), -h * 0.052, w * 0.011, h * 0.014);
    }
    c.restore();
  }
}
