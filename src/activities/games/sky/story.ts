import type { SkyEvent, SkyWorld, Vec3 } from "./world";

export type StoryMark = Vec3 & { symbol: "left" | "right" | "bell" | "moon" | "sun" };
export type IslandStory = {
  friend: "pera" | "tikir" | "kopuk";
  friendAt: Vec3;
  marks: readonly StoryMark[];
};

export function isStoryMarkReady(world: Pick<SkyWorld, "stage" | "storyDone">, index: number): boolean {
  const story = world.stage.story;
  const mark = story?.marks[index];
  if (!story || !mark || world.storyDone[index]) return false;
  if (story.friend === "tikir") return true;
  const step = world.storyDone.filter(Boolean).length;
  // Both unlit moons are valid first choices on the harbor deck.
  return mark.symbol === story.marks[step]?.symbol;
}

export function advanceStory(world: SkyWorld, events: SkyEvent[]) {
  const { player, stage: { story } } = world;
  if (!story || world.storyDone.every(Boolean)) return;
  const bell = story.friend === "tikir";
  const near = player.grounded ? story.marks.findIndex(mark =>
    Math.abs(player.y - mark.y) < 0.35
    && Math.hypot(player.x - mark.x, player.z - mark.z) <= (bell ? 1.55 : 1.05),
  ) : -1;
  const entering = near !== world.storyContact;
  world.storyContact = near;
  if (near < 0 || world.storyDone[near]) return;
  if (bell) {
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
