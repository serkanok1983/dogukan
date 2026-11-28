import type { Blueprint } from "./valley";

type Point = [number, number];
type Tint = readonly [string, string, string];
const timber: Tint = ["#f2bc73", "#ab6b43", "#704b39"];
const rock: Tint = ["#c4d1c6", "#849d99", "#546f70"];
const dark: Tint = ["#637b78", "#425f62", "#334b50"];
const copper: Tint = ["#ffd87c", "#d7964f", "#a6683b"];
const mint: Tint = ["#8ddfc4", "#448e84", "#326b68"];
function face(c: CanvasRenderingContext2D, vertices: Point[], fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  vertices.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}

/** Build the miniature and the placed model from the same isometric pieces. */
export function structure(
  c: CanvasRenderingContext2D,
  plan: Blueprint,
  x: number,
  y: number,
  t: number,
  turn = 0,
) {
  const project = (u: number, v: number, z: number): Point => {
    for (let i = 0; i < turn; i++) [u, v] = [-v, u];
    return [x + (u - v) * t, y + (u + v) * t * 0.51 - z * t * 0.57];
  };
  const box = (
    u: number,
    v: number,
    z: number,
    w: number,
    d: number,
    h: number,
    p: Tint,
  ) => {
    const [cx, cy] = project(u, v, z + h);
    const a = ((turn % 2 ? d : w) * t) / 2,
      b = ((turn % 2 ? w : d) * t) / 2,
      drop = h * t * 0.57;
    const back: Point = [cx - a + b, cy - (a + b) * 0.51],
      right: Point = [cx + a + b, cy + (a - b) * 0.51];
    const front: Point = [cx + a - b, cy + (a + b) * 0.51],
      left: Point = [cx - a - b, cy + (-a + b) * 0.51];
    face(
      c,
      [left, front, [front[0], front[1] + drop], [left[0], left[1] + drop]],
      p[1],
    );
    face(
      c,
      [front, right, [right[0], right[1] + drop], [front[0], front[1] + drop]],
      p[2],
    );
    face(c, [back, right, front, left], p[0]);
  };
  const line = (a: Point, b: Point, color: string, width: number) => {
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = Math.max(1, t * width);
    c.moveTo(...a);
    c.lineTo(...b);
    c.stroke();
  };
  switch (plan) {
    case "block":
      box(0, 0, 0, 0.96, 0.96, 1, rock);
      break;
    case "bridge":
      for (const side of [-0.37, 0.37]) {
        for (const end of [-0.38, 0.38])
          box(side, end, -1, 0.12, 0.12, 0.86, timber);
        box(side, 0, -0.28, 0.12, 1, 0.18, dark);
      }
      for (let i = -2; i <= 2; i++)
        box(0, i * 0.2, -0.14, 0.94, 0.185, 0.14, timber);
      for (const side of [-0.41, 0.41]) {
        for (const end of [-0.38, 0.38])
          box(side, end, 0, 0.08, 0.08, 0.39, copper);
        line(
          project(side, -0.38, 0.34),
          project(side, 0.38, 0.34),
          "#a8774d",
          0.055,
        );
      }
      break;
    case "stairs": {
      const order = turn >= 2 ? [3, 2, 1, 0] : [0, 1, 2, 3];
      for (const i of order) {
        const at = -0.35 + i * 0.233,
          height = 0.18 * (4 - i);
        box(0, at, 0, 0.88, 0.236, height, rock);
        box(0, at + 0.087, height, 0.87, 0.05, 0.055, copper);
      }
      break;
    }
    case "workshop":
      box(0, 0, 0, 0.89, 0.77, 0.14, dark);
      box(0, 0, 0.14, 0.73, 0.6, 0.61, timber);
      // Three stepped metal roof courses overhang a timber workbench.
      for (let i = 0; i < 3; i++)
        box(0, 0, 0.75 + i * 0.14, 0.98, 0.83 - i * 0.22, 0.15, mint);
      box(0.26, -0.14, 1.01, 0.14, 0.14, 0.42, dark);
      box(0, 0.27, 0.14, 0.46, 0.18, 0.39, dark);
      box(0, 0.35, 0.5, 0.68, 0.28, 0.11, copper);
      break;
    case "crane":
      box(0, 0, 0, 0.85, 0.85, 0.18, rock);
      box(-0.13, 0, 0.18, 0.32, 0.32, 0.24, dark);
      box(-0.13, 0, 0.42, 0.17, 0.17, 1.1, copper);
      for (let i = 0; i < 3; i++)
        box(-0.13, 0, 0.54 + i * 0.31, 0.22, 0.22, 0.068, dark);
      box(-0.02, 0, 1.52, 0.97, 0.21, 0.17, copper);
      box(-0.43, 0, 1.44, 0.25, 0.3, 0.28, dark);
      line(project(-0.28, 0, 1.69), project(-0.13, 0, 1.98), "#78534b", 0.055);
      line(project(-0.13, 0, 1.98), project(0.43, 0, 1.69), "#78534b", 0.055);
      line(project(0.39, 0, 1.53), project(0.39, 0, 0.92), "#453e42", 0.045);
      box(0.39, 0, 0.68, 0.27, 0.27, 0.25, ["#ffb489", "#cf6a49", "#a44c3e"]);
      break;
  }
}
