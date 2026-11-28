export function racketReturn(
  ballY: number,
  paddleY: number,
  height: number,
  motion: number,
  speed: number,
) {
  const contact = Math.max(
    -1,
    Math.min(1, (2 * (ballY - paddleY)) / height - 1),
  );
  const spin = Math.max(-1, Math.min(1, motion / 8));
  const direction = Math.max(
    -1.05,
    Math.min(1.05, contact * 0.84 + spin * 0.24),
  );
  const pace = Math.min(19, Math.max(3.8, speed));
  return {
    dx: Math.cos(direction) * pace,
    dy: Math.sin(direction) * pace,
    spin,
  };
}
