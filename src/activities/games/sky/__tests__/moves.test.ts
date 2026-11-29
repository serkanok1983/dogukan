import { describe, expect, it } from "vitest";
import { createWorld, stepWorld, type SkyEvent, type SkyInput, type SkyWorld } from "../world";

const idle: SkyInput = { forward: 0, right: 0, yaw: 0, jump: false, build: false };
const frame = 1 / 60;

function tick(world: SkyWorld, input: Partial<SkyInput> = {}, frames = 1) {
  const events: SkyEvent[] = [];
  for (let i = 0; i < frames; i++) {
    events.push(...stepWorld(world, {
      ...idle, ...input, jump: i === 0 && !!input.jump, punch: i === 0 && !!input.punch,
    }, frame));
  }
  return events;
}

describe("Gök Adaları hareketleri", () => {
  it("B serisi sırayla iki yakın vuruş ve arka tarafa da erişen dönüş yapar", () => {
    const world = createWorld();
    const spring = world.targets[0];
    tick(world, {}, 5);
    const initialX = spring.x;
    const initialY = spring.y;
    tick(world, {}, 8);
    expect(spring.x).not.toBe(initialX);
    expect(spring.y).not.toBe(initialY);
    for (const [i, move] of ["punch1", "punch2", "punch3"].entries()) {
      Object.assign(world.player, { x: spring.x, z: spring.z + (i === 2 ? 1.6 : -0.85) });
      const events = tick(world, { punch: true }, 8);
      expect(world.player.action).toBe(move);
      expect(events.filter(e => e === "hit")).toHaveLength(1);
      expect(events.filter(e => e === "defeat")).toHaveLength(i === 2 ? 1 : 0);
      expect(spring.health).toBe([2, 1, 0][i]);
      if (i === 1) expect(spring.kickZ).toBeGreaterThan(0.5);
    }
    expect(spring.alive).toBe(false);
    expect(world.targets[1].alive).toBe(true);
    tick(world, {}, 45);
    tick(world, { punch: true });
    expect(world.player.action).toBe("punch1");
    expect(createWorld().targets.every(t => t.alive)).toBe(true);
  });

  it("koşarken B ileri atılmayı başlatır ve yalnız temas ettiği hedefe çarpar", () => {
    const world = createWorld();
    const spring = world.targets[0];
    spring.anchor.x = 0;
    spring.anchor.z = 3.6;
    tick(world, { forward: 1 }, 15);
    const z = world.player.z;
    const events = tick(world, { forward: 1, punch: true }, 15);
    expect(events).toContain("dash");
    expect(world.player.z - z).toBeGreaterThan(2.5);
    expect(events.filter(e => e === "hit")).toHaveLength(1);
    expect(spring.health).toBe(1);
    expect(world.targets[1].health).toBe(3);
  });

  it("B ardından A ile oyuncu ve yakındaki hedef yükselir, geç basılan A normal zıplar", () => {
    const world = createWorld();
    const spring = world.targets[0];
    tick(world);
    Object.assign(world.player, { x: spring.x, z: spring.z - 0.7 });
    tick(world, { punch: true }, 7);
    expect(tick(world, { jump: true })).toContain("uppercut");
    expect(world.player.vy).toBeGreaterThan(9);
    expect(spring.lift).toBeGreaterThan(1);
    const late = createWorld();
    tick(late, { punch: true }, 30);
    expect(tick(late, { jump: true })).toEqual(["jump"]);
  });

  it("A ardından B inişi hızlandırır, yer darbesi iki yakındaki hedefe bir kez ulaşır", () => {
    const world = createWorld();
    for (const [i, spring] of world.targets.slice(0, 2).entries()) {
      spring.anchor = { x: i ? -1.8 : 1.8, y: 0, z: 0 };
      spring.bank = world.stage.platforms[0];
    }
    tick(world, { jump: true }, 12);
    const dive = tick(world, { punch: true });
    expect(dive).toContain("dive");
    expect(world.player.vy).toBeLessThan(-12);
    const impact = tick(world, {}, 14);
    expect(impact.filter(e => e === "slam")).toHaveLength(1);
    expect(impact.filter(e => e === "hit")).toHaveLength(2);
    expect(world.targets.map(t => t.alive)).toEqual([false, false, true]);
    expect(world.player.slamTime).toBeGreaterThan(0);
    expect(world.player.grounded).toBe(true);
  });

  it.each([0, 1, 2])("%i adasında duvarın güney yüzüne yürüyüp tepesine çıkılır", index => {
    const world = createWorld(index);
    const wall = world.stage.walls[0];
    world.player.x = wall.x;
    const events = tick(world, { forward: 1 }, 18);
    expect(events).toContain("climb");
    expect(world.player.climbing).toBe(true);
    const y = world.player.y;
    tick(world, {}, 6);
    expect(world.player.y).toBeCloseTo(y);
    for (let i = 0; world.player.climbing && i < 120; i++) tick(world, { forward: 1 });
    expect(world.player.y).toBeCloseTo(wall.y);
    expect(world.player.grounded).toBe(true);
    expect(world.player.climbing).toBe(false);
  });

  it("duvarda A yüzeyden dışarı zıplatır; diğer kaya yüzeylerine yapışılmaz", () => {
    const world = createWorld();
    const wall = world.stage.walls[0];
    world.player.x = wall.x;
    tick(world, { forward: 1 }, 28);
    const z = world.player.z;
    expect(tick(world, { jump: true }, 5)).toContain("wallJump");
    expect(world.player.z).toBeLessThan(z - 0.25);
    expect(world.player.vy).toBeGreaterThan(5);
    expect(world.player.climbing).toBe(false);
    // Approach the same tower from the back, where there are no holds.
    Object.assign(world.player, { x: wall.x, y: 0, z: wall.z + wall.d / 2 + 1, vy: 0, vz: 0 });
    expect(tick(world, { forward: -1 }, 55)).not.toContain("climb");
    expect(world.player.y).toBe(0);
  });

  it("ilk adada A'yı tutarak yükselip yön verilir, yakıt bitince düşülür ve karada dolar", () => {
    const world = createWorld();
    const events = tick(world, { jump: true, jumpHeld: true, right: 1 }, 22);
    expect(events).toContain("fly");
    expect(world.player.flying).toBe(true);
    const x = world.player.x, y = world.player.y;
    tick(world, { jumpHeld: true, right: 1 }, 10);
    expect(world.player.x).toBeGreaterThan(x + 0.8);
    expect(world.player.y).toBeGreaterThan(y);
    tick(world, { jumpHeld: true }, 56);
    expect(world.player.y).toBeGreaterThan(4);
    expect(world.player.fuel).toBe(0);
    expect(world.player.flying).toBe(false);
    tick(world, {}, 100);
    expect(world.player.grounded).toBe(true);
    expect(world.player.fuel).toBe(1);
    const tap = createWorld();
    expect(tick(tap, { jump: true }, 60)).not.toContain("fly");
    expect(tap.player.fuel).toBe(1);
  });

  it("yan taraftaki yaratığa yakınken B'ye basılınca ayı hedefe dönüp vurur", () => {
    const world = createWorld();
    const spring = world.targets[0];
    tick(world, {}, 2);
    // Ayı yaratığın solunda durur ve başlangıçta ileri (+z) bakar.
    Object.assign(world.player, { x: spring.x - 0.9, z: spring.z, heading: 0 });
    const events = tick(world, { punch: true }, 6);
    expect(events).toContain("hit");
    expect(world.player.heading).toBeGreaterThan(1);
  });
});
