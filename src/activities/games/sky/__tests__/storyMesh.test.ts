import { describe, expect, it } from "vitest";
import { rgb, type Mesh } from "../geometry";
import { storyCharactersAndMarks } from "../storyMesh";
import { routeArrow, stationPlate } from "../routeFaces";
import { mailSignals, postSequence } from "../postMesh";
import { shoreSignals } from "../tideMesh";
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

  it.each([12, 13, 14, 15, 16, 17, 18, 19, 20])(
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

  it.each([
    ["forward", 0, 1],
    ["back", 0, -1],
    ["left", -1, 0],
    ["right", 1, 0],
  ] as const)("yön okunun üçgen ucu %s yönünü gösterir", (symbol, dx, dy) => {
    const geometry: Mesh = [];
    routeArrow(geometry, (u, v) => [u, v, 0], symbol, "#ffffff");
    const head = geometry.slice(-18);
    // Apex of the arrowhead is the farthest vertex on its shaft axis.
    const [x, y] = head.slice(6, 8);
    expect(x).toBeCloseTo(dx * 0.42);
    expect(y).toBeCloseTo(dy * 0.42);
  });

  it("Çan Kayalığı'ndaki son işaret beş ayrı kabartmayı çerçeveye sığdırır", () => {
    const world = createWorld(17),
      mark = world.stage.story!.marks[3];
    const mesh: Mesh = [];
    stationPlate(mesh, (u, v) => [u, v, 0], mark, 4, false);
    const mint = rgb("#89efd1"),
      gold = rgb("#ffda85");
    const lastX = 0.7;
    const bounds: number[][] = Array.from({ length: 5 }, () => []);
    for (let v = 0; v < mesh.length; v += 6) {
      const match = (color: readonly number[]) =>
        color.every((k, i) => mesh[v + 3 + i] === k);
      if (!match(mint) && !match(gold)) continue;
      const i = Math.round((mesh[v] + lastX) / 0.35);
      bounds[i].push(mesh[v]);
      expect(match(gold)).toBe(i === 4);
    }
    for (let i = 0; i < 5; i++) {
      expect(bounds[i].length).toBeGreaterThan(0);
      expect(Math.min(...bounds[i])).toBeGreaterThan(-0.91);
      expect(Math.max(...bounds[i])).toBeLessThan(0.91);
      if (i > 0)
        expect(Math.min(...bounds[i])).toBeGreaterThan(
          Math.max(...bounds[i - 1]),
        );
    }
  });

  it.each([15, 16, 17])(
    "ada %i ilk hareketi şamandırada, aynada veya çanda gösterir",
    (index) => {
      const w = createWorld(index),
        before: Mesh = [],
        after: Mesh = [];
      shoreSignals(before, w, 1);
      w.routeCount = 1;
      shoreSignals(after, w, 1);
      expect(after).not.toEqual(before);
      expect(after.every(Number.isFinite)).toBe(true);
    },
  );

  it("yavrular dört çan çalınana kadar yuvada kalır, sonra kıyıdan yüzerek fenere ulaşır", () => {
    const w = createWorld(17),
      shell = rgb("#a8bd8a");
    function school(elapsed: number) {
      const mesh: Mesh = [];
      shoreSignals(mesh, w, 0, elapsed);
      const xs: number[] = [],
        zs: number[] = [];
      for (let v = 0; v < mesh.length; v += 6)
        if (shell.every((c, i) => c === mesh[v + 3 + i])) {
          xs.push(mesh[v]);
          zs.push(mesh[v + 2]);
        }
      return { x: Math.max(...xs), z: Math.max(...zs) };
    }
    const nest = school(0);
    w.storyDone.fill(true, 0, 3);
    w.routeCount = 4;
    expect(school(30)).toEqual(nest);
    w.storyDone[3] = true;
    w.routeCount = 0;
    expect(school(0)).toEqual(nest);
    expect(school(3).x).toBeGreaterThan(nest.x + 2);
    expect(school(25).z).toBeGreaterThan(w.stage.beacon.z);
  });

  it.each([18, 19, 20])(
    "ada %i üzerindeki eş işaretler iki yüzden de kendi hareket sırasını gösterir",
    (idx) => {
      const world = createWorld(idx),
        marks = world.stage.story!.marks;
      const pair = idx === 18 ? [0, 1] : idx === 19 ? [0, 2] : [1, 2];
      const expected = pair.map((i) => marks[i].route!.pattern);
      expect(expected[0]).not.toEqual(expected[1]);
      for (const side of [-1, 1]) {
        const read = pair.map((i) => {
          const mesh: Mesh = [],
            mark = marks[i],
            count = mark.route!.count;
          const foot = rgb("#def9eb"),
            fist = rgb("#fff0cb");
          const actions = Array<string>(count);
          postSequence(mesh, (u, v) => [-side * u, v, 0], side, mark, 0, false);
          for (let v = 0; v < mesh.length; v += 6) {
            const x = -side * mesh[v],
              column = Math.round(x / 0.5 + (count - 1) / 2);
            if (foot.every((c, j) => mesh[v + 3 + j] === c))
              actions[column] = "step";
            if (fist.every((c, j) => mesh[v + 3 + j] === c))
              actions[column] = "punch";
          }
          return actions;
        });
        expect(read).toEqual(expected);
      }
    },
  );

  it("son mandalın altı hareketi, beşincisi tamamlandığında da iki okunur üçlü halinde kalır", () => {
    const mark = createWorld(20).stage.story!.marks[3];
    const mesh: Mesh = [];
    postSequence(mesh, (u, v) => [u, v, 0], -1, mark, 5, false);
    const bright = rgb("#ffda85"),
      mint = rgb("#89efd1"),
      foot = rgb("#def9eb"),
      fist = rgb("#fff0cb");
    const slots = Array.from({ length: 6 }, () => ({
      step: false,
      punch: false,
      done: false,
      next: false,
    }));
    for (let i = 0; i < mesh.length; i += 6) {
      const x = mesh[i],
        y = mesh[i + 1];
      const j = Math.round((x + 0.25) / 0.515) + (y < 0 ? 3 : 0);
      if (j < 0 || j > 5) continue;
      const matches = (c: number[]) => c.every((v, k) => v === mesh[i + 3 + k]);
      if (matches(foot)) slots[j].step = true;
      if (matches(fist)) slots[j].punch = true;
      if (matches(mint)) slots[j].done = true;
      if (matches(bright)) slots[j].next = true;
    }
    expect(
      slots.map((x) => (x.step ? "A" : x.punch ? "B" : "?")).join(""),
    ).toBe("ABBABB");
    expect(slots.map((x) => x.done)).toEqual([
      true,
      true,
      true,
      true,
      true,
      false,
    ]);
    expect(slots.map((x) => x.next)).toEqual([
      false,
      false,
      false,
      false,
      false,
      true,
    ]);
  });

  it.each([18, 19, 20])(
    "ada %i her doğru hareketin karşılığını posta düzeninde gösterir",
    (idx) => {
      const w = createWorld(idx);
      const draw = () => {
        const mesh: Mesh = [];
        mailSignals(mesh, w, 0);
        return mesh;
      };
      const first = draw();
      w.routeCount = 1;
      expect(draw()).not.toEqual(first);
      const last = w.storyDone.length - 1;
      w.storyDone.fill(true, 0, last);
      w.routeCount = 0;
      const beforeLast = draw();
      w.routeCount = 1;
      expect(draw()).not.toEqual(beforeLast);
    },
  );

  it("üç mektup yavaşça yükselir ve üç ayrı uçurtmada fenerin üstünde kalır", () => {
    const w = createWorld(20);
    const paper = rgb("#fff0c7");
    function letters(elapsed: number) {
      const mesh: Mesh = [];
      mailSignals(mesh, w, 1, elapsed);
      const vertices: number[][] = [];
      for (let i = 0; i < mesh.length; i += 6)
        if (paper.every((v, j) => v === mesh[i + 3 + j]))
          vertices.push(mesh.slice(i, i + 3));
      // Each folded envelope face contributes two triangles.
      return vertices.filter((_, i) => i % 6 === 0);
    }
    expect(letters(0)).toHaveLength(0);
    w.storyDone[0] = true;
    expect(letters(0)).toHaveLength(1);
    w.storyDone.fill(true);
    const rack = letters(0),
      ascending = letters(3),
      sky = letters(20);
    expect(sky).toHaveLength(3);
    sky.forEach(([x, y, z], i) => {
      expect(ascending[i][1]).toBeGreaterThan(rack[i][1] + 0.6);
      expect(y).toBeGreaterThan(w.stage.beacon.y + 1.8);
      expect(z).toBeGreaterThan(w.stage.beacon.z);
      if (i > 0) expect(x - sky[i - 1][0]).toBeGreaterThan(2);
    });
    expect(letters(40)).toEqual(sky);
  });

  it("eski adaların oyun alanına öykü nesnesi eklemez", () => {
    expect(frame(createWorld(0))).toEqual([]);
  });
});
