import { describe, expect, it } from "vitest";
import { rgb, type Mesh } from "../geometry";
import { storyCharactersAndMarks } from "../storyMesh";
import { createWorld, type SkyWorld } from "../world";

function frame(world: SkyWorld, time = 0): Mesh {
  const mesh: Mesh = [];
  storyCharactersAndMarks(mesh, world, time);
  return mesh;
}

function markHasColor(world: SkyWorld, index: number, hex: string) {
  const mesh = frame(world),
    mark = world.stage.story!.marks[index],
    color = rgb(hex);
  for (let v = 0; v < mesh.length; v += 6) {
    if (
      Math.abs(mesh[v] - mark.x) > 0.99 ||
      Math.abs(mesh[v + 2] - mark.z) > 0.99
    )
      continue;
    if (color.every((channel, i) => mesh[v + 3 + i] === channel)) return true;
  }
  return false;
}

describe("öykü adalarının çizimi", () => {
  it("iki ay aynı anda aydınlanır; ilkinden sonra yalnız güneş hazırdır", () => {
    const world = createWorld(5);
    expect([0, 1, 2].map((i) => markHasColor(world, i, "#ffe7a0"))).toEqual([
      true,
      false,
      true,
    ]);
    world.storyDone[2] = true;
    expect([0, 1, 2].map((i) => markHasColor(world, i, "#ffe7a0"))).toEqual([
      false,
      true,
      false,
    ]);
    expect(markHasColor(world, 2, "#b5f5d8")).toBe(true);
  });

  it("batı çarkı etkinleşince arkadaki büyük değirmen çalışmaya başlar", () => {
    const world = createWorld(3);
    const sails = (time: number) => {
      const mesh = frame(world, time),
        positions: number[] = [];
      for (let v = 0; v < mesh.length; v += 6) {
        if (mesh[v + 2] > 25) positions.push(mesh[v], mesh[v + 1], mesh[v + 2]);
      }
      return positions;
    };
    expect(sails(0)).toEqual(sails(1));
    world.storyDone[0] = true;
    expect(sails(0)).not.toEqual(sails(1));
  });

  it("eski adaların oyun alanına öykü nesnesi eklemez", () => {
    expect(frame(createWorld(0))).toEqual([]);
  });
});
