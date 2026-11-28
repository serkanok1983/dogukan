import { playActionCue, type ActionCue } from "../../actionAudio";

const sound = {
  wood: "timberChop",
  stone: "stoneBed",
  ore: "oreVein",
  craft: "forgeTool",
  build: "deckBoards",
  remove: "fracture",
  door: "cabinHinge",
  jump: "sandStep",
  blocked: "gear",
} as const satisfies Record<string, ActionCue>;

export function playFrontierSound(kind: keyof typeof sound) {
  const pitch = kind === "wood" || kind === "ore" || kind === "stone" ? 0.94 + Math.random() * 0.12 : 1;
  playActionCue(sound[kind], pitch);
}
