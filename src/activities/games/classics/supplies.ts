export type Crate = { x: number; y: number };
export function stepCrate(crate: Crate, playerX: number, playerY: number) {
  crate.y += 2.5;
  return Math.abs(crate.x - playerX) < 26 && Math.abs(crate.y - playerY) < 24;
}
export const frostFruit = (spawn: number) => spawn % 12 === 6;
export const fruitTimeScale = (frame: number, expires: number) =>
  frame < expires ? 0.54 : 1;
