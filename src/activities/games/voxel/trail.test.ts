import { describe, expect, it } from "vitest";
import { act, sail, validSave, valley, type Valley } from "./valley";
import {
  adjacentBrick,
  BLOCK,
  jump,
  poseOf,
  sight,
  spawnWalker,
  stepWalker,
  trailScene,
  workAtSight,
} from "./trail";

describe("Göz hizasında Küp Vadisi", () => {
  it("birinci kristal görüş ışınında, gerçek konumdan kazılır ve ayak yeri değişmez", () => {
    const w = valley(1),
      sc = trailScene(w),
      p = spawnWalker(w, sc),
      hit = sight(w, sc, p)!;
    expect(hit.solid.id).toBe(15);
    const next = workAtSight(w, sc, p, hit, "dig", "block").world;
    expect([next.pilot, next.pack, next.crystals]).toEqual([w.pilot, 1, 1]);
    p.yaw = 0;
    expect(sight(next, trailScene(next), p)?.solid.id).not.toBe(15);
  });
  it("zemine, yan yüze ve üstüne tek blok takılabilir, asılı çıkma ve kayıt geri gelir", () => {
    let w: Valley = { ...valley(1), won: true, freeBuild: true };
    const p = spawnWalker(w, trailScene(w));
    const base = trailScene(w).columns[23][0];
    const hit = {
      solid: base,
      point: [7.64, BLOCK, 11.38] as [number, number, number],
      face: [0, 1, 0] as [number, number, number],
    };
    w = workAtSight(w, trailScene(w), p, hit, "build", "block").world;
    const first = adjacentBrick(hit);
    const b = trailScene(w).columns[23].find((s) => s.brick)!;
    w = workAtSight(
      w,
      trailScene(w),
      p,
      { solid: b, point: [b.x + 0.23, b.y + b.h, b.z + 0.31], face: [0, 1, 0] },
      "build",
      "block",
    ).world;
    const top = trailScene(w)
      .columns[23].filter((s) => s.brick)
      .at(-1)!;
    w = workAtSight(
      w,
      trailScene(w),
      p,
      {
        solid: top,
        point: [top.x + top.w, top.y + 0.4, top.z + 0.31],
        face: [1, 0, 0],
      },
      "build",
      "block",
    ).world;
    expect(w.bricks).toEqual([
      first,
      { ...first, y: first.y + 1 },
      { ...first, x: first.x + 1, y: first.y + 1 },
    ]);
    expect(validSave(JSON.parse(JSON.stringify(w)))).toBe(true);
    const removed = workAtSight(
      w,
      trailScene(w),
      p,
      { solid: top, point: [0, 0, 0], face: [1, 0, 0] },
      "dig",
      "block",
    ).world;
    expect(removed.bricks).toHaveLength(2);
    expect(removed.pack).toBe(0);
  });
  it("tam boy blok duvarı yürüyüşü durdurur, zıplama üstüne çıkarır", () => {
    const w: Valley = { ...valley(1), bricks: [{ x: 6, y: 1, z: 16 }] },
      sc = trailScene(w),
      p = spawnWalker(w, sc);
    p.x = 5.14;
    p.z = 14.5;
    p.y = BLOCK;
    for (let i = 0; i < 75; i++) stepWalker(w, sc, p, 0, 1, 1 / 60);
    expect(p.z).toBeGreaterThan(13.6);
    expect(p.y).toBeCloseTo(BLOCK);
    expect(jump(p)).toBe(true);
    expect(jump(p)).toBe(false);
    for (let i = 0; i < 16; i++) stepWalker(w, sc, p, 0, 1, 1 / 60);
    for (let i = 0; i < 50; i++) stepWalker(w, sc, p, 0, 0, 1 / 60);
    expect(p.grounded).toBe(true);
    expect(p.y).toBeCloseTo(BLOCK * 2);
    const loaded = spawnWalker({ ...w, explorer: poseOf(p) }, sc);
    expect(loaded.x).toBeCloseTo(p.x);
    expect(loaded.y).toBeCloseTo(p.y);
  });
  it("suya düşen oyuncu çantasını koruyarak son sağlam kıyıya çıkar", () => {
    const w = valley(1),
      sc = trailScene(w),
      p = spawnWalker(w, sc);
    p.x = 30;
    p.z = 30;
    let splash = false;
    for (let i = 0; i < 60; i++)
      if (stepWalker(w, sc, p, 0, 0, 1 / 60) === "splash") splash = true;
    expect(splash).toBe(true);
    expect(p.z).toBeCloseTo(14.4);
  });
  it("ilk kez açılan kıyı ve geri dönüş hem serbest yapıları hem yarım kalan adayı saklar", () => {
    const w = valley(1);
    expect(sail(w, 2)).toBe(w);
    const first: Valley = {
      ...w,
      won: true,
      crystals: 2,
      bricks: [{ x: 5, y: 1, z: 7 }],
    };
    const second = sail(first, 2);
    expect(second.level).toBe(2);
    const mined = act(second, "dig", 37).world;
    const returned = sail(mined, 1);
    expect(returned.freeBuild).toBe(true);
    expect(returned.bricks).toEqual(first.bricks);
    expect(sail(returned, 2).crystals).toBe(1);
    expect(sail(returned, 3)).toBe(returned);
    expect(validSave(JSON.parse(JSON.stringify(returned)))).toBe(true);
  });
});
