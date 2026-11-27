import { PALETTE } from "./mesh";
import { rgb } from "./geometry";
import type { Layer } from "./render";

type Vertex = [number, number, number];

function clipNear(points: Vertex[]) {
  if (points.every((p) => p[2] >= 0.2)) return points;
  const clipped: Vertex[] = [];
  for (let i = 0; i < 3; i++) {
    const a = points[i],
      b = points[(i + 1) % 3];
    if (a[2] >= 0.2) clipped.push(a);
    if (a[2] >= 0.2 !== b[2] >= 0.2) {
      const fraction = (0.2 - a[2]) / (b[2] - a[2]);
      clipped.push([
        a[0] + (b[0] - a[0]) * fraction,
        a[1] + (b[1] - a[1]) * fraction,
        0.2,
      ]);
    }
  }
  return clipped;
}

function raster(
  a: Vertex,
  b: Vertex,
  c: Vertex,
  pixels: Uint32Array,
  depth: Float32Array,
  w: number,
  h: number,
  color: number,
) {
  const xMin = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))),
    xMax = Math.min(w - 1, Math.floor(Math.max(a[0], b[0], c[0])));
  const yMin = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))),
    yMax = Math.min(h - 1, Math.floor(Math.max(a[1], b[1], c[1])));
  if (xMax < xMin || yMax < yMin) return;
  const area = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
  if (Math.abs(area) < 1e-6) return;
  const ux = (b[1] - c[1]) / area,
    uy = (c[0] - b[0]) / area,
    vx = (c[1] - a[1]) / area,
    vy = (a[0] - c[0]) / area;
  for (let y = yMin; y <= yMax; y++) {
    let u = ux * (xMin - c[0]) + uy * (y - c[1]),
      v = vx * (xMin - c[0]) + vy * (y - c[1]);
    for (let x = xMin; x <= xMax; x++, u += ux, v += vx) {
      if (u < 0 || v < 0 || u + v > 1) continue;
      const index = y * w + x;
      const z = c[2] + u * (a[2] - c[2]) + v * (b[2] - c[2]);
      if (z > depth[index]) {
        pixels[index] = color;
        depth[index] = z;
      }
    }
  }
}

// Low-resolution software depth buffer for devices with disabled WebGL. The
// same world meshes and perspective keep ledges, feet and bridge planks aligned.
export function software(ctx: CanvasRenderingContext2D): Layer {
  const back = document.createElement("canvas");
  const screen = back.getContext("2d", { alpha: false })!;
  let frame: ImageData | undefined,
    pixels = new Uint32Array(0),
    depth = new Float32Array(0);
  return {
    draw(c, stage, terrain, bridges, actors) {
      const ratio = Math.min(1, 560 / Math.max(c.w, c.h));
      const w = Math.max(1, Math.round(c.w * ratio)),
        h = Math.max(1, Math.round(c.h * ratio)),
        f = c.focal * ratio;
      if (!frame || frame.width !== w || frame.height !== h) {
        back.width = w;
        back.height = h;
        frame = screen.createImageData(w, h);
        pixels = new Uint32Array(frame.data.buffer as ArrayBuffer);
        depth = new Float32Array(w * h);
      }
      const fog = rgb(PALETTE[stage.biome].horizon),
        sky = rgb(PALETTE[stage.biome].sky),
        sea =
          stage.biome === "harbor" ||
          stage.biome === "echo" ||
          stage.biome === "aurora"
            ? sky
            : rgb("#a7cfd4");
      function packed(r: number, g: number, b: number) {
        return (
          (255 << 24) |
          (Math.round(b * 255) << 16) |
          (Math.round(g * 255) << 8) |
          Math.round(r * 255)
        );
      }
      const horizon = h / 2 - Math.tan(c.pitch) * f;
      for (let y = 0; y < h; y++) {
        const blend = Math.min(
          1,
          Math.abs(y - horizon) / (y < horizon ? Math.max(1, horizon) : h / 2),
        );
        const target = y < horizon ? sky : sea;
        const color = fog.map((v, n) => v + (target[n] - v) * blend);
        pixels.fill(packed(color[0], color[1], color[2]), y * w, (y + 1) * w);
      }
      if (stage.biome === "aurora") {
        const bearing = Math.atan2(c.sine, c.cosine);
        const mixColor = (
          pixel: number,
          r: number,
          g: number,
          b: number,
          t: number,
        ) => {
          const oldR = pixel & 255,
            oldG = (pixel >>> 8) & 255,
            oldB = (pixel >>> 16) & 255;
          return (
            (255 << 24) |
            (Math.round(oldB + (b - oldB) * t) << 16) |
            (Math.round(oldG + (g - oldG) * t) << 8) |
            Math.round(oldR + (r - oldR) * t)
          );
        };
        // Shade two adjacent columns together. The foreground geometry still uses the full depth buffer.
        for (let x = 0; x < w; x += 2) {
          const a = bearing + Math.atan((x - w / 2) / f);
          const curtain =
            0.16 + 0.068 * Math.sin(a * 3 + 0.4) + 0.03 * Math.sin(a * 7 - 0.6);
          const y0 = horizon - f * curtain,
            strength = 0.63 + 0.12 * Math.cos(a * 24);
          const start = Math.max(0, Math.floor(y0 - f * 0.2)),
            end = Math.min(h, Math.ceil(y0 + f * 0.077));
          for (let y = start; y < end; y++) {
            const d = (y0 - y) / f;
            const mint = Math.max(0, 1 - Math.abs(d) / 0.076);
            const violet = Math.max(0, 1 - Math.abs(d - 0.087) / 0.11);
            const offset = y * w + x;
            let px = mixColor(
              pixels[offset],
              143,
              138,
              194,
              violet * violet * (3 - 2 * violet) * 0.33,
            );
            px = mixColor(
              px,
              97,
              207,
              171,
              mint * mint * (3 - 2 * mint) * strength,
            );
            pixels[offset] = px;
            if (x + 1 < w) pixels[offset + 1] = px;
          }
        }
      }
      depth.fill(0);
      const sp = Math.sin(c.pitch),
        cp = Math.cos(c.pitch);
      for (const data of [terrain, bridges, actors]) {
        for (let i = 0; i < data.length; i += 18) {
          const vertices: Vertex[] = [];
          for (let j = i; j < i + 18; j += 6) {
            const dx = data[j] - c.x,
              dy = data[j + 1] - c.y,
              dz = data[j + 2] - c.z;
            const forward = dx * c.sine + dz * c.cosine;
            vertices.push([
              dx * c.cosine - dz * c.sine,
              dy * cp + forward * sp,
              forward * cp - dy * sp,
            ]);
          }
          if (vertices.every((p) => p[2] < 0.2)) continue;
          const pts = clipNear(vertices);
          const distance =
            (vertices[0][2] + vertices[1][2] + vertices[2][2]) / 3;
          const haze = Math.max(0, Math.min(0.82, (distance - 12) / 100));
          const color = packed(
            data[i + 3] * (1 - haze) + fog[0] * haze,
            data[i + 4] * (1 - haze) + fog[1] * haze,
            data[i + 5] * (1 - haze) + fog[2] * haze,
          );
          for (const p of pts) {
            p[2] = 1 / p[2];
            p[0] = w / 2 + p[0] * f * p[2];
            p[1] = h / 2 - p[1] * f * p[2];
          }
          for (let k = 1; k + 1 < pts.length; k++)
            raster(pts[0], pts[k], pts[k + 1], pixels, depth, w, h, color);
        }
      }
      screen.putImageData(frame, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(back, 0, 0, c.w, c.h);
    },
    dispose() {},
  };
}
