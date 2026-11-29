import { angleDelta, CIRCUITS, ROAD, roadAt, type CircuitId } from "./circuit";
import { clamp, GP_CARS, type PrixCar, type Prix } from "./race";
import { addTrackside } from "./trackside";

type Point = { x: number; y: number; z: number };
type Pixel = { x: number; y: number; depth: number };
type Project = (x: number, y: number, z: number) => Pixel;
type Surface = ReturnType<typeof roadAt>;
const TREE = ["#1b4941", "#285e4c", "#3b7351"];
type Landscape = {
  sky: string;
  haze: string;
  sun: string;
  ridge: [string, string];
  relief: number;
  ground: [string, string, string];
  grass: [string, string];
  kerb: string;
};
const headland: Landscape = {
  sky: "#476e83",
  haze: "#dfdbbb",
  sun: "#f3eac1",
  ridge: ["#a3b0a1", "#7e9082"],
  relief: 0.22,
  ground: ["#899b8b", "#7c916c", "#71865d"],
  grass: ["#89986a", "#87966a"],
  kerb: "#b85137",
};
const landscapes: Record<CircuitId, Landscape> = {
  fener: headland,
  kemer: { ...headland, kerb: "#408c83" },
  tuz: {
    sky: "#4b718e",
    haze: "#f9d4ad",
    sun: "#ffe5b4",
    ridge: ["#b2acb0", "#b9aca0"],
    relief: 0.09,
    ground: ["#c8c4af", "#e0d5bc", "#c3baa4"],
    grass: ["#ded5b9", "#dbd1b6"],
    kerb: "#5082a1",
  },
  tersane: {
    sky: "#111b36",
    haze: "#895e79",
    sun: "#fff2da",
    ridge: ["#514961", "#35394d"],
    relief: 0.09,
    ground: ["#354957", "#3b4651", "#3a4650"],
    grass: ["#485963", "#465660"],
    kerb: "#dc922f",
  },
  yayla: {
    sky: "#698bb4",
    haze: "#ffc99e",
    sun: "#ffefba",
    ridge: ["#ce9a84", "#a77568"],
    relief: 0.24,
    ground: ["#ba9070", "#d7a27d", "#b88160"],
    grass: ["#d9a67f", "#d7a07a"],
    kerb: "#298d94",
  },
};
const carShape: Record<
  PrixCar,
  [width: number, height: number, length: number]
