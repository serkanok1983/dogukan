const ROUTE = [
  [0.72, 0.25],
  [0.28, 0.5],
  [0.66, 0.77],
] as const;
export const newRelay = () => ({ passed: 0, shield: false });
export function relayTarget(
  level: number,
  passed: number,
  w: number,
  h: number,
) {
  if (passed >= ROUTE.length) return null;
  const [x, y] = ROUTE[(passed + level) % ROUTE.length];
  return { x: x * w, y: y * h };
}
export function flyThrough(
  state: ReturnType<typeof newRelay>,
  level: number,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const target = relayTarget(level, state.passed, w, h);
  if (!target || Math.hypot(x - target.x, y - target.y) > 24) return 0;
  state.passed++;
  if (state.passed === ROUTE.length) {
    state.shield = true;
    return 120;
  }
  return 25;
}
