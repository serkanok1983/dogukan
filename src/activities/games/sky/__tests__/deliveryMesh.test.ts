import { describe, expect, it } from "vitest";
import { storyCharactersAndMarks } from "../storyMesh";
import { rgb, type Mesh, type Point } from "../geometry";
import { deliverySequence, deliverySignals } from "../deliveryMesh";
import { createWorld, type StoryMark } from "../world";

function points(mesh: Mesh, color: string): Point[] {
  const channels = rgb(color);
  const positions: Point[] = [];
  for (let i = 0; i < mesh.length; i += 6)
    if (channels.every((c, j) => mesh[i + 3 + j] === c))
      positions.push([mesh[i], mesh[i + 1], mesh[i + 2]]);
  return positions;
}

function readPlate(mark: StoryMark, side: number, filled = 0) {
  const route = mark.route!;
  const mesh: Mesh = [];
  deliverySequence(
    mesh,
    (u, v) => [-side * u, v, 0],
    side,
    mark,
    filled,
    filled === route.count,
  );
  const spacing = 0.54;
  const column = (x: number) =>
    Math.round((-side * x) / spacing + (route.count - 1) / 2);
  const slots = (color: string) =>
    [...new Set(points(mesh, color).map(([x]) => column(x)))].sort();
  const starX = points(mesh, "#ffe188").map(([x]) => -side * x);
  return {
    pattern: Array.from({ length: route.count }, (_, i) =>
      slots("#def9eb").includes(i)
        ? "step"
        : slots("#fff0cb").includes(i)
          ? "punch"
          : "?",
    ),
    start: (Math.min(...starX) + Math.max(...starX)) / 2 > 0 ? "end" : "start",
    checked: slots("#89efd1"),
    current: slots("#ffda85"),
  };
}

describe("teslimat adalarının yıldızlı panoları", () => {
  it.each([21, 22, 23])(
    "ada %i her panonun iki yüzünde basılı sırayı, başlangıcı ve geri sayılan hücreleri korur",
    (idx) => {
      const marks = createWorld(idx).stage.story!.marks;
      for (const mark of marks)
        for (const side of [-1, 1]) {
          const route = mark.route!;
          for (let n = 0; n <= route.count; n++) {
            const plate = readPlate(mark, side, n);
            const order = Array.from({ length: route.count }, (_, i) => i);
            if (route.readFrom === "end") order.reverse();
            expect(plate.pattern).toEqual(route.pattern);
            expect(plate.start).toBe(route.readFrom);
            expect(plate.checked).toEqual(order.slice(0, n).sort());
            expect(plate.current).toEqual(
              n > 0 && n < route.count ? [order[n]] : [],
            );
          }
        }
    },
  );
  it.each([21, 22])(
    "ada %i üzerindeki eş panoların yıldızları ters uçlardadır",
    (idx) => {
      const marks = createWorld(idx).stage.story!.marks;
      const pair = marks.filter((m) => m.symbol === marks[0].symbol);
      const panels = pair.map((m) => readPlate(m, -1));
      expect(pair).toHaveLength(2);
      expect(panels[0].pattern).toEqual(panels[1].pattern);
      expect(panels[0].start).not.toBe(panels[1].start);
    },
  );
  it("kulenin iki sol panosunda yıldızlar sağda ve son iki basılı resim farklıdır", () => {
    const panels = createWorld(23)
      .stage.story!.marks.slice(1, 3)
      .map((m) => readPlate(m, 1));
    expect(panels.map((p) => p.start)).toEqual(["end", "end"]);
    expect(panels[0].pattern.slice(0, 3)).toEqual(
      panels[1].pattern.slice(0, 3),
    );
    expect(panels[0].pattern.slice(3)).toEqual(["step", "punch"]);
    expect(panels[1].pattern.slice(3)).toEqual(["punch", "step"]);
  });
  it.each([21, 22, 23])(
    "ada %i ilk yanda ve son kıyıda her doğru harekete karşılık verir ve zarf alıcının yanına iner",
    (idx) => {
      const w = createWorld(idx);
      const draw = (elapsed: number) => {
        const mesh: Mesh = [];
        deliverySignals(mesh, w, 1, elapsed);
        return mesh;
      };
      const paper = (elapsed: number) => points(draw(elapsed), "#fff0c7");
      expect(paper(0)).toHaveLength(6);
      for (let i = 0; i < w.storyDone.length; i++) {
        const before = draw(0);
        w.routeCount = 1;
        const after = draw(0);
        expect(after.every(Number.isFinite)).toBe(true);
        expect(after).not.toEqual(before);
        w.storyDone[i] = true;
        w.routeCount = 0;
      }
      const start = paper(0)[0],
        landed = paper(8)[0];
      expect(landed[1]).toBeLessThan(start[1] - 0.8);
      expect(landed[0]).toBeGreaterThan(w.stage.beacon.x + 2.45);
      expect(landed[2]).toBeLessThan(w.stage.beacon.z);
      expect(landed[1]).toBeGreaterThan(w.stage.beacon.y + 0.6);
      expect(paper(20)).toEqual(paper(8));
    },
  );
  it("kulede yarasa Hilal mektubu karşılar, fok Çakıl fenerin diğer yanında kalır", () => {
    const w = createWorld(23),
      mesh: Mesh = [];
    w.storyDone.fill(true);
    storyCharactersAndMarks(mesh, w, 0);
    const b = w.stage.beacon;
    const rightWing = points(mesh, "#917fa1");
    expect(rightWing.length).toBeGreaterThan(0);
    expect(
      rightWing.every(([x, , z]) => x > b.x + 1.1 && Math.abs(z - b.z) < 1.7),
    ).toBe(true);
    const whiskers = points(mesh, "#f3e6c4");
    expect(whiskers.length).toBeGreaterThan(0);
    expect(
      whiskers.every(([x, , z]) => x < b.x - 1.5 && Math.abs(z - b.z) < 1.7),
    ).toBe(true);
  });
  it("son ışık taşından sonra kabuk, inci ve ay ayrı aydınlık pencerelerde görünür", () => {
    const w = createWorld(23);
    const windowLight = () => {
      const mesh: Mesh = [];
      deliverySignals(mesh, w, 0);
      return points(mesh, "#fff4cf");
    };
    const middle = w.stage.beacon.x + 3.75;
    const litWindows = () => {
      const art = windowLight();
      return [middle - 1.64, middle, middle + 1.64].map((cx) =>
        art.some(([x]) => Math.abs(x - cx) < 0.7),
      );
    };
    expect(litWindows()).toEqual([false, false, false]);
    const stages = [
      [true, false, false],
      [true, true, false],
      [true, true, false],
      [true, true, true],
    ];
    for (let i = 0; i < 4; i++) {
      const previous = litWindows();
      w.routeCount = w.stage.story!.marks[i].route!.count - 1;
      expect(litWindows()).toEqual(previous);
      w.storyDone[i] = true;
      w.routeCount = 0;
      expect(litWindows()).toEqual(stages[i]);
    }
  });
});
