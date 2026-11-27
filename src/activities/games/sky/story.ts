import type { SkyEvent, SkyWorld, Vec3 } from "./world";

export type StoryMark = Vec3 & {
  symbol: "left" | "right" | "bell" | "moon" | "sun" | "one" | "two" | "three" | "star";
  route?: { count: 1 | 2 | 3; action: "punch" | "step" };
};
export type IslandStory = {
  friend: "pera" | "tikir" | "kopuk" | "lila" | "gumbur" | "poyraz" | "mavi" | "talas" | "polen";
  friendAt: Vec3;
  marks: readonly StoryMark[];
};

export function requiresStoryPunch(mark: StoryMark | StoryMark["symbol"]): boolean {
  if (typeof mark !== "string" && mark.route) return mark.route.action === "punch";
  const symbol = typeof mark === "string" ? mark : mark.symbol;
  return symbol === "bell" || symbol === "one" || symbol === "two" || symbol === "three" || symbol === "star";
}

export function isStoryMarkReady(world: Pick<SkyWorld, "stage" | "storyDone">, index: number): boolean {
  const story = world.stage.story;
  const mark = story?.marks[index];
  if (!story || !mark || world.storyDone[index]) return false;
  if (story.friend === "tikir") return true;
  const step = world.storyDone.filter(Boolean).length;
  if (mark.route) return index === step;
  // Matching symbols are interchangeable until one of them has been used.
  return mark.symbol === story.marks[step]?.symbol;
}

export function advanceStory(world: SkyWorld, events: SkyEvent[]) {
  const { player, stage: { story } } = world;
  if (!story || world.storyDone.every(Boolean)) return;
  const near = player.grounded ? story.marks.findIndex(mark =>
    Math.abs(player.y - mark.y) < 0.35
    && Math.hypot(player.x - mark.x, player.z - mark.z) <= (requiresStoryPunch(mark) ? 1.55 : 1.05),
  ) : -1;
  const entering = near !== world.storyContact;
  world.storyContact = near;
  if (near < 0 || world.storyDone[near]) return;
  const mark = story.marks[near];
  if (requiresStoryPunch(mark)) {
    const fist = player.action === "punch1" || player.action === "punch2"
      || player.action === "punch3" || player.action === "dash";
    if (!fist || world.storyLastStrike === world.attackId) return;
    world.storyLastStrike = world.attackId;
  } else if (!entering) {
    return;
  }
  if (!isStoryMarkReady(world, near)) {
    events.push("storyMiss");
  } else if (mark.route && world.routeCount + 1 < mark.route.count) {
    world.routeCount++;
    events.push("routeBeat");
  } else {
    world.routeCount = 0;
    world.storyDone[near] = true;
    events.push("storyStep");
  }
}
