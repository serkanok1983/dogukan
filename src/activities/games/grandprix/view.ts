import { angleDelta, CIRCUITS, ROAD, roadAt } from "./circuit";
import { clamp, GP_CARS, type PrixCar, type Prix } from "./race";
import { addTrackside } from "./trackside";

type Point = { x: number; y: number; z: number };
type Pixel = { x: number; y: number; depth: number };
type Project = (x: number, y: number, z: number) => Pixel;
type Surface = ReturnType<typeof roadAt>;
const TREE = ["#1b4941", "#285e4c", "#3b7351"];
const STEP = 4;
const groundPoint = (r: Surface, side: number, height = 0): Point => ({
  x: r.x + side * r.nx,
  y: r.y + height,
  z: r.z + side * r.nz,
});
function flat(c: CanvasRenderingContext2D, color: string, points: Pixel[]) {
  const near = 0.25;
  if (points.some((p) => p.depth < near)) {
    if (points.every((p) => p.depth < near)) return;
    const clipped: Pixel[] = [];
    let last = points[points.length - 1];
    for (const p of points) {
      if (p.depth < near !== last.depth < near) {
        const t = (near - last.depth) / (p.depth - last.depth);
        clipped.push({
          x: (last.x * last.depth * (1 - t) + p.x * p.depth * t) / near,
          y: (last.y * last.depth * (1 - t) + p.y * p.depth * t) / near,
          depth: near,
        });
      }
      if (p.depth >= near) clipped.push(p);
      last = p;
    }
    points = clipped;
  }
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) c.lineTo(points[i].x, points[i].y);
  c.closePath();
  c.fill();
}
function paintCar(
  c: CanvasRenderingContext2D,
  project: Project,
  r: Surface,
  offset: number,
  turn: number,
  color: string,
  brake: boolean,
  model: PrixCar = "mercan",
) {
  const base = groundPoint(r, offset),
    a = r.yaw + turn,
    co = Math.cos(a),
    si = Math.sin(a);
  const at = (x: number, y: number, z: number) => {
    const width = model === "kartal" ? 1.14 : model === "bora" ? 0.93 : 1;
    const height = model === "kartal" ? 0.73 : model === "bora" ? 1.25 : 1;
    const length = model === "kartal" ? 1.13 : model === "bora" ? 0.91 : 1;
    return project(
      base.x + x * width * co + z * length * si,
      base.y + y * height,
      base.z - x * width * si + z * length * co,
    );
  };
  const center = at(0, 0, 0);
  if (center.depth < 3) return;
  type Vertex = [number, number, number];
  const faces: { color: string; points: Pixel[]; depth: number }[] = [];
  function face(ink: string, ...vertices: Vertex[]) {
    const points = vertices.map(([x, y, z]) => at(x, y, z));
    const part = {
      color: ink,
      points,
      depth: points.reduce((sum, p) => sum + p.depth, 0) / points.length,
    };
    faces.push(part);
    return part;
  }
  function box(
    ink: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    top = ink,
  ) {
    face(ink, [x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]);
    face(ink, [x, y, z + d], [x, y, z], [x, y + h, z], [x, y + h, z + d]);
    face(
      ink,
      [x + w, y, z],
      [x + w, y, z + d],
      [x + w, y + h, z + d],
      [x + w, y + h, z],
    );
    face(
      top,
      [x, y + h, z],
      [x + w, y + h, z],
      [x + w, y + h, z + d],
      [x, y + h, z + d],
    );
  }
  flat(c, "#121c23a8", [
    at(-1.18, 0.025, -2.05),
    at(1.18, 0.025, -2.05),
    at(1.18, 0.025, 2.35),
    at(-1.18, 0.025, 2.35),
  ]);
  for (const side of [-1, 1]) {
    for (const axle of [-1.35, 1.25])
      box(
        "#161c22",
        side < 0 ? -1.07 : 0.76,
        0.08,
        axle - 0.35,
        0.31,
        0.58,
        0.7,
        "#28343a",
      );
  }
  box("#252b30", -1.03, 0.26, -2.06, 2.06, 0.23, 4.12);
  const rear = face(
    color,
    [-1.04, 0.43, -2.05],
    [1.04, 0.43, -2.05],
    [0.99, 0.85, -1.87],
    [-0.99, 0.85, -1.87],
  );
  for (const side of [-1, 1]) {
    face(
      color,
      [side * 1.04, 0.42, -2.04],
      [side * 1.03, 0.42, 1.94],
      [side * 0.92, 0.74, 2.04],
      [side * 0.99, 0.85, -1.87],
    );
    face(
      "#ffffff45",
      [side * 1.046, 0.6, -1.92],
      [side * 1.04, 0.56, 1.8],
      [side * 1.035, 0.62, 1.85],
      [side * 1.045, 0.68, -1.7],
    );
  }
  face(
    color,
    [-0.99, 0.85, -1.87],
    [0.99, 0.85, -1.87],
    [0.92, 0.74, 2.04],
    [-0.92, 0.74, 2.04],
  );
  for (const side of [-1, 1]) {
    face(
      "#f5e9cb",
      [side * 0.23, 0.855, -1.86],
      [side * 0.42, 0.855, -1.86],
      [side * 0.36, 0.75, 1.96],
      [side * 0.18, 0.75, 1.96],
    );
  }
  face(
    "#19333e",
    [-0.83, 0.87, -1.08],
    [0.83, 0.87, -1.08],
    [0.66, 1.35, -0.43],
    [-0.66, 1.35, -0.43],
  );
  face(
    "#78a5b3",
    [-0.68, 0.98, -0.97],
    [0.77, 0.98, -0.97],
    [0.63, 1.26, -0.57],
    [0.06, 1.26, -0.57],
  );
  for (const side of [-1, 1])
    face(
      "#203643",
      [side * 0.83, 0.85, -1.1],
      [side * 0.79, 0.81, 1.12],
      [side * 0.58, 1.31, 0.45],
      [side * 0.66, 1.35, -0.43],
    );
  face(
    "#316070",
    [-0.79, 0.81, 1.12],
    [0.79, 0.81, 1.12],
    [0.58, 1.31, 0.45],
    [-0.58, 1.31, 0.45],
  );
  face(
    color,
    [-0.66, 1.35, -0.43],
    [0.66, 1.35, -0.43],
    [0.58, 1.31, 0.45],
    [-0.58, 1.31, 0.45],
  );
  for (const side of [-1, 1]) {
    box("#172229", side * 0.67 - 0.045, 0.77, -2.0, 0.09, 0.36, 0.19);
  }
  box("#242f36", -1.13, 1.12, -2.19, 2.26, 0.087, 0.38, "#556066");
  if (model === "kartal") {
    for (const side of [-1, 1]) {
      box(color, side * 1.13 - 0.11, 0.45, -1.98, 0.22, 0.67, 1.28);
      box("#182d37", side * 1.1 - 0.07, 0.87, -2.14, 0.14, 0.42, 0.45);
    }
    box("#324854", -1.27, 1.25, -2.29, 2.54, 0.1, 0.48);
    box(color, -0.045, 1.31, -1.61, 0.09, 0.28, 1.29);
  }
  if (model === "bora") {
    box("#253840", -0.72, 1.32, -0.55, 1.44, 0.09, 0.92);
    for (const x of [-0.48, -0.17, 0.17, 0.48])
      box("#d5dfbe", x - 0.1, 1.42, 0.2, 0.2, 0.13, 0.14);
    for (const x of [-0.98, 0.8])
      box("#313238", x, 0.035, -1.9, 0.18, 0.28, 0.07);
  }
  faces.sort((a, b) => b.depth - a.depth);
  function rearTrim(
    x: number,
    y: number,
    width: number,
    height: number,
    ink: string,
  ) {
    const z = -2.05 + (y - 0.43) * (0.18 / 0.42);
    flat(c, ink, [
      at(x, y, z),
      at(x + width, y, z),
      at(x + width, y + height, z + height * 0.43),
      at(x, y + height, z + height * 0.43),
    ]);
  }
  for (const part of faces) {
    flat(c, part.color, part.points);
    if (part !== rear) continue;
    rearTrim(-0.97, 0.56, 1.94, 0.18, "#443633");
    for (const x of [-0.9, 0.45]) {
      rearTrim(x, 0.585, 0.45, 0.122, brake ? "#ffc98a" : "#ef654f");
      rearTrim(x + 0.06, 0.65, 0.33, 0.033, brake ? "#fff4b7" : "#ffb887");
    }
    rearTrim(-0.18, 0.58, 0.36, 0.12, "#eee2c6");
  }
}
export function renderPrix(
  c: CanvasRenderingContext2D,
  s: Prix,
  sky: HTMLImageElement | null,
  braking: boolean,
) {
  const { length: LENGTH, roadAt } = CIRCUITS[s.track];
  const w = c.canvas.width,
    h = c.canvas.height;
  if (!w || !h) return;
  const focal = Math.min(w * 0.88, h * 1.1),
    horizon = h * 0.405,
    follow = Math.max(8.4, (focal * 3.65) / (h * 0.37)),
    cameraHeight = (follow * h * 0.37) / focal;
  const r = roadAt(s.distance),
    base = groundPoint(r, s.offset * 0.72);
  const ahead = roadAt(s.distance + Math.min(16, s.speed * 0.34));
  const yaw =
      r.yaw +
      clamp(angleDelta(ahead.yaw, r.yaw) * 0.34, -0.16, 0.16) +
      s.angle * 0.23,
    sin = Math.sin(yaw),
    cos = Math.cos(yaw);
  const camX = base.x - follow * Math.sin(r.yaw),
    camZ = base.z - follow * Math.cos(r.yaw),
    camY = r.y + cameraHeight;
  const project: Project = (x, y, z) => {
    const dx = x - camX,
      dz = z - camZ,
      depth = dx * sin + dz * cos || 0.000001,
      scale = focal / depth;
    return {
      x: w * 0.5 + (dx * cos - dz * sin) * scale,
      y: horizon + (camY - y) * scale,
      depth,
    };
  };
  c.fillStyle = "#94b9bf";
  c.fillRect(0, 0, w, h);
  if (s.track === "fener" && sky?.complete && sky.naturalWidth) {
    const imageH = horizon * 1.26,
      imageW = Math.max(
        w * 1.35,
        (imageH * sky.naturalWidth) / sky.naturalHeight,
      ),
      sampleH = (imageH * sky.naturalWidth) / imageW,
      sampleY = Math.max(0, sky.naturalHeight * 0.83 - sampleH * 0.81);
    const sampleW = (w * sky.naturalWidth) / imageW;
    // Follow the headland as the camera turns. The whole viewport remains inside one panorama.
    const sampleX =
      (sky.naturalWidth - sampleW) * (0.5 + 0.48 * Math.sin(yaw - 0.6));
    c.drawImage(sky, sampleX, sampleY, sampleW, sampleH, 0, 0, w, imageH);
  }
  if (s.track !== "fener") {
    const salt = s.track === "tuz",
      gradient = c.createLinearGradient(0, 0, 0, horizon);
    gradient.addColorStop(0, salt ? "#4b718e" : "#476e83");
    gradient.addColorStop(1, salt ? "#f9d4ad" : "#dfdbbb");
    c.fillStyle = gradient;
    c.fillRect(0, 0, w, horizon + 2);
    const x = w * (0.55 + 0.34 * Math.sin(yaw + 0.9)),
      y = horizon * 0.44;
    c.fillStyle = salt ? "#ffe5b4" : "#f3eac1";
    c.beginPath();
    c.arc(x, y, h * 0.043, 0, Math.PI * 2);
    c.fill();
    for (let layer = 0; layer < 2; layer++) {
      c.beginPath();
      c.moveTo(-4, horizon + 5);
      for (let i = 0; i <= 64; i++) {
        const angle = yaw + (i / 64 - 0.5) * 1.3;
        const jag =
          (0.5 + 0.5 * Math.cos(angle * (salt ? 7 : 11) + layer * 3)) * 0.56 +
          (0.5 + 0.5 * Math.cos(angle * 19 + 1)) * 0.33 +
          (0.5 + 0.5 * Math.sin(angle * 47)) * 0.11;
        c.lineTo(
          (i * w) / 64,
          horizon - h * (salt ? 0.09 : 0.22) * jag * (layer ? 0.58 : 1),
        );
      }
      c.lineTo(w, horizon + 6);
      c.closePath();
      c.fillStyle = salt
        ? layer
          ? "#b9aca0"
          : "#b2acb0"
        : layer
          ? "#7e9082"
          : "#a3b0a1";
      c.fill();
    }
  }
  const verge = c.createLinearGradient(
    0,
    horizon + h * 0.01,
    0,
    horizon + h * 0.21,
  );
  verge.addColorStop(0, "#87999100");
  verge.addColorStop(0.24, s.track === "tuz" ? "#c8c4af" : "#899b8b");
  verge.addColorStop(0.66, s.track === "tuz" ? "#e0d5bc" : "#7c916c");
  verge.addColorStop(1, s.track === "tuz" ? "#c3baa4" : "#71865d");
  c.fillStyle = verge;
  c.fillRect(0, horizon + h * 0.01, w, h);
  function pixel(row: Surface, x: number, height = 0) {
    const p = groundPoint(row, x, height);
    return project(p.x, p.y, p.z);
  }
  function band(
    near: Surface,
    far: Surface,
    a: number,
    b: number,
    ink: string,
    height = 0,
  ) {
    flat(c, ink, [
      pixel(near, a, height),
      pixel(near, b, height),
      pixel(far, b, height),
      pixel(far, a, height),
    ]);
  }
  const objects: { depth: number; draw: () => void }[] = [];
  const start = Math.floor((s.distance - follow - 6) / STEP);
  const rows = Math.ceil((185 + follow) / STEP);
  let far = roadAt((start + rows) * STEP);
  for (let i = start + rows - 1; i >= start; i--) {
    const d = i * STEP,
      near = roadAt(d),
      roadS = ((d % LENGTH) + LENGTH) % LENGTH;
    const alt = Math.abs(i % 2) === 0;
    band(
      near,
      far,
      -ROAD - 8,
      ROAD + 8,
      s.track === "tuz"
        ? alt
          ? "#ded5b9"
          : "#dbd1b6"
        : alt
          ? "#89986a"
          : "#87966a",
    );
    band(near, far, -ROAD - 3.6, ROAD + 3.6, alt ? "#beab85" : "#c0ac87");
    band(
      near,
      far,
      -ROAD - 0.6,
      ROAD + 0.6,
      alt
        ? "#f5e3bb"
        : s.track === "kemer"
          ? "#408c83"
          : s.track === "tuz"
            ? "#5082a1"
            : "#b85137",
    );
    band(near, far, -ROAD, ROAD, alt ? "#555b5e" : "#575d60");
    for (const side of [-1, 1]) {
      band(near, far, side * ROAD, side * (ROAD - 0.14), "#e1dfca");
      band(
        near,
        far,
        side * (ROAD + 3.65),
        side * (ROAD + 3.74),
        i % 3 ? "#889294" : "#aab5b2",
        0.52,
      );
      const p = pixel(near, side * (ROAD + 3.72), 0.47),
        q = pixel(far, side * (ROAD + 3.72), 0.47);
      flat(c, "#738183", [
        p,
        q,
        pixel(far, side * (ROAD + 3.72), 0.68),
        pixel(near, side * (ROAD + 3.72), 0.68),
      ]);
    }
    if (roadS < STEP || roadS >= LENGTH - STEP) {
      const line = roadAt(d - (roadS < STEP ? roadS : roadS - LENGTH));
      let edge = line;
      for (let stripe = 0; stripe < 2; stripe++) {
        const nextEdge = roadAt(
          d - (roadS < STEP ? roadS : roadS - LENGTH) + (stripe + 1) * 0.65,
        );
        for (let j = 0; j < 18; j++) {
          const width = (2 * ROAD) / 18;
          band(
            edge,
            nextEdge,
            -ROAD + j * width,
            -ROAD + (j + 1) * width,
            (j + stripe) % 2 ? "#f7efd6" : "#292f36",
          );
        }
        edge = nextEdge;
      }
    }
    if (roadS < 43 && Math.abs(i % 2) === 0)
      for (const side of [-1, 1])
        band(near, far, side * 2.15, side * 2.24, "#e5ddbd");
    if (
      s.track !== "tuz" &&
      Math.abs(i % 4) === 0 &&
      roadS > 89 &&
      roadS < LENGTH - 16
    ) {
      const side = i % 8 === 0 ? 1 : -1;
      const pos = pixel(near, side * (ROAD + 7 + Math.abs(i % 4)));
      if (pos.depth > 2 && pos.x > -w * 0.2 && pos.x < w * 1.2) {
        const size = focal / pos.depth;
        objects.push({
          depth: pos.depth,
          draw: () => {
            const height = 4.1 + Math.abs(i % 5) * 0.5,
              x = pos.x,
              y = pos.y;
            c.fillStyle = "#514d39";
            c.fillRect(
              x - size * 0.13,
              y - height * size,
              0.26 * size,
              height * size,
            );
            for (let k = 0; k < 3; k++) {
              c.fillStyle = TREE[k];
              c.beginPath();
              c.moveTo(
                x - (1.5 - k * 0.29) * size,
                y - (1.1 + k * 0.86) * size,
              );
              c.lineTo(x + 0.09 * size, y - (3.4 + k * 0.85) * size);
              c.lineTo(
                x + (1.42 - k * 0.27) * size,
                y - (1.1 + k * 0.86) * size,
              );
              c.fill();
            }
          },
        });
      }
    }
    if (Math.abs(near.curve) > 0.018 && Math.abs(i % 6) === 0) {
      const dir = Math.sign(near.curve),
        p = pixel(near, -dir * (ROAD + 3.1)),
        k = focal / Math.max(p.depth, 1);
      if (p.depth > 3)
        objects.push({
          depth: p.depth,
          draw: () => {
            c.fillStyle = "#424945";
            c.fillRect(p.x - k * 0.08, p.y - k * 2.15, 0.16 * k, 2.15 * k);
            c.fillStyle = "#f7c86e";
            c.fillRect(p.x - k * 0.76, p.y - k * 2.3, k * 1.52, k * 0.91);
            c.fillStyle = "#293437";
            c.beginPath();
            c.moveTo(p.x - dir * 0.3 * k, p.y - 2.24 * k);
            c.lineTo(p.x + dir * 0.36 * k, p.y - 1.84 * k);
            c.lineTo(p.x - dir * 0.3 * k, p.y - 1.48 * k);
            c.closePath();
            c.fill();
          },
        });
    }
    far = near;
  }
  addTrackside(
    objects,
    s.distance,
    s.lights,
    s.time,
    focal,
    w,
    project,
    (ink, points) => flat(c, ink, points),
    s.track,
  );
  for (const car of s.rivals) {
    let gap = car.distance - s.distance;
    if (gap < LENGTH / -2) gap += LENGTH;
    if (gap > LENGTH / 2) gap -= LENGTH;
    if (gap < -follow + 2 || gap > 165) continue;
    const row = roadAt(car.distance),
      pos = pixel(row, car.offset);
    objects.push({
      depth: pos.depth,
      draw: () => paintCar(c, project, row, car.offset, 0, car.color, false),
    });
  }
  objects.push({
    depth: project(base.x, r.y, base.z).depth,
    draw: () =>
      paintCar(
        c,
        project,
        r,
        s.offset,
        s.angle,
        GP_CARS[s.car].color,
        braking,
        s.car,
      ),
  });
  objects.sort((a, b) => b.depth - a.depth);
  for (const object of objects) object.draw();
}