> = {
  mercan: [1, 1, 1],
  kartal: [1.14, 0.73, 1.13],
  bora: [0.93, 1.25, 0.91],
  akim: [1.13, 0.81, 1.06],
  tufan: [1.08, 1.32, 1.07],
};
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
  const [width, height, length] = carShape[model];
  const at = (x: number, y: number, z: number) => {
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
  if (model !== "akim" && model !== "tufan") {
    for (const side of [-1, 1])
      box("#172229", side * 0.67 - 0.045, 0.77, -2.0, 0.09, 0.36, 0.19);
    box("#242f36", -1.13, 1.12, -2.19, 2.26, 0.087, 0.38, "#556066");
  }
  if (model === "akim") {
    box("#28434d", -0.49, 1.32, -0.46, 0.98, 0.05, 0.86, "#466c79");
    for (const side of [-1, 1]) {
      const x = side * 1.01;
      face(color, [x, 0.75, -2.15], [x, 1.17, -1.4], [x, 0.79, 0.45]);
      box("#152e3a", x - 0.09, 0.29, -2.16, 0.18, 0.19, 2.36);
    }
  }
  if (model === "tufan") {
    // The tray sits below the roll bar and is open to the chase camera.
    box("#364348", -0.95, 0.85, -2.02, 1.9, 0.045, 1.14, "#38474c");
    for (const x of [-1.02, 0.91]) box(color, x, 0.81, -2.07, 0.11, 0.25, 1.2);
    box(color, -1.02, 0.81, -2.1, 2.04, 0.23, 0.12);
    for (const x of [-0.85, 0.74])
      box("#242f37", x, 0.86, -0.99, 0.11, 0.68, 0.14);
    box("#33414a", -0.85, 1.47, -1.01, 1.7, 0.09, 0.17);
    for (const x of [-0.56, 0.4])
      box("#ffefb0", x, 1.56, -0.98, 0.16, 0.13, 0.12);
    const rim = (side: number, radius: number, y: number): Vertex => [
      -0.2 + Math.cos((side * Math.PI) / 4) * radius,
      y,
      -1.53 + Math.sin((side * Math.PI) / 4) * radius,
    ];
    for (let side = 0; side < 8; side++) {
      face(
        "#242d32",
        rim(side, 0.39, 0.89),
        rim(side + 1, 0.39, 0.89),
        rim(side + 1, 0.39, 1.05),
        rim(side, 0.39, 1.05),
      );
      face(
        "#303c40",
        rim(side, 0.39, 1.05),
        rim(side + 1, 0.39, 1.05),
        rim(side + 1, 0.17, 1.05),
        rim(side, 0.17, 1.05),
      );
      face(
        "#929b98",
        rim(side, 0.17, 1.05),
        rim(side + 1, 0.17, 1.05),
        [-0.2, 0.99, -1.53],
      );
    }
  }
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
    if (model === "akim")
      rearTrim(-0.92, 0.65, 1.84, 0.07, brake ? "#fff5d7" : "#ff6760");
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
  const land = landscapes[s.track];
  const night = s.track === "tersane";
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
  c.fillStyle = s.track === "fener" ? "#94b9bf" : land.ridge[1];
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
    const gradient = c.createLinearGradient(0, 0, 0, horizon);
    gradient.addColorStop(0, land.sky);
    gradient.addColorStop(1, land.haze);
    c.fillStyle = gradient;
    c.fillRect(0, 0, w, horizon + 2);
    const x = w * (0.55 + 0.34 * Math.sin(yaw + 0.9)),
      y = horizon * 0.44;
    if (night) {
      c.fillStyle = "#d3dce9";
      for (let star = 0; star < 72; star++) {
        const angle = angleDelta(star * 2.39996, yaw);
        if (Math.abs(angle) > 0.74) continue;
        c.fillRect(
          w * (0.5 + angle / 1.48),
          horizon * (0.06 + ((star * 43) % 67) / 100),
          1.6,
          1.6,
        );
      }
    }
    c.fillStyle = land.sun;
    c.beginPath();
    c.arc(x, y, h * (night ? 0.027 : 0.043), 0, Math.PI * 2);
    c.fill();
    for (let layer = 0; layer < 2; layer++) {
      c.beginPath();
      c.moveTo(-4, horizon + 5);
      for (let i = 0; i <= 64; i++) {
        const angle = yaw + (i / 64 - 0.5) * 1.3;
        const jag =
          (0.5 +
            0.5 * Math.cos(angle * (s.track === "tuz" ? 7 : 11) + layer * 3)) *
            0.56 +
          (0.5 + 0.5 * Math.cos(angle * 19 + 1)) * 0.33 +
          (0.5 + 0.5 * Math.sin(angle * 47)) * 0.11;
        c.lineTo(
          (i * w) / 64,
          horizon - h * land.relief * jag * (layer ? 0.58 : 1),
        );
      }
      c.lineTo(w, horizon + 6);
      c.closePath();
      c.fillStyle = land.ridge[layer];
      c.fill();
    }
    if (night) {
      // A ring of dock buildings and navigation lights stays fixed to the world as the camera turns.
      for (let block = 0; block < 44; block++) {
        const angle = angleDelta((block * 2 * Math.PI) / 44, yaw);
        if (Math.abs(angle) > 0.87) continue;
        const left = w * (0.5 + angle / 1.48);
        const width = w * (0.035 + ((block * 7) % 6) * 0.009);
        const top = horizon - h * (0.014 + ((block * 11) % 9) * 0.005);
        c.fillStyle = "#293744";
        c.fillRect(left, top, width, horizon - top + 4);
        c.fillStyle = block % 3 ? "#dbb17c" : "#8bb7bd";
        for (let window = 1; window <= 4; window++) {
          if ((window + block) % 3)
            c.fillRect(left + (width * window) / 5, top + 2, width * 0.1, 1.4);
        }
      }
    }
  }
  const verge = c.createLinearGradient(
    0,
    horizon + h * 0.01,
    0,
    horizon + h * 0.21,
  );
  verge.addColorStop(0, "#87999100");
  verge.addColorStop(0.24, land.ground[0]);
  verge.addColorStop(0.66, land.ground[1]);
  verge.addColorStop(1, land.ground[2]);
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
    band(near, far, -ROAD - 8, ROAD + 8, land.grass[alt ? 0 : 1]);
    band(
      near,
      far,
      -ROAD - 3.6,
      ROAD + 3.6,
      night ? "#65727a" : alt ? "#beab85" : "#c0ac87",
    );
    band(near, far, -ROAD - 0.6, ROAD + 0.6, alt ? "#f5e3bb" : land.kerb);
    band(
      near,
      far,
      -ROAD,
      ROAD,
      night ? (alt ? "#38414d" : "#39424f") : alt ? "#555b5e" : "#575d60",
    );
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
      (s.track === "fener" || s.track === "kemer") &&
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

  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  if (!reduced && !s.done) {
    // Çakıl veya sert viraj yükünde arka tekerlek tozu / dumanı.
    const gravel = Math.abs(s.offset) > ROAD;
    if (gravel || s.tireLoad > 0.58) {
      const carPos = pixel(r, s.offset);
      if (carPos.depth > 2) {
        const spread = (focal / carPos.depth) * 0.92;
        c.fillStyle = gravel ? "#decba478" : "#e2e8f052";
        for (const side of [-1, 1]) {
          const jitter = Math.sin(s.time * 22 + side) * 3;
          c.beginPath();
          c.ellipse(
            carPos.x + side * spread + jitter,
            carPos.y - 2,
            8 + s.tireLoad * 8,
            4 + s.tireLoad * 4,
            0,
            0,
            Math.PI * 2,
          );
          c.fill();
        }
      }
    }
    // Rüzgâr koridoru (drafting) veya yüksek hızda Lotus tarzı hız çizgileri.
    if (s.drafting || s.speed > 35) {
      const intensity = s.drafting
        ? 0.55
        : Math.min(0.38, (s.speed - 35) / 45);
      c.save();
      c.strokeStyle = s.drafting ? "#9ef7e8" : "#fff7dc";
      c.globalAlpha = intensity;
      c.lineCap = "round";
      for (let i = 0; i < 10; i++) {
        const phase = (s.time * 2.6 + i * 0.11) % 1;
        const side = i % 2 ? 1 : -1;
        const x0 = w * 0.5 + side * w * (0.24 + phase * 0.24);
        const y0 = horizon + (h - horizon) * (0.18 + phase * 0.72);
        c.lineWidth = 1 + phase * 2;
        c.beginPath();
        c.moveTo(x0, y0);
        c.lineTo(x0 + side * w * 0.045 * phase, y0 + h * 0.055 * phase);
        c.stroke();
      }
      c.restore();
    }
  }
}
