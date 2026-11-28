import type { SkyEvent, SkyWorld, Vec3 } from "./world";

export type RouteAction = "step" | "punch";
export type StoryRoute = {
  count: 1 | 2 | 3 | 4 | 5 | 6;
  /** First action the bear performs. Pictures below are printed from left to right. */
  action: RouteAction;
  pattern?: readonly RouteAction[];
  readFrom?: "start" | "end";
};

export type StoryMark = Vec3 & {
  symbol: "left" | "right" | "forward" | "back" | "bell" | "moon" | "sun" | "one" | "two" | "three" | "star";
  route?: StoryRoute;
};
export type IslandStory = {
  friend: "pera" | "tikir" | "kopuk" | "lila" | "gumbur" | "poyraz" | "mavi" | "talas" | "polen"
    | "kivil" | "damla" | "hilal" | "kiskac" | "inci" | "yel" | "puskul" | "seksek" | "zarf" | "ipek" | "cise" | "cakil" | "pupa";
  friendAt: Vec3;
  marks: readonly StoryMark[];
  actionHints?: boolean;
};

export function routePictureIndex(route: StoryRoute, beat: number): number {
  return route.readFrom === "end" ? route.count - 1 - beat : beat;
}

export function routeActionAt(route: StoryRoute, beat: number): RouteAction {
  return route.pattern?.[routePictureIndex(route, beat)] ?? route.action;
}

export function requiresStoryPunch(mark: StoryMark | StoryMark["symbol"], beat = 0): boolean {
  if (typeof mark !== "string" && mark.route) return routeActionAt(mark.route, beat) === "punch";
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
  const fist = player.action === "punch1" || player.action === "punch2"
    || player.action === "punch3" || player.action === "dash";
  const freshPunch = fist && world.storyLastStrike !== world.attackId;
  // In an action sequence the button press belongs to the beat where it began.
  if (story.actionHints && freshPunch) world.storyLastStrike = world.attackId;
  const near = player.grounded ? story.marks.findIndex(mark =>
    Math.abs(player.y - mark.y) < 0.35
    && Math.hypot(player.x - mark.x, player.z - mark.z) <= (story.actionHints || requiresStoryPunch(mark) ? 1.55 : 1.05),
  ) : -1;
  const mark = story.marks[near];
  const foot = mark && Math.hypot(player.x - mark.x, player.z - mark.z) <= 1.05 ? near : -1;
  const newStep = foot >= 0 && foot !== world.storyFootContact;
  world.storyContact = near;
  world.storyFootContact = foot;
  if (!mark || world.storyDone[near]) return;
  const ready = isStoryMarkReady(world, near);
  const wantsPunch = requiresStoryPunch(mark, ready ? world.routeCount : 0);
  if (wantsPunch ? !freshPunch : !newStep) {
    if (story.actionHints && (newStep || freshPunch)) events.push("storyMiss");
    return;
  }
  if (wantsPunch) {
    world.storyLastStrike = world.attackId;
  }
  if (!ready) {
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
