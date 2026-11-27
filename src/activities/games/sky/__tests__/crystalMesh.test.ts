import { describe, expect, it } from "vitest";
import { movingWorld } from "../mesh";
import { createWorld, STAGES, type SkyWorld } from "../world";

// Sample the space above the crate lid. Only a released pickup reaches it.
function visibleAboveCrate(world: SkyWorld) {
  const crystal = world.stage.crystals[world.stage.crystals.length - 1];
  const vertices = movingWorld(world, 0, 0);
  for (let i = 0; i < vertices.length; i += 6) {
    const [x, y, z] = vertices.slice(i, i + 3);
    if (Math.hypot(x - crystal.x, z - crystal.z) < 0.55 && y > crystal.y + 0.1) return true;
  }
  return false;
}

describe("kristallerin oyun alanında görünürlüğü", () => {
  it.each(STAGES.map((stage, index) => ({ index, name: stage.name })))(
    "$name adasında sandık açılınca kristal görünür ve toplanınca kaybolur",
    ({ index }) => {
      const world = createWorld(index);
      const last = world.stage.crystals.length - 1;
      for (let i = 0; i < last; i++) world.collected[i] = true;
      world.inventory = last;
      expect(visibleAboveCrate(world)).toBe(false);

      const crate = world.targets.find((target) => target.kind === "crate")!;
      crate.alive = false;
      expect(visibleAboveCrate(world)).toBe(true);

      world.inventory -= world.stage.bridge.length;
      world.built = world.stage.bridge.length;
      expect(visibleAboveCrate(world)).toBe(true);

      world.collected[last] = true;
      expect(visibleAboveCrate(world)).toBe(false);
    },
  );
});

function beaconAppearance(world: SkyWorld) {
  const { x, y, z } = world.stage.beacon;
  const vertices = movingWorld(world, 0, 0);
  let diamond = false;
  const glass = [];
  for (let i = 0; i < vertices.length; i += 6) {
    if (Math.hypot(vertices[i] - x, vertices[i + 2] - z) > 0.75) continue;
    const height = vertices[i + 1] - y;
    if (height > 0.3 && height < 1.65) diamond = true;
    if (height > 1.8) glass.push(...vertices.slice(i + 3, i + 6));
  }
  return { diamond, glass };
}

it.each(STAGES.map((stage, index) => ({ index, name: stage.name })))(
  "$name kemerinde altın elmas alınınca kaybolur ve üstteki fener ışık verir",
  ({ index }) => {
    const world = createWorld(index);
    const unlit = beaconAppearance(world);
    expect(unlit.diamond).toBe(true);
    expect(unlit.glass.length).toBeGreaterThan(0);

    world.beaconCollected = true;
    const collected = beaconAppearance(world);
    expect(collected.diamond).toBe(false);
    expect(collected.glass).toHaveLength(unlit.glass.length);
    expect(collected.glass).not.toEqual(unlit.glass);

    world.built = world.stage.bridge.length;
    world.won = true;
    const finished = beaconAppearance(world);
    expect(finished.diamond).toBe(false);
    expect(finished.glass).toHaveLength(unlit.glass.length);
    expect(finished.glass).not.toEqual(collected.glass);
  },
);
