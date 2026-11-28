export const FLEETS = ["Keşif filosu", "Hilal filosu", "İkiz kanat"] as const;
export function formation(level: number) {
  const style = level % FLEETS.length;
  return Array.from({ length: 21 }, (_, index) => {
    const row = Math.floor(index / 7),
      col = index % 7,
      wing = Math.abs(col - 3);
    const x = 0.08 + 0.12 * col + (style === 2 ? (row % 2 ? 0.025 : 0) : 0);
    const y =
      0.08 +
      row * 0.1 +
      (style === 1
        ? 0.09 - wing * 0.03
        : style === 2
          ? Math.abs(wing - 1.6) * 0.03
          : 0);
    return { x, y, alive: true, type: row };
  });
}
// Position within the visible corridor throughout a comet's descent.
export const cometX = (origin: number, y: number) =>
  Math.max(0.07, Math.min(0.93, origin + Math.sin(y * 7.2) * 0.23));
