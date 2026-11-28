import { describe, expect, it } from "vitest";
import { launch, quota, step } from "./flight";

describe("Yörünge Kırıcı", () => {
  it("öndeki kayayı iki kristale böler ve isabeti bir kez sayar", () => {
    const f = launch(() => 0.5);
    const far = { ...f.rocks[0], x: 0, y: 0, z: 5 };
    f.rocks = [far, { ...far, z: 3 }];
    expect(step(f, 1 / 60, true, false)).toContain("split");
    expect(f.rocks).toContain(far);
    expect(f.rocks.filter((r) => r.fragment)).toHaveLength(2);
    expect(f.score).toBe(45);
    expect(step(f, 1 / 60, true, false)).not.toContain("fire");
  });
  it("son kristal yeni kuşağı açar ve gemiyi onarır", () => {
    const f = launch(() => 0.5);
    f.hull = 2;
    f.cleared = quota(1) - 1;
    f.rocks = [{ ...f.rocks[0], fragment: true }];
    expect(step(f, 1 / 60, true, false)).toContain("wave");
    expect([f.wave, f.hull, f.cleared]).toEqual([2, 3, 0]);
  });
  it("kalkan çarpışmayı karşılar, dolmadan tekrar açılamaz", () => {
    const f = launch();
    f.rocks = [{ ...f.rocks[0], x: 0, y: 0, z: 0.12 }];
    expect(step(f, 0.016, false, true)).toContain("shield");
    expect(f.hull).toBe(3);
    expect(step(f, 0.016, false, true)).not.toContain("shield");
  });
  it("son çarpışma uçuşu bitirir ve donmuş oyunda puan değişmez", () => {
    const f = launch();
    f.hull = 1;
    f.rocks = [{ ...f.rocks[0], x: 0, y: 0, z: 0.1 }];
    expect(step(f, 0.016, false, false)).toContain("end");
    expect(step(f, 0.5, true, true)).toEqual([]);
  });
});

it("tam zamanında açılan kalkan iki kristal yansıtır, eski kalkan yalnızca korur", () => {
  for (const fresh of [true, false]) {
    const f = launch(() => 0.5);
    f.rocks = [{ ...f.rocks[0], x: 0, y: 0, z: 0.1 }];
    if (!fresh) f.shield = 0.5;
    const events = step(f, 0.016, false, fresh, () => 0.5);
    expect(f.hull).toBe(3);
    expect(events.includes("echo")).toBe(fresh);
    expect(f.rocks.filter((r) => r.fragment)).toHaveLength(fresh ? 2 : 0);
    expect(f.score).toBe(fresh ? 120 : 0);
  }
});

it("Bakır Geçit kristal kotasından sonra halkayı gerçekten uçmayı gerektirir; kaçırınca yeni kapı gelir", () => {
  const f = launch(() => .5);
  f.wave = 2; f.cleared = quota(2); f.spawnIn = 100; f.rocks = [];
  f.gate = {x: .56, y: .27, z: .2};
  expect(step(f, .02, false, false, () => .5)).not.toContain("gate");
  expect(f.wave).toBe(2);
  for (let i=0;i<280&&f.wave===2;i++) step(f,.02,false,false,()=>.5);
  expect(f.wave).toBe(3);
  expect(f.score).toBe(350);
});

it("Çifte Ay Tüneli iki halkayı sayar ve akıntı kayaları yana taşır", () => {
  const f = launch(() => .5);
  f.wave = 4; f.cleared = quota(4);
  const x = f.rocks[0].x;
  for(let i=0;i<2;i++) {
    f.gate={x:0,y:0,z:.20};
    expect(step(f,.02,false,false,()=>.5)).toContain("gate");
    expect(f.wave).toBe(i === 0 ? 4 : 5);
  }
  expect(f.rocks[0].x).not.toBe(x);
});
