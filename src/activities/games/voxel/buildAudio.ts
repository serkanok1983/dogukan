import { playActionCue } from "../actionAudio";
import type { Blueprint } from "./valley";

const buildCues = {
  block: "stoneBed",
  bridge: "deckBoards",
  stairs: "stoneSteps",
  workshop: "workshopRoof",
  crane: "winch",
} as const satisfies Record<Blueprint, Parameters<typeof playActionCue>[0]>;

export function playBuildSound(plan: Blueprint) {
  playActionCue(buildCues[plan]);
}
