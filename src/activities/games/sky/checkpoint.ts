import type { PlayerId } from "@/lib/auth";
import { getHighScore } from "@/lib/leaderboard";
import { readProgressSnapshot } from "@/lib/progress/store";
import { readJSON, skyCheckpointKey, writeJSON } from "@/lib/storage";
import { FIRST_VOYAGE_STAGE } from "./dialogue";
import { createWorld, MAX_HEALTH, STAGES, STARTING_LIVES, type SkyWorld } from "./world";

type Checkpoint = {
  stage: number; collected: boolean[]; built: number; island: number; cleared?: boolean[]; beaconCollected?: boolean;
  health?: number; lives?: number; heartTaken?: boolean;
  storyDone?: boolean[];
};

export function saveCheckpoint(player: PlayerId | null, world: SkyWorld) {
  if (!player) return;
  const checkpoint: Checkpoint = {
    stage: world.stageIndex, collected: world.collected, built: world.built, beaconCollected: world.beaconCollected,
    island: world.stage.platforms.findIndex(p => p === world.checkpoint),
    cleared: world.targets.map(target => !target.alive),
    health: world.health, lives: world.lives, heartTaken: world.heartTaken,
    storyDone: world.storyDone,
  };
  writeJSON(skyCheckpointKey(player), checkpoint);
}

export function loadCheckpoint(player: PlayerId | null): SkyWorld {
  if (!player) return createWorld();
  const saved = readJSON<Checkpoint | null>(skyCheckpointKey(player), null);
  // The three-island edition wrote a fresh, untouched first island at its
  // ending. Its level record or final score distinguishes this from a new run.
  const legacyEnding = !saved || (saved.storyDone === undefined && saved.stage === 0 &&
    (saved.island === -1 || saved.island === 0) && saved.built === 0 &&
    Array.isArray(saved.collected) && saved.collected.length === STAGES[0].crystals.length && saved.collected.every(v => v === false) &&
    !saved.beaconCollected && !saved.heartTaken && !(Array.isArray(saved.cleared) && saved.cleared.some(Boolean)) &&
    (saved.health ?? MAX_HEALTH) === MAX_HEALTH && (saved.lives ?? STARTING_LIVES) === STARTING_LIVES);
  if (legacyEnding && ((readProgressSnapshot(player).activities["gok-adalari"]?.bestLevel ?? 0) >= FIRST_VOYAGE_STAGE ||
    getHighScore("gok-adalari", player) >= 9)) return createWorld(FIRST_VOYAGE_STAGE);
  if (!saved || !Number.isInteger(saved.stage) || !STAGES[saved.stage]) return createWorld();
  const world = createWorld(saved.stage);
  if (!Array.isArray(saved.collected) || saved.collected.length !== world.collected.length
    || !saved.collected.every(v => typeof v === "boolean")) return world;
  const total = saved.collected.filter(Boolean).length;
  if (!Number.isInteger(saved.built) || saved.built < 0
    || saved.built > Math.min(total, world.stage.bridge.length)) return world;
  world.collected = saved.collected;
  world.beaconCollected = saved.beaconCollected === true;
  world.built = saved.built;
  world.inventory = total - world.built;
  const story = world.stage.story;
  const done = saved.storyDone;
  if (story && Array.isArray(done) && done.length === story.marks.length && done.every(v => typeof v === "boolean")) {
    const activated = done.filter(Boolean).length;
    // Ordered missions accept only shapes that could have been activated so far.
    const expected = story.marks.slice(0, activated).map(mark => mark.symbol).sort().join();
    const actual = story.marks.filter((_, i) => done[i]).map(mark => mark.symbol).sort().join();
    if (expected === actual) world.storyDone = done;
  }
  const { lives, health } = saved;
  if (typeof lives === "number" && Number.isInteger(lives) && lives >= 0 && lives <= STARTING_LIVES) world.lives = lives;
  if (typeof health === "number" && Number.isInteger(health) && health >= 1 && health <= MAX_HEALTH) world.health = health;
  world.heartTaken = saved.heartTaken === true;
  if (world.lives === 0) {
    world.gameOver = true;
    world.health = 0;
  }
  const cleared = Array.isArray(saved.cleared) ? saved.cleared : [];
  world.targets.forEach((target, index) => {
    if (cleared[index] === true || (target.kind === "crate" && world.collected.at(-1))) {
      target.alive = false;
      target.health = 0;
    }
  });
  const island = world.stage.platforms[saved.island];
  if (island?.kind === "island") {
    world.checkpoint = island;
    Object.assign(world.player, { x: island.x, y: island.y, z: island.z });
  }
  return world;
}
