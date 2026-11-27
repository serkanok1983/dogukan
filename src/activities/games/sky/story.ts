import type { SkyEvent, SkyWorld, Vec3 } from "./world";

export type StoryMark = Vec3 & { symbol: "left" | "right" | "bell" | "moon" | "sun" | "one" | "two" | "three" | "star" };
export type IslandStory = {
  friend: "pera" | "tikir" | "kopuk" | "lila" | "gumbur" | "poyraz";
  friendAt: Vec3;
  marks: readonly StoryMark[];
};

export function requiresStoryPunch(symbol: StoryMark["symbol"]): boolean {
  return symbol === "bell" || symbol === "one" || symbol === "two" || symbol === "three" || symbol === "star";
}

export function isStoryMarkReady(world: Pick<SkyWorld, "stage" | "storyDone">, index: number): boolean {
  const story = world.stage.story;
  const mark = story?.marks[index];
  if (!story || !mark || world.storyDone[index]) return false;
  if (story.friend === "tikir") return true;
  const step = world.storyDone.filter(Boolean).length;
  // Matching symbols are interchangeable until one of them has been used.
  return mark.symbol === story.marks[step]?.symbol;
}

export function advanceStory(world: SkyWorld, events: SkyEvent[]) {
  const { player, stage: { story } } = world;
  if (!story || world.storyDone.every(Boolean)) return;
  const near = player.grounded ? story.marks.findIndex(mark =>
    Math.abs(player.y - mark.y) < 0.35
    && Math.hypot(player.x - mark.x, player.z - mark.z) <= (requiresStoryPunch(mark.symbol) ? 1.55 : 1.05),
  ) : -1;
  const entering = near !== world.storyContact;
  world.storyContact = near;
  if (near < 0 || world.storyDone[near]) return;
  if (requiresStoryPunch(story.marks[near].symbol)) {
    const fist = player.action === "punch1" || player.action === "punch2"
      || player.action === "punch3" || player.action === "dash";
    if (!fist || world.storyLastStrike === world.attackId) return;
    world.storyLastStrike = world.attackId;
  } else if (!entering) {
    return;
  }
  if (isStoryMarkReady(world, near)) {
    world.storyDone[near] = true;
    events.push("storyStep");
  } else {
    events.push("storyMiss");
  }
}
