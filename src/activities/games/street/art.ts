export const VIEW_W = 640;
export const VIEW_H = 410;
export type Brush = CanvasRenderingContext2D;

export function polygon(
  c: Brush,
  color: string | CanvasGradient,
  points: number[],
) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fill();
}

export function ellipse(
  c: Brush,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

export function line(c: Brush, color: string, width: number, points: number[]) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.stroke();
}

export function gradient(
  c: Brush,
  y: number,
  bottom: number,
  ...colors: string[]
) {
  const fill = c.createLinearGradient(0, y, 0, bottom);
  colors.forEach((color, i) =>
    fill.addColorStop(i / (colors.length - 1), color),
  );
  return fill;
}
