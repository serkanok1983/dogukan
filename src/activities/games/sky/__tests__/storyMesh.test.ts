import { describe, expect, it } from "vitest";
import { rgb, type Mesh } from "../geometry";
import { storyCharactersAndMarks } from "../storyMesh";
import { nightSignals, nightStation } from "../nightMesh";
import { seedSignals } from "../seedMesh";
import { drum } from "../voyageMesh";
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

  it("mercan şamandıraları her iki sol oku açar, dokunulunca sağ oku aydınlatır", () => {
    const world = createWorld(6);
    const ready = () => [0, 1, 2].map((i) => markHasColor(world, i, "#ffdb77"));
    expect(ready()).toEqual([true, false, true]);
    world.storyDone[2] = true;
    expect(ready()).toEqual([false, true, false]);
    expect(markHasColor(world, 2, "#b2ffe7")).toBe(true);
  });

  it("her davulun üzerinde simgesindeki sayıda kabartma yüzü vardır", () => {
    const color = rgb("#fff1b7");
    const counts = (["one", "two", "three"] as const).map((symbol) => {
      const mesh: Mesh = [];
      drum(mesh, { x: 0, y: 0, z: 0 }, symbol, false, true);
      let vertices = 0;
      for (let v = 0; v < mesh.length; v += 6) {
        if (color.every((c, j) => mesh[v + 3 + j] === c)) vertices++;
      }
      // An eight-sided raised pip has six top triangles.
      return vertices / (6 * 3);
    });
    expect(counts).toEqual([1, 2, 3]);
  });

  it("kutuptaki yere basılan mühürlerden sonra dikey yıldız gongu yanar", () => {
    const world = createWorld(8);
    expect(markHasColor(world, 2, "#ffdf8b")).toBe(false);
    world.storyDone[0] = world.storyDone[1] = true;
    expect(markHasColor(world, 2, "#ffdf8b")).toBe(true);
    world.storyDone[2] = true;
    expect(markHasColor(world, 2, "#b6f6dd")).toBe(true);
  });

  it.each([9, 10, 11])(
    "ada %i üzerindeki dolu halkalar yalnız doğru istasyonun vuruş ve adımlarını gösterir",
    (index) => {
      const world = createWorld(index),
        marks = world.stage.story!.marks;
      const samples = () => {
        const mesh = frame(world),
          color = rgb("#8ef0ca");
        return marks.map((mark) => {
          let count = 0;
          for (let v = 0; v < mesh.length; v += 6) {
            if (
              Math.abs(mesh[v] - mark.x) > 0.8 ||
              Math.abs(mesh[v + 2] - mark.z) > 0.8
            )
              continue;
            if (color.every((c, j) => mesh[v + 3 + j] === c)) count++;
          }
          // Each filled, ten-sided face contains eight triangles.
          return count / 24;
        });
      };
      const first = marks[0].route!.count;
      expect(samples()).toEqual([0, 0, 0]);
      world.routeCount = first - 1;
      expect(samples()).toEqual([first - 1, 0, 0]);
      world.storyDone[0] = true;
      world.routeCount = 0;
      expect(samples()).toEqual([first, 0, 0]);
    },
  );

  it.each([9, 10, 11])(
    "ada %i her ara hareketi uzaktaki dekorda da gösterir",
    (index) => {
      const world = createWorld(index);
      const mark = world.stage.story!.marks.findIndex(
        (m) => m.route!.count >= 2,
      );
      for (let i = 0; i < mark; i++) world.storyDone[i] = true;
      const before: Mesh = [],
        after: Mesh = [];
      seedSignals(before, world, 0);
      world.routeCount = 1;
      seedSignals(after, world, 0);
      expect(after).not.toEqual(before);
    },
  );

  it.each([12, 13, 14])(
    "ada %i ilk seçimde bir hedefi parlatmaz ve doğru tekrarları kendi yerinde gösterir",
    (index) => {
      const world = createWorld(index);
      const marks = world.stage.story!.marks;
      const rims = (color: string) =>
        marks.map((_, i) => markHasColor(world, i, color));
      expect(rims("#ffe48f")).toEqual(marks.map(() => false));
      expect(rims("#89efd1")).toEqual(marks.map(() => false));
      world.routeCount = 1;
      expect(rims("#89efd1")).toEqual(marks.map((_, i) => i === 0));
      world.storyDone[0] = true;
      world.routeCount = 0;
      expect(rims("#89efd1")).toEqual(marks.map((_, i) => i === 0));
    },
  );

  it("karma istasyonun sıradaki hareketi basma yüzeyinden yumruk tokmağına geçer", () => {
    const world = createWorld(13);
    const mark = world.stage.story!.marks[1];
    const activeSurface = (filled: number) => {
      const mesh: Mesh = [],
        amber = rgb("#ffda85");
      nightStation(mesh, mark, world.stage.biome, filled, false, 0);
      let floor = false,
        strike = false;
      for (let i = 0; i < mesh.length; i += 6) {
        if (!amber.every((v, j) => v === mesh[i + 3 + j])) continue;
        const dz = mesh[i + 2] - mark.z,
          dy = mesh[i + 1] - mark.y;
        if (dz < -0.2 && dy < 0.6) floor = true;
        if (dz > 0.2 && dy > 1.2) strike = true;
      }
      return { floor, strike };
    };
    expect(activeSurface(0)).toEqual({ floor: true, strike: false });
    expect(activeSurface(1)).toEqual({ floor: false, strike: true });
  });

  it.each([12, 13, 14])(
    "ada %i uzaktaki fener, mercek veya halkaları ilk hareketle değiştirir",
    (index) => {
      const world = createWorld(index);
      const initial: Mesh = [],
        partial: Mesh = [],
        done: Mesh = [];
      nightSignals(initial, world, 0);
      world.routeCount = 1;
      nightSignals(partial, world, 0);
      world.storyDone.fill(true);
      world.routeCount = 0;
      nightSignals(done, world, 0);
      expect(initial).not.toEqual(partial);
      expect(partial).not.toEqual(done);
      expect(done.every(Number.isFinite)).toBe(true);
    },
  );

  it("eski adaların oyun alanına öykü nesnesi eklemez", () => {
    expect(frame(createWorld(0))).toEqual([]);
  });
});
