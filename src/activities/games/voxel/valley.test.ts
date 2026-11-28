import { pickCell } from "./render";
import { describe, expect, it } from "vitest";
import { act, portal, validSave, valley } from "./valley";

describe("Küp Vadisi", () => {
  it.each([1, 2, 3, 4, 5, 6])(
    "%i. vadide iki kıyı bir blokla bağlanır ve fener yakılır",
    (level) => {
      let game = valley(level);
      expect(act(game, "walk", portal).world).toBe(game);
      const [left, right] = game.cells
        .flatMap((c, i) => (c.cap === "ore" ? [i] : []))
        .sort((a, b) => (a % 7) - (b % 7));
      game = act(game, "dig", left).world;
      expect(game.crystals).toBe(1);
      expect(act(game, "dig", right).world).toBe(game);
      game = act(game, "build", 24).world;
      expect(game.pack).toBe(0);
      expect(validSave(JSON.parse(JSON.stringify(game)))).toBe(true);
      game = act(game, "dig", right).world;
      expect(game.crystals).toBe(2);
      expect(act(game, "walk", portal).world.won).toBe(true);
    },
  );
  it("kristal gömülmez, fenere zarar gelmez ve bozuk kayıt reddedilir", () => {
    const s = valley(1);
    expect(act(s, "build", 15).world).toBe(s);
    expect(act(s, "dig", portal).world).toBe(s);
    expect(validSave({ ...s, cells: s.cells.slice(1) })).toBe(false);
    expect(validSave(null)).toBe(false);
  });
});

it("art arda iki yürüyüşte karakter köşeleri izler ve kayıt hemen son hedefi taşır", async () => {
  const { advanceMotion, createMotion, movingPilot, queueMotion } =
    await import("./motion");
  const a = valley(1),
    b = act(a, "walk", 30).world,
    c = act(b, "walk", 16).world;
  const motion = createMotion();
  queueMotion(motion, a, b, "walk", 30);
  advanceMotion(motion, 0.04);
  const mid = movingPilot(motion)!;
  expect(mid.col).toBeGreaterThan(a.pilot % 7);
  expect(mid.col).toBeLessThan(b.pilot % 7);
  queueMotion(motion, b, c, "walk", 16);
  expect(c.pilot).toBe(16);
  expect(movingPilot(motion)).toEqual(mid);
  for (const step of motion.steps)
    expect(
      Math.abs((step.from % 7) - (step.to % 7)) +
        Math.abs(Math.floor(step.from / 7) - Math.floor(step.to / 7)),
    ).toBe(1);
  for (let i = 0; i < 120; i++) advanceMotion(motion, 1 / 60);
  expect(movingPilot(motion)).toBeNull();
});

it("kristal kazısı ile köprü kurma ayrı, geçici parçacıklar üretir", async () => {
  const { advanceMotion, createMotion, queueMotion } = await import("./motion");
  const a = valley(1),
    b = act(a, "dig", 15).world,
    c = act(b, "build", 24).world;
  const motion = createMotion();
  queueMotion(motion, a, b, "dig", 15);
  queueMotion(motion, b, c, "build", 24);
  expect(motion.chips.map((p) => [p.kind, p.crystal])).toEqual([
    ["dig", true],
    ["build", false],
  ]);
  advanceMotion(motion, 0.5);
  expect(motion.chips).toHaveLength(0);
});

describe("İzometrik yüz seçimi", () => {
  it("köprünün merkezine dokununca öndeki kayanın cephesini seçmez", () => {
    const shapes: Parameters<typeof pickCell>[0] = [
      {
        id: 24,
        top: [15, 20],
        sides: [
          [
            [15, 14],
            [26, 20],
            [15, 26],
            [4, 20],
          ],
        ],
      },
      {
        id: 32,
        top: [20, 12],
        sides: [
          [
            [20, 6],
            [31, 12],
            [20, 18],
            [9, 12],
          ],
          [
            [9, 12],
            [20, 18],
            [20, 28],
            [9, 22],
          ],
        ],
      },
    ];
    expect(pickCell(shapes, 15, 20)).toBe(24);
    expect(pickCell(shapes, 20, 12)).toBe(32);
  });
});

