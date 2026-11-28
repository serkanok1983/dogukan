export const WIDTH = 468;
export const HEIGHT = 366;
export const VECTORS = {
  left: [-1, 0],
  right: [1, 0],
  up: [0, -1],
  down: [0, 1],
} as const;
export type Direction = keyof typeof VECTORS;
export type Phase = "playing" | "won" | "lost";
export type Signal =
  | "quiet"
  | "dig"
  | "trace"
  | "freeze"
  | "thaw"
  | "relay"
  | "dodge"
  | "seal"
  | "core"
  | "fall"
  | "push"
  | "hit"
  | "locked";
export type GridState = {
  level: number;
  score: number;
  phase: Phase;
  player: number;
  clock: number;
};
export type Cabinet<G extends GridState> = {
  slug: string;
  title: string;
  hint: string;
  moveDelay: number;
  make: (level: number) => G;
  name: (game: G) => string;
  status: (game: G) => string;
  objective: (game: G) => string;
  move: (game: G, direction: Direction) => Signal;
  tick: (game: G, seconds: number) => Signal;
  draw: (ctx: CanvasRenderingContext2D, game: G, reduced: boolean) => void;
  point: (game: G) => [number, number];
};

export function polygon(
  ctx: CanvasRenderingContext2D,
  fill: string,
  points: number[][],
) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (const [i, point] of points.entries()) {
    if (i === 0) ctx.moveTo(point[0], point[1]);
    else ctx.lineTo(point[0], point[1]);
  }
  ctx.closePath();
  ctx.fill();
}
