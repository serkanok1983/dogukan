import { SIZE, walkingRoute, type Valley } from "./valley";

type Step = { from: number; to: number; fromHeight: number; toHeight: number };
export type Chips = {
  id: number;
  height: number;
  kind: "dig" | "build";
  crystal: boolean;
  age: number;
};
export type ValleyMotion = { steps: Step[]; fraction: number; chips: Chips[] };
export const createMotion = (): ValleyMotion => ({
  steps: [],
  fraction: 0,
  chips: [],
});

export function queueMotion(
  motion: ValleyMotion,
  previous: Valley,
  next: Valley,
  tool: "walk" | "dig" | "build",
  target: number,
) {
  const path = walkingRoute(previous, next.pilot);
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1],
      to = path[i];
    motion.steps.push({
      from,
      to,
      fromHeight: previous.cells[from].h,
      toHeight: previous.cells[to].h,
    });
  }
  if (tool !== "walk") {
    motion.chips = motion.chips.slice(-5);
    motion.chips.push({
      id: target,
      kind: tool,
      height: next.cells[target].h,
      crystal: next.crystals > previous.crystals,
      age: 0,
    });
  }
}

export function advanceMotion(motion: ValleyMotion, seconds: number) {
  if (motion.steps.length) {
    motion.fraction += seconds * Math.max(6.5, motion.steps.length * 2.8);
    while (motion.fraction >= 1 && motion.steps.length) {
      motion.steps.shift();
      motion.fraction -= 1;
    }
    if (!motion.steps.length) motion.fraction = 0;
  }
  motion.chips.forEach((chips) => {
    chips.age += seconds;
  });
  motion.chips = motion.chips.filter((chips) => chips.age < 0.44);
  return !!(motion.steps.length || motion.chips.length);
}

export function movingPilot(motion?: ValleyMotion) {
  const step = motion?.steps[0];
  if (!step || !motion) return null;
  const t = motion.fraction,
    mix = (a: number, b: number) => a + (b - a) * t;
  return {
    anchor: t < 0.5 ? step.from : step.to,
    col: mix(step.from % SIZE, step.to % SIZE),
    row: mix(Math.floor(step.from / SIZE), Math.floor(step.to / SIZE)),
    height: mix(step.fromHeight, step.toHeight),
    bounce: Math.sin(t * Math.PI) * 0.17,
  };
}