it("yakındaki ağaç iki yapı bloğu verir, suya inşa edilen köprü kayıttan geri gelir", () => {
  const s = valley(1),
    tree = s.pilot + 1,
    water = tree + 1;
  s.cells[tree] = { h: 2, cap: "tree" };
  s.cells[water] = { h: 0, cap: "sand" };
  const cut = act(s, "dig", tree).world;
  expect(cut.pack).toBe(2);
  expect(cut.pilot).toBe(s.pilot);
  const bridge = act(cut, "build", water).world;
  expect(bridge.cells[water]).toEqual({ h: 1, cap: "bridge" });
  expect(bridge.pack).toBe(1);
  const saved = JSON.parse(JSON.stringify(bridge));
  expect(validSave(saved)).toBe(true);
  expect(act(saved, "walk", water).world.pilot).toBe(water);
});

describe("Yapı planları", () => {
  const supplies = () => act(act(valley(1), "dig", 28).world, "dig", 15).world;

  it("merdiven üç kat yukarı yolu ve yüksek taş ocağını açar", () => {
    const start = supplies();
    expect(act(start, "walk", 8).world).toBe(start);
    expect(act(start, "dig", 8).world).toBe(start);
    const stairs = act(start, "build", 9, "stairs").world;
    expect(stairs.pack).toBe(2);
    expect(act(stairs, "walk", 8).world.pilot).toBe(8);
    const quarry = act(stairs, "dig", 8).world;
    expect(quarry.pack - stairs.pack).toBe(4);
    expect(quarry.cells[8]).toEqual({ h: 3, cap: "rock" });
  });

  it("atölye yakın hasadı artırır, sökülünce malzeme ve zemin geri gelir", () => {
    const start = supplies();
    const shop = act(start, "build", 29, "workshop").world;
    expect(shop.cells[29]).toEqual({ h: 1, cap: "workshop", under: "grass" });
    expect(shop.pack).toBe(1);
    const log = act(shop, "dig", 21).world;
    expect(log.pack).toBe(4);
    expect(act(log, "build", 29, "crane").world).toBe(log);
    const dismantled = act(log, "dig", 29).world;
    expect(dismantled.cells[29]).toEqual(start.cells[29]);
    expect(dismantled.pack).toBe(6);
  });

  it("vinç iki kare ötedeki kıyıya erişir, malzeme yalnız başarılı işlemde harcanır", () => {
    const start = supplies();
    expect(act(start, "dig", 25).world).toBe(start);
    const crane = act(start, "build", 23, "crane").world;
    expect(crane.pack).toBe(0);
    expect(act(crane, "build", 25, "stairs").world).toBe(crane);
    const dug = act(crane, "dig", 25).world;
    expect(dug.pilot).toBe(23);
    expect(dug.pack).toBe(1);
    expect(act(dug, "walk", 25).world).toBe(dug);
    expect(validSave(JSON.parse(JSON.stringify(dug)))).toBe(true);
  });

  it("plan işaretlerinin tümü uygulanabilir, maden ve fener her planda korunur", async () => {
    const { buildSites, plans } = await import("./valley");
    const s = { ...supplies(), pack: 10 };
    for (const plan of Object.keys(plans) as (keyof typeof plans)[]) {
      const sites = buildSites(s, plan);
      expect(sites.size).toBeGreaterThan(0);
      expect(sites.has(portal)).toBe(false);
      expect(sites.has(19)).toBe(false);
      for (let id = 0; id < s.cells.length; id++)
        expect(act(s, "build", id, plan).world !== s).toBe(sites.has(id));
    }
  });

  it("eski kazanılmış kayıttan serbest inşa sınırsızdır ve fenere ikinci kez ödül vermez", () => {
    const left = act(valley(1), "dig", 15).world;
    const bridge = act(left, "build", 24).world;
    const right = act(bridge, "dig", 19).world;
    const old = { ...act(right, "walk", portal).world, pack: 0 };
    expect(old.won).toBe(true);
    expect(validSave(old)).toBe(true);
    expect(act(old, "build", 23, "crane").world).toBe(old);
    const continued = { ...old, freeBuild: true };
    const crane = act(continued, "build", 23, "crane").world;
    expect(crane.cells[23].cap).toBe("crane");
    expect(crane.pack).toBe(0);
    const revisit = act(crane, "walk", portal);
    expect(revisit.world.pilot).toBe(portal);
    expect(revisit.world.freeBuild).toBe(true);
    expect(revisit.say).toBe("");
    expect(validSave(JSON.parse(JSON.stringify(crane)))).toBe(true);
    expect(validSave({ ...old, freeBuild: true, won: false })).toBe(false);
    expect(
      validSave({
        ...crane,
        cells: crane.cells.map((c, i) =>
          i === 23 ? { ...c, under: "ore" } : c,
        ),
      }),
    ).toBe(false);
  });
});
