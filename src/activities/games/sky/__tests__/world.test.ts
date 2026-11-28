import { describe, expect, it } from "vitest";
import { loadCheckpoint, saveCheckpoint } from "../checkpoint";
import { createWorld, isCrystalAvailable, isStoryMarkReady, MAX_HEALTH, requiresStoryPunch, routeActionAt, routePictureIndex, STAGES, STARTING_LIVES, stepWorld, type SkyEvent, type SkyInput, type SkyWorld, type Vec3 } from "../world";

const idle: SkyInput = { right: 0, forward: 0, yaw: 0, jump: false, build: false };
const frame = 1 / 60;
const mainRouteJumps = [
  [6.6], [6.7, 13.7], [6.7, 13.1, 19.8], [7.1], [7.1, 13.5], [7.1, 14.7],
  [7.1, 14.0], [7.1, 13.9], [7.1, 13.9, 20.9],
  [7.1, 14.45], [7.1, 14, 21], [7.1, 14.2],
  [7.55, 14.15], [7.1, 14.4], [7.1, 15.25, 22.85],
  [8.25, 15.55], [7.1, 14.7], [7.7, 14.6, 22.55],
  [7.9, 14.8], [7.1, 14.65], [7.5, 15.3, 23.65],
  [7.65, 14.6], [7.1, 15.25], [7.45, 14.95, 23.45], [7.65, 14.6],
];

function walkTo(world: SkyWorld, target: Vec3, jumpAtZ?: number) {
  let jumped = false;
  const events: SkyEvent[] = [];
  for (let i = 0; i < 400; i++) {
    const dx = target.x - world.player.x;
    const dz = target.z - world.player.z;
    if (world.won || (Math.hypot(dx, dz) < 0.15 && world.player.grounded)) return events;
    const jump = jumpAtZ !== undefined && world.player.z >= jumpAtZ && !jumped;
    if (jump) jumped = true;
    events.push(...stepWorld(world, { ...idle, right: dx, forward: dz, jump }, frame));
  }
  throw new Error(`Could not reach ${target.x}, ${target.z} from ${world.player.x}, ${world.player.y}, ${world.player.z}`);
}

function helpFriendOnBank(world: SkyWorld, index: number) {
  const { story } = world.stage;
  if (!story) return;
  for (const [i, mark] of story.marks.entries()) {
    if (world.storyDone[i] || (mark.route && i !== world.storyDone.indexOf(false))) continue;
    // The next mark can send the bear back over a gap it already crossed.
    const returnToFirstBank = index === 1 && i > 0 && mark.y === world.stage.platforms[0].y;
    if (returnToFirstBank) {
      walkTo(world, world.stage.crystals[1]);
      walkTo(world, { x: 1.6, y: world.stage.platforms[1].y, z: 10 });
      expect(walkTo(world, { x: 0, y: 0, z: 6 }, -Infinity)).not.toContain("respawn");
    } else if (mark.y !== world.stage.platforms[index].y) continue;
    walkTo(world, mark);
    const count = mark.route?.count ?? 1;
    for (let beat = 0; beat < count && !world.storyDone[i]; beat++) {
      if (requiresStoryPunch(mark, world.routeCount)) {
        stepWorld(world, { ...idle, punch: true }, frame);
      } else if (mark.route) {
        stepWorld(world, { ...idle, jump: true }, frame);
        walkTo(world, mark);
      }
    }
    expect(world.storyDone[i]).toBe(true);
    if (returnToFirstBank) {
      walkTo(world, world.stage.crystals[0]);
      expect(walkTo(world, world.stage.crystals[1], mainRouteJumps[world.stageIndex][0])).not.toContain("respawn");
    }
  }
  walkTo(world, world.stage.crystals[index]);
}

describe("Gök Adaları parkuru", () => {
  it.each(STAGES.map((stage, index) => [index, stage] as const))(
    "%i adası yürüme, zıplama ve yapım girdileriyle tamamlanır", (index, stage) => {
      const world = createWorld(index);
      // Approach each launch with space to run up. These cover every main
      // route, from spawn to the beacon, without editing any player state.
      const launches = mainRouteJumps[index];
      let jumps = 0;
      for (let i = 0; i < stage.bridge.length; i++) {
        const events = walkTo(world, stage.crystals[i], launches[i - 1]);
        expect(events).not.toContain("respawn");
        jumps += events.filter((event) => event === "jump").length;
        helpFriendOnBank(world, i);
      }
      expect(jumps).toBe(stage.bridge.length - 1);
      expect(world.inventory).toBe(stage.bridge.length);
      expect(stepWorld(world, { ...idle, build: true }, frame)).not.toContain("build");
      walkTo(world, stage.station);
      expect(world.nearBuild).toBe(true);
      for (let i = 0; i < stage.bridge.length; i++) {
        expect(stepWorld(world, { ...idle, build: true }, frame)).toContain("build");
        expect(world.inventory).toBe(stage.bridge.length - i - 1);
        expect(world.built).toBe(i + 1);
      }
      const finish = walkTo(world, stage.beacon);
      expect(finish.filter(e => e === "beaconCollect")).toHaveLength(1);
      expect(finish).toContain("win");
      expect(world.won).toBe(true);
      expect(stepWorld(world, idle, frame)).toEqual([]);
    },
  );

  it("düşüşte güvenli adaya dönülür ve toplanan kristal korunur", () => {
    const world = createWorld();
    walkTo(world, world.stage.crystals[0]);
    let returns = 0;
    for (let i = 0; i < 200 && !returns; i++) {
      returns += Number(stepWorld(world, { ...idle, right: 1 }, frame).includes("respawn"));
    }
    expect(returns).toBe(1);
    expect(world.player.grounded).toBe(true);
    expect(world.inventory).toBe(1);
    expect(world.collected[0]).toBe(true);
    expect(world.won).toBe(false);
  });

  it.each(STAGES.map((stage, index) => [index, stage] as const))(
    "%i adasında kayalardaki sandığı açıp tüm kristalleri toplayarak feneri yakmak mümkün", (index, stage) => {
      const world = createWorld(index);
      walkTo(world, stage.crystals[0]);
      const steps = stage.platforms.filter((platform) => platform.kind === "rock");
      const first = steps[0];
      const launch = index === 0
        ? { x: -4.9, y: 0, z: 5.5 }
        : { x: first.x, y: 0, z: 6.8 };
      walkTo(world, launch);
      for (const step of steps.slice(0, 2)) {
        expect(walkTo(world, step, -Infinity)).toContain("jump");
      }
      expect(world.collected[stage.crystals.length - 1]).toBe(false);
      expect(stepWorld(world, { ...idle, punch: true }, frame)).toContain("release");
      expect(world.collected[stage.crystals.length - 1]).toBe(true);
      expect(world.inventory).toBe(2);
      // Return from the side ledge and use the main banks to reach the
      // remaining crystals, including the last loose one beyond the cost.
      for (let i = 0; i < 30; i++) stepWorld(world, idle, frame);
      for (const landing of [steps[0], launch]) {
        expect(walkTo(world, landing, -Infinity)).not.toContain("respawn");
      }
      walkTo(world, stage.crystals[0]);
      const launches = mainRouteJumps[index];
      helpFriendOnBank(world, 0);
      for (let i = 1; i < stage.bridge.length; i++) {
        expect(walkTo(world, stage.crystals[i], launches[i - 1])).toContain("collect");
        helpFriendOnBank(world, i);
      }
      expect(world.collected.every(Boolean)).toBe(true);
      walkTo(world, stage.station);
      for (let i = 0; i < stage.bridge.length; i++) {
        expect(stepWorld(world, { ...idle, build: true }, frame)).toContain("build");
      }
      expect(stepWorld(world, { ...idle, build: true }, frame)).not.toContain("build");
      expect(world.nearBuild).toBe(false);
      expect(world.inventory).toBe(1);
      expect(walkTo(world, stage.beacon)).toContain("win");
    },
  );

  it("köprü bittikten sonra kapalı sandık açılırsa son kristal yalnız bir kez alınır", () => {
    const world = createWorld();
    world.built = world.stage.bridge.length;
    world.collected.fill(true, 0, world.built);
    const index = world.collected.length - 1;
    const crate = world.targets.find(t => t.kind === "crate")!;
    Object.assign(world.player, { x: crate.x, y: crate.y, z: crate.z });
    expect(isCrystalAvailable(world, index)).toBe(false);
    expect(stepWorld(world, idle, frame)).not.toContain("collect");
    expect(stepWorld(world, { ...idle, punch: true }, frame)).toEqual(["punch", "hit", "release", "collect"]);
    expect(stepWorld(world, idle, frame)).not.toContain("collect");
    expect(isCrystalAvailable(world, index)).toBe(false);
    expect(world.inventory).toBe(1);
  });

  it("Çam Koyu'nda iki kristalle hiç parça kurmadan kemere uçmak fener elmasını alıp bölümü bitirir", () => {
    const world = createWorld();
    const { stage } = world;
    walkTo(world, stage.crystals[0]);
    walkTo(world, stage.crystals[1], mainRouteJumps[0][0]);
    walkTo(world, stage.station);
    expect(world).toMatchObject({ built: 0, inventory: 2, beaconCollected: false });
    const events: SkyEvent[] = [];
    for (let i = 0; !world.won && i < 220; i++) {
      events.push(...stepWorld(world, {
        ...idle, right: stage.beacon.x - world.player.x, forward: stage.beacon.z - world.player.z,
        jump: i === 0, jumpHeld: i < 65,
      }, frame));
    }
    expect(events).not.toContain("respawn");
    expect(events.slice(-4)).toEqual(["beaconCollect", "build", "build", "win"]);
    expect(world).toMatchObject({ inventory: 0, built: 2, beaconCollected: true, won: true });
    expect(stepWorld(world, idle, frame)).toEqual([]);
  });

  it.each(["istasyon", "kemer"])("erken alınan fener elması korunur; son kristalle %s üzerinden kazanılır", where => {
    const world = createWorld();
    walkTo(world, world.stage.crystals[0]);
    Object.assign(world.player, world.stage.station);
    expect(stepWorld(world, { ...idle, build: true }, frame)).toContain("build");
    expect(stepWorld(world, { ...idle, build: true }, frame)).not.toContain("build");
    Object.assign(world.player, world.stage.beacon);
    expect(stepWorld(world, idle, frame)).toEqual(["beaconCollect"]);
    expect(stepWorld(world, idle, frame)).toEqual([]);
    expect(world).toMatchObject({ won: false, inventory: 0, built: 1, beaconCollected: true });
    expect(world.checkpoint.z).toBeLessThan(world.stage.bridge[0].z);
    const crystal = world.stage.crystals[1];
    Object.assign(world.player, { x: crystal.x, y: crystal.y - 0.95, z: crystal.z });
    expect(stepWorld(world, idle, frame)).toEqual(["collect"]);
    Object.assign(world.player, where === "istasyon" ? world.stage.station : world.stage.beacon);
    expect(stepWorld(world, { ...idle, build: where === "istasyon" }, frame)).toEqual(["build", "win"]);
    expect(world).toMatchObject({ inventory: 0, built: 2, beaconCollected: true, won: true });
    expect(stepWorld(world, idle, frame)).toEqual([]);
  });

  it("eksik malzemeyle kaidenin kenarına dokunmak yalnızca fener elmasını alır", () => {
    const world = createWorld(1);
    world.inventory = 1;
    world.collected[0] = true;
    const goal = world.stage.beacon;
    Object.assign(world.player, goal, { z: goal.z - 1.25 });
    expect(stepWorld(world, idle, frame)).toEqual(["beaconCollect"]);
    expect(world).toMatchObject({ inventory: 1, built: 0, won: false });
  });

  it.each(["zıplayarak", "süzülerek"])("hazır fenerin kemerinden %s geçilince fener havadayken yanar", move => {
    const world = createWorld(1);
    const goal = world.stage.beacon;
    world.built = world.stage.bridge.length;
    Object.assign(world.player, goal, { z: goal.z - 2.5 });
    for (let i = 0; i < 50 && !world.won; i++) {
      stepWorld(world, { ...idle, forward: 1, jump: i === 0 || (move === "süzülerek" && i === 6) }, frame);
    }
    expect(world.player.grounded).toBe(false);
    expect(world.player.gliding).toBe(move === "süzülerek");
    expect(world.player.y).toBeGreaterThan(goal.y + 0.8);
    expect(world.won).toBe(true);
  });

  it.each([
    { side: 0, height: 4.8, missing: 0 },
    { side: 0, height: -5.9, missing: 0 },
    { side: 1.8, height: 0, missing: 0 },
    { side: 0, height: 0.9, missing: 1 },
  ])("kemere girmeyen veya köprüsü eksik oyuncu feneri yakamaz ($side, $height, $missing)", ({ side, height, missing }) => {
    const world = createWorld(1);
    const goal = world.stage.beacon;
    world.built = world.stage.bridge.length - missing;
    Object.assign(world.player, { x: goal.x + side, y: goal.y + height, z: goal.z, grounded: false });
    expect(stepWorld(world, idle, frame)).not.toContain("win");
    expect(world.won).toBe(false);
    expect(world.beaconCollected).toBe(missing === 1);
  });

  it("kamera döndüğünde ileri hareket de döner, çapraz koşu hız kazandırmaz", () => {
    const a = createWorld();
    const b = createWorld();
    for (let i = 0; i < 20; i++) {
      stepWorld(a, { ...idle, forward: 1, yaw: Math.PI / 2 }, frame);
      stepWorld(b, { ...idle, right: 1, forward: 1 }, frame);
    }
    expect(a.player.x).toBeGreaterThan(1);
    expect(a.player.z).toBeCloseTo(0);
    expect(Math.hypot(a.player.vx, a.player.vz)).toBeCloseTo(Math.hypot(b.player.vx, b.player.vz));
  });

  it("planör ikinci adada açılır, düşüşü yavaşlatır ve yere inince kapanır", () => {
    function jumpDistance(stageIndex: number, deploy: boolean) {
      const world = createWorld(stageIndex);
      world.player.z = -2.5;
      const events: SkyEvent[] = [];
      let sink = 0;
      for (let i = 0; i < 120; i++) {
        // A further tap while already gliding must not add lift or redeploy.
        const jump = i === 0 || (deploy && (i === 12 || i === 23));
        events.push(...stepWorld(world, { ...idle, forward: 1, jump }, frame));
        if (world.player.gliding) sink = Math.min(sink, world.player.vy);
        if (world.player.grounded) {
          expect(world.player.gliding).toBe(false);
          return { distance: world.player.z + 2.5, sink, events };
        }
      }
      throw new Error("Süzülme sonrası yere inilemedi");
    }
    expect(jumpDistance(0, true).events).not.toContain("glide");
    const jump = jumpDistance(1, false);
    for (const stageIndex of [1, 2]) {
      const glide = jumpDistance(stageIndex, true);
      expect(glide.events.filter(e => e === "glide")).toHaveLength(1);
      expect(glide.distance).toBeGreaterThan(jump.distance + 1);
      expect(glide.sink).toBeLessThan(0);
      expect(glide.sink).toBeGreaterThan(-3);
    }
  });

  it("kenardan ayrılır ayrılmaz ilk basış zıplatır, sonraki basış planörü açar", () => {
    const world = createWorld(1);
    for (let i = 0; world.player.grounded && i < 120; i++) {
      stepWorld(world, { ...idle, right: 1 }, frame);
    }
    expect(world.player.grounded).toBe(false);
    const tap = { ...idle, jump: true };
    expect(stepWorld(world, tap, frame)).toContain("jump");
    expect(world.player.gliding).toBe(false);
    expect(stepWorld(world, tap, frame)).toContain("glide");
  });

  it("Buz Sırtı'nın taşında duruş mesafesi uzar, ahşap köprüde normal kalır", () => {
    function stoppingDistance(stageIndex: number, bridge = false) {
      const world = createWorld(stageIndex);
      if (bridge) {
        world.built = world.stage.bridge.length;
        Object.assign(world.player, world.stage.bridge[0]);
      }
      for (let i = 0; i < 20; i++) stepWorld(world, { ...idle, forward: 1 }, frame);
      const release = world.player.z;
      for (let i = 0; i < 40; i++) stepWorld(world, idle, frame);
      expect(world.player.vz).toBe(0);
      return world.player.z - release;
    }
    const meadow = stoppingDistance(0);
    const ice = stoppingDistance(2);
    expect(ice - meadow).toBeGreaterThan(0.4);
    expect(ice - meadow).toBeLessThan(0.9);
    expect(stoppingDistance(2, true)).toBeCloseTo(meadow);
  });
});

describe("Gök Adaları arkadaş görevleri", () => {
  it("Pera'nın sağ çarkı önce tek uyarı verir; sol ve sağ çarklara yürümek değirmeni çalıştırır", () => {
    const world = createWorld(3);
    const [left, right] = world.stage.story!.marks;
    expect(walkTo(world, right).filter(e => e === "storyMiss")).toHaveLength(1);
    for (let i = 0; i < 30; i++) {
      expect(stepWorld(world, idle, frame)).not.toContain("storyMiss");
    }
    expect(world.storyDone).toEqual([false, false]);
    walkTo(world, world.stage.crystals[0]);
    expect(walkTo(world, right).filter(e => e === "storyMiss")).toHaveLength(1);
    expect(walkTo(world, left)).toContain("storyStep");
    expect(world.storyDone).toEqual([true, false]);
    expect(walkTo(world, right)).toContain("storyStep");
    expect(world.storyDone).toEqual([true, true]);
    expect(world.won).toBe(false);
  });

  it("Tıkır'ın çanları yakında yumruk ister, serbest sırada çalışır ve aynı çan iki kere sayılmaz", () => {
    const world = createWorld(4);
    const [first, second, third] = world.stage.story!.marks;
    const punch = { ...idle, punch: true };
    expect(stepWorld(world, punch, frame)).not.toContain("storyStep");
    expect(walkTo(world, second)).not.toContain("storyStep");
    expect(stepWorld(world, punch, frame)).toContain("storyStep");
    expect(stepWorld(world, punch, frame)).not.toContain("storyStep");
    expect(world.storyDone).toEqual([false, true, false]);
    expect(walkTo(world, first)).not.toContain("storyStep");
    expect(stepWorld(world, punch, frame)).toContain("storyStep");
    walkTo(world, third, 7.1);
    expect(stepWorld(world, punch, frame)).toContain("storyStep");
    expect(world.storyDone).toEqual([true, true, true]);
    expect(world.won).toBe(false);
  });

  it.each([[0, 2], [2, 0]])("Köpük'ün %i. mühründeki ay önce seçilebilir; ikinci ay güneşi bekler", (first, last) => {
    const world = createWorld(5);
    const marks = world.stage.story!.marks;
    expect(walkTo(world, marks[1]).filter(e => e === "storyMiss")).toHaveLength(1);
    expect(walkTo(world, marks[first])).toContain("storyStep");
    const oneMoon = [...world.storyDone];
    expect(walkTo(world, marks[last]).filter(e => e === "storyMiss")).toHaveLength(1);
    expect(world.storyDone).toEqual(oneMoon);
    expect(walkTo(world, marks[1])).toContain("storyStep");
    expect(walkTo(world, marks[last])).toContain("storyStep");
    expect(world.storyDone).toEqual([true, true, true]);
    expect(world.won).toBe(false);
  });

  it("mührün üzerinden havada geçmek onu yakmaz, ayağın güverteye değmesi gerekir", () => {
    const w = createWorld(5);
    const moon = w.stage.story!.marks[2];
    walkTo(w, { x: moon.x, y: 0, z: moon.z - 2.1 });
    for (let i = 0; i < 28; i++) {
      const events = stepWorld(w, { ...idle, forward: moon.z - w.player.z, jump: i === 0 }, frame);
      expect(events).not.toContain("storyStep");
    }
    expect(w.player.grounded).toBe(false);
    expect(Math.abs(w.player.z - moon.z)).toBeLessThan(1.05);
    expect(walkTo(w, moon)).toContain("storyStep");
    expect(w.storyDone).toEqual([false, false, true]);
  });

  it("fener taşı ve köprü hazır beklerken son çarka dokunmak adayı bir defa bitirir", () => {
    const w = createWorld(3);
    walkTo(w, w.stage.crystals[0]);
    walkTo(w, w.stage.crystals[1], 7.1);
    walkTo(w, w.stage.station);
    for (let i = 0; i < 2; i++) stepWorld(w, { ...idle, build: true }, frame);
    expect(walkTo(w, w.stage.beacon)).toContain("beaconCollect");
    expect(w).toMatchObject({ beaconCollected: true, built: 2, inventory: 0, won: false });
    walkTo(w, { x: -1, y: 0.7, z: 10 });
    expect(walkTo(w, w.stage.crystals[0], -Infinity)).not.toContain("respawn");
    const [left, right] = w.stage.story!.marks;
    expect(walkTo(w, left)).not.toContain("win");
    const finish = walkTo(w, right);
    expect(finish.slice(-2)).toEqual(["storyStep", "win"]);
    expect(stepWorld(w, idle, frame)).toEqual([]);
  });

  it("Lila'nın öbür kıyıdaki sol şamandırası ilk seçilebilir; sağ etkinleşene kadar diğer sol bekler", () => {
    const w = createWorld(6);
    const [left, right, farLeft] = w.stage.story!.marks;
    expect(walkTo(w, right).filter(e => e === "storyMiss")).toHaveLength(1);
    walkTo(w, w.stage.crystals[0]);
    expect(walkTo(w, farLeft, 7.1)).toContain("storyStep");
    expect(w.storyDone).toEqual([false, false, true]);
    walkTo(w, { x: -0.5, y: 0.45, z: 10.15 });
    expect(walkTo(w, left, -Infinity)).toContain("storyMiss");
    expect(w.storyDone).toEqual([false, false, true]);
    expect(walkTo(w, right)).toContain("storyStep");
    expect(walkTo(w, left)).toContain("storyStep");
    expect(w.storyDone).toEqual([true, true, true]);
  });

  it("Gümbür'ün kabartmalı davulları yalnızca bir, iki, üç sırasıyla ve yakındaki yumrukla ses verir", () => {
    const w = createWorld(7);
    const [one, two, three] = w.stage.story!.marks;
    const hit = () => stepWorld(w, { ...idle, punch: true }, frame);
    expect(hit()).not.toContain("storyStep");
    expect(walkTo(w, three)).not.toContain("storyStep");
    expect(hit()).toContain("storyMiss");
    expect(stepWorld(w, idle, frame)).not.toContain("storyMiss");
    expect(w.storyDone).toEqual([false, false, false]);
    expect(walkTo(w, one)).not.toContain("storyStep");
    expect(hit()).toContain("storyStep");
    expect(hit()).not.toContain("storyStep");
    walkTo(w, three);
    expect(hit()).toContain("storyMiss");
    expect(w.storyDone).toEqual([true, false, false]);
    walkTo(w, two);
    expect(hit()).toContain("storyStep");
    walkTo(w, three);
    expect(hit()).toContain("storyStep");
    expect(w.storyDone).toEqual([true, true, true]);
  });

  it.each(STAGES.flatMap((_, index) => index >= 6 ? [index] : []))("%i adasında köprü ve fener tamam olsa bile arkadaşın görevi beklenir", index => {
    const w = createWorld(index);
    const launches = mainRouteJumps[index];
    for (let i = 0; i < w.stage.bridge.length; i++) {
      expect(walkTo(w, w.stage.crystals[i], launches[i - 1])).toContain("collect");
    }
    walkTo(w, w.stage.station);
    for (let i = 0; i < w.stage.bridge.length; i++) stepWorld(w, { ...idle, build: true }, frame);
    expect(walkTo(w, w.stage.beacon)).toContain("beaconCollect");
    expect(w.built).toBe(w.stage.bridge.length);
    expect(w.storyDone).toEqual(w.stage.story!.marks.map(() => false));
    expect(w.won).toBe(false);
  });

  it("Poyraz'ın ayı ve güneşi basarak yanar; hazır feneri yıldız gonguna dönüp yumruk atmak yakar", () => {
    const w = createWorld(8);
    const { stage } = w;
    const [moon, sun, star] = stage.story!.marks;
    walkTo(w, stage.crystals[0]);
    expect(walkTo(w, moon)).toContain("storyStep");
    walkTo(w, stage.crystals[1], 7.1);
    expect(walkTo(w, sun)).toContain("storyStep");
    walkTo(w, stage.crystals[2], 13.9);
    expect(walkTo(w, star)).not.toContain("storyStep");
    expect(w.storyDone).toEqual([true, true, false]);
    walkTo(w, stage.crystals[3], 20.9);
    walkTo(w, stage.station);
    for (let i = 0; i < stage.bridge.length; i++) stepWorld(w, { ...idle, build: true }, frame);
    expect(walkTo(w, stage.beacon)).toContain("beaconCollect");
    expect(w.won).toBe(false);
    walkTo(w, { x: -1, y: 1.6, z: 23.2 });
    expect(walkTo(w, star, -Infinity)).not.toContain("storyStep");
    const finish = stepWorld(w, { ...idle, punch: true }, frame);
    expect(finish.slice(-2)).toEqual(["storyStep", "win"]);
    expect(stepWorld(w, idle, frame)).toEqual([]);
  });
});

describe("Gök Adaları yön ve tekrar görevleri", () => {
  const punch = (w: SkyWorld) => stepWorld(w, { ...idle, punch: true }, 0.1);

  it.each([
    [9, ["left", "right", "left"], [1, 2, 3]],
    [10, ["right", "left", "right"], [2, 1, 3]],
  ] as const)("%i adasında aynı yöndeki diğer tokmak sırayı atlatmaz, her ayrı yumruk bir sayılır", (index, directions, counts) => {
    const w = createWorld(index, 2);
    const marks = w.stage.story!.marks;
    expect(marks.map(m => m.symbol)).toEqual(directions);
    expect(marks.map(m => m.route?.count)).toEqual(counts);
    expect(isStoryMarkReady(w, 2)).toBe(false);
    walkTo(w, w.stage.crystals[0]);
    walkTo(w, marks[2], 7.1);
    expect(punch(w)).toContain("storyMiss");
    expect(w.routeCount).toBe(0);
    walkTo(w, { x: w.stage.platforms[1].x, y: marks[2].y, z: 10 });
    walkTo(w, w.stage.crystals[0], -Infinity);
    for (const [i, mark] of marks.entries()) {
      expect(walkTo(w, mark, i === 2 ? 7.1 : undefined)).not.toContain("routeBeat");
      expect(isStoryMarkReady(w, i)).toBe(true);
      for (let beat = 1; beat <= counts[i]; beat++) {
        const events = punch(w);
        const final = beat === counts[i];
        expect(events.filter(e => e === "storyStep" || e === "routeBeat")).toEqual([final ? "storyStep" : "routeBeat"]);
        expect(w.routeCount).toBe(final ? 0 : beat);
        expect(w.storyDone[i]).toBe(final);
        // A held swing passes through many physics frames and counts only once.
        expect(stepWorld(w, idle, 0.1).filter(e => e === "storyStep" || e === "routeBeat")).toEqual([]);
      }
    }
    expect(w.storyDone).toEqual([true, true, true]);
    expect(w.lives).toBe(2);
    expect(w.won).toBe(false);
  });

  it("Şafak Bahçesi çıkıp dönmeyi ve zıplayıp inmeyi sayar; bekleme, yanlış hedef ve pedde yumruk sayılmaz", () => {
    const w = createWorld(11);
    const [pad, bell, farPad] = w.stage.story!.marks;
    expect(walkTo(w, pad).filter(e => e === "routeBeat")).toHaveLength(1);
    expect(w.routeCount).toBe(1);
    expect(punch(w)).not.toContain("routeBeat");
    for (let i = 0; i < 20; i++) stepWorld(w, idle, frame);
    expect(w.routeCount).toBe(1);
    walkTo(w, bell);
    expect(punch(w)).toContain("storyMiss");
    expect(w.routeCount).toBe(1);
    expect(walkTo(w, pad).filter(e => e === "routeBeat")).toHaveLength(1);
    expect(w.routeCount).toBe(2);
    expect(stepWorld(w, { ...idle, jump: true }, frame)).toContain("jump");
    expect(w.player.grounded).toBe(false);
    expect(w.routeCount).toBe(2);
    expect(walkTo(w, pad).filter(e => e === "storyStep")).toHaveLength(1);
    expect(w.routeCount).toBe(0);
    expect(w.storyDone).toEqual([true, false, false]);
    expect(walkTo(w, bell)).not.toContain("storyStep");
    expect(punch(w)).toContain("storyStep");
    walkTo(w, w.stage.crystals[0]);
    walkTo(w, w.stage.crystals[1], 7.1);
    walkTo(w, w.stage.crystals[2], 14.2);
    expect(walkTo(w, farPad)).toContain("routeBeat");
    expect(w.storyDone).toEqual([true, true, false]);
    expect(punch(w)).not.toContain("storyStep");
    walkTo(w, w.stage.station);
    for (let i = 0; i < w.stage.bridge.length; i++) stepWorld(w, { ...idle, build: true }, frame);
    expect(walkTo(w, w.stage.beacon)).toContain("beaconCollect");
    expect(w).toMatchObject({ won: false, routeCount: 1, built: 3 });
    walkTo(w, w.stage.station);
    expect(walkTo(w, farPad).slice(-2)).toEqual(["storyStep", "win"]);
    expect(w.routeCount).toBe(0);
    expect(w.storyDone).toEqual([true, true, true]);
  });

  it("Kıvıl'ın iki sol işareti noktalarıyla ayrılır; yanlış durağa ilk basış tek uyarı verir", () => {
    const w = createWorld(12);
    const [two, three] = w.stage.story!.marks;
    expect(two.symbol).toBe("left");
    expect(three.symbol).toBe("left");
    expect(walkTo(w, three).filter(e => e === "storyMiss")).toHaveLength(1);
    expect(stepWorld(w, idle, 0.1)).not.toContain("storyMiss");
    expect(w.routeCount).toBe(0);
    walkTo(w, two);
    expect(punch(w)).toContain("routeBeat");
    expect(punch(w)).toContain("storyStep");
    expect(walkTo(w, three)).toContain("routeBeat");
    expect(w.routeCount).toBe(1);
    expect(punch(w)).toContain("storyMiss");
    expect(stepWorld(w, idle, 0.1)).not.toContain("storyMiss");
    expect(w.routeCount).toBe(1);
  });

  it("Koru'da kıyının solundaki duvara yürüyüp tutamaklardan tepesine çıkılır", () => {
    const w = createWorld(12);
    const [wall] = w.stage.walls;
    walkTo(w, { x: wall.x, y: 0, z: wall.z - wall.d / 2 - 0.8 });
    const events: SkyEvent[] = [];
    for (let i = 0; i < 120 && w.player.y < wall.y; i++) {
      events.push(...stepWorld(w, { ...idle, forward: 1 }, frame));
    }
    expect(events).toContain("climb");
    expect(events).not.toContain("respawn");
    expect(w.player.y).toBeCloseTo(wall.y);
    expect(w.player.grounded).toBe(true);
  });

  it("Damla'nın bas-vur halkasına yaklaşırken erken başlayan yumruk sonraki harekete taşınmaz", () => {
    const w = createWorld(13);
    const [first, mixed] = w.stage.story!.marks;
    walkTo(w, first);
    for (let i = 0; i < 3; i++) punch(w);
    walkTo(w, { ...mixed, x: mixed.x + 1.2 });
    expect(stepWorld(w, { ...idle, punch: true }, frame)).toContain("storyMiss");
    expect(w.routeCount).toBe(0);
    const entering: SkyEvent[] = [];
    for (let i = 0; i < 14 && w.routeCount === 0; i++) {
      entering.push(...stepWorld(w, { ...idle, right: -1 }, frame));
    }
    expect(entering.filter(e => e === "routeBeat")).toHaveLength(1);
    expect(w.player.action).toMatch(/^punch/);
    expect(stepWorld(w, idle, 0.1)).not.toContain("storyStep");
    expect(w.routeCount).toBe(1);
    expect(punch(w)).toContain("storyStep");
    expect(w.storyDone).toEqual([true, true, false]);
    expect(w.routeCount).toBe(0);
  });

  it("Hilal'de vur-bas için beklemek ve ikinci kez vurmak geçersizdir; gerçek iniş halkayı tamamlar", () => {
    const w = createWorld(14);
    const [first, mixedRight, twinRight, last] = w.stage.story!.marks;
    expect(first.route?.pattern).toEqual(["punch", "step"]);
    expect(mixedRight.route?.pattern).toEqual(["step", "punch", "step"]);
    expect(twinRight.symbol).toBe(mixedRight.symbol);
    expect(last.route?.pattern).toEqual(["step", "step", "punch", "punch"]);
    walkTo(w, first);
    expect(punch(w)).toContain("routeBeat");
    expect(stepWorld(w, idle, 0.1)).not.toContain("storyStep");
    expect(punch(w)).toContain("storyMiss");
    for (let i = 0; i < 30; i++) {
      expect(stepWorld(w, idle, frame)).not.toContain("storyMiss");
    }
    expect(w.routeCount).toBe(1);
    expect(stepWorld(w, { ...idle, jump: true }, frame)).toContain("jump");
    expect(w.routeCount).toBe(1);
    expect(walkTo(w, first)).toContain("storyStep");
    expect(w.storyDone).toEqual([true, false, false, false]);
    expect(w.routeCount).toBe(0);
    walkTo(w, w.stage.crystals[0]);
    walkTo(w, w.stage.crystals[1], 7.1);
    walkTo(w, twinRight);
    expect(punch(w)).toContain("storyMiss");
    expect(w.routeCount).toBe(0);
    expect(walkTo(w, mixedRight)).toContain("routeBeat");
    expect(punch(w)).toContain("routeBeat");
    expect(w.routeCount).toBe(2);
    for (let i = 0; i < 30; i++) stepWorld(w, idle, frame);
    expect(w.routeCount).toBe(2);
    stepWorld(w, { ...idle, jump: true }, frame);
    expect(walkTo(w, mixedRight)).toContain("storyStep");
  });

  it.each([
    [15, ["forward:BA", "forward:ABA", "right:BBA"]],
    [16, ["back:ABA", "left:BAAB", "back:AABB", "forward:BAB"]],
    [17, ["right:ABA", "forward:BABA", "back:ABBA", "left:ABABA"]],
    [18, ["right:BAB", "right:ABA", "forward:AABB"]],
    [19, ["back:ABAA", "left:BABBA", "back:AABA", "forward:BABA"]],
    [20, ["forward:AAB", "left:ABBA", "left:ABAB", "right:ABBABB"]],
    [21, ["right:AAB", "right:AAB", "forward:ABBA"]],
    [22, ["back:AABB", "left:BABAA", "back:AABB", "forward:BABA"]],
    [23, ["forward:BAA", "left:AABAB", "left:AABBA", "right:ABBABA"]],
  ] as const)("%i adasının her okunda nokta sayısı ve hareket sırası eşleşir", (index, expected) => {
    const { marks } = STAGES[index].story!;
    const actual = marks.map(({ symbol, route }) => {
      expect(route!.pattern).toHaveLength(route!.count);
      expect(routeActionAt(route!, 0)).toBe(route!.action);
      return symbol + ":" + route!.pattern!.map(action => action === "step" ? "A" : "B").join("");
    });
    expect(actual).toEqual(expected);
  });

  it("Kıskaç'ın yan yana duran iki ileri okundan üç noktalı olan ilk işareti atlatmaz", () => {
    const w = createWorld(15);
    const [two, three] = w.stage.story!.marks;
    expect(walkTo(w, three).filter(e => e === "storyMiss")).toHaveLength(1);
    expect(w.routeCount).toBe(0);
    walkTo(w, two);
    expect(punch(w)).toContain("routeBeat");
    expect(walkTo(w, three)).toContain("storyMiss");
    expect(w.routeCount).toBe(1);
    expect(walkTo(w, two)).toContain("storyStep");
    expect(w.storyDone).toEqual([true, false, false]);
  });

  it("Yel'in son beş noktasında yanlış vuruş sayıyı korur, hazır feneri beşinci gerçek basış yakar", () => {
    const w = createWorld(17, 2);
    const [first, middle, lastBank, far] = w.stage.crystals;
    const marks = w.stage.story!.marks;
    walkTo(w, first);
    helpFriendOnBank(w, 0);
    walkTo(w, middle, 7.7);
    expect(walkTo(w, marks[2])).toContain("storyMiss");
    expect(w.storyDone).toEqual([true, false, false, false]);
    helpFriendOnBank(w, 1);
    walkTo(w, lastBank, 14.6);
    const lastMark = marks[3];
    expect(walkTo(w, lastMark)).toContain("routeBeat");
    expect(punch(w)).toContain("routeBeat");
    expect(w.routeCount).toBe(2);
    expect(punch(w)).toContain("storyMiss");
    for (let i = 0; i < 30; i++) expect(stepWorld(w, idle, frame)).not.toContain("storyMiss");
    expect(w.routeCount).toBe(2);
    expect(stepWorld(w, { ...idle, jump: true }, frame)).toContain("jump");
    expect(walkTo(w, lastMark)).toContain("routeBeat");
    expect(w.routeCount).toBe(3);
    expect(punch(w)).toContain("routeBeat");
    expect(w.routeCount).toBe(4);
    walkTo(w, lastBank);
    walkTo(w, far, 22.55);
    walkTo(w, w.stage.station);
    for (let span = 0; span < w.stage.bridge.length; span++) stepWorld(w, { ...idle, build: true }, frame);
    expect(walkTo(w, w.stage.beacon)).toContain("beaconCollect");
    expect(w).toMatchObject({ won: false, built: 4, routeCount: 4, lives: 2 });
    walkTo(w, w.stage.station);
    walkTo(w, { x: 0, y: 1.75, z: 24.95 });
    expect(walkTo(w, { x: 1.6, y: 1.1, z: 22 }, -Infinity)).toContain("jump");
    expect(walkTo(w, lastMark).slice(-2)).toEqual(["storyStep", "win"]);
    expect(w.storyDone).toEqual([true, true, true, true]);
    expect(w.routeCount).toBe(0);
  });

  it("Püskül'de iki sağ üçlüden diğerine basmak doğru hareket olsa da makarayı ilerletmez", () => {
    const w = createWorld(18);
    const [first, other] = w.stage.story!.marks;
    walkTo(w, first);
    expect(punch(w)).toContain("routeBeat");
    expect(walkTo(w, other)).toContain("storyMiss");
    expect(w.routeCount).toBe(1);
    expect(walkTo(w, first)).toContain("routeBeat");
    expect(w.routeCount).toBe(2);
    expect(punch(w)).toContain("storyStep");
    expect(w.storyDone).toEqual([true, false, false]);
  });

  it("Seksek'in eş sayıdaki geri okları ilk basışla başlar ama doğru ikinci eylem yalnız kendi işaretinde sayılır", () => {
    const w = createWorld(19);
    const [first, , twin] = w.stage.story!.marks;
    expect(walkTo(w, twin)).toContain("storyMiss");
    expect(walkTo(w, first)).toContain("routeBeat");
    expect(walkTo(w, twin)).toContain("storyMiss");
    expect(punch(w)).toContain("storyMiss");
    expect(w.routeCount).toBe(1);
    expect(walkTo(w, first)).toContain("storyMiss");
    expect(punch(w)).toContain("routeBeat");
    expect(w.routeCount).toBe(2);
    expect(w.storyDone).toEqual([false, false, false, false]);
  });

  it("Zarf'ın sol dörtlüleri ilk iki harekette aynı kalır; son ABB ritmini iki defa çalınca fener tamamlanır", () => {
    const w = createWorld(20, 2);
    const [first, middle, high, far] = w.stage.crystals;
    const [, left, otherLeft, six] = w.stage.story!.marks;
    walkTo(w, first);
    helpFriendOnBank(w, 0);
    walkTo(w, middle, 7.5);
    expect(walkTo(w, left)).toContain("routeBeat");
    expect(punch(w)).toContain("routeBeat");
    expect(walkTo(w, otherLeft)).toContain("storyMiss");
    expect(punch(w)).toContain("storyMiss");
    expect(w.routeCount).toBe(2);
    walkTo(w, left);
    expect(punch(w)).toContain("routeBeat");
    walkTo(w, middle);
    expect(walkTo(w, left)).toContain("storyStep");
    expect(walkTo(w, otherLeft)).toContain("routeBeat");
    expect(punch(w)).toContain("routeBeat");
    walkTo(w, middle);
    expect(walkTo(w, otherLeft)).toContain("routeBeat");
    expect(punch(w)).toContain("storyStep");
    expect(w.storyDone).toEqual([true, true, true, false]);
    walkTo(w, middle);
    walkTo(w, high, 15.3);
    expect(walkTo(w, six)).toContain("routeBeat");
    expect(punch(w)).toContain("routeBeat");
    expect(stepWorld(w, idle, 0.1)).not.toContain("routeBeat");
    expect(w.routeCount).toBe(2);
    expect(punch(w)).toContain("routeBeat");
    expect(punch(w)).toContain("storyMiss");
    expect(w.routeCount).toBe(3);
    walkTo(w, high);
    expect(walkTo(w, six)).toContain("routeBeat");
    expect(punch(w)).toContain("routeBeat");
    expect(stepWorld(w, idle, 0.1)).not.toContain("storyStep");
    expect(w.routeCount).toBe(5);
    walkTo(w, high);
    walkTo(w, far, 23.65);
    walkTo(w, w.stage.station);
    for (let span = 0; span < w.stage.bridge.length; span++) stepWorld(w, { ...idle, build: true }, frame);
    expect(walkTo(w, w.stage.beacon)).toContain("beaconCollect");
    expect(w).toMatchObject({ routeCount: 5, built: 4, won: false, lives: 2 });
    walkTo(w, w.stage.station);
    walkTo(w, { x: 0, y: 1.85, z: 25.65 });
    expect(walkTo(w, { x: 1.6, y: 1.2, z: 23 }, -Infinity)).toContain("jump");
    expect(walkTo(w, six)).toContain("storyMiss");
    expect(w.routeCount).toBe(5);
    expect(punch(w).slice(-2)).toEqual(["storyStep", "win"]);
    expect(w.routeCount).toBe(0);
    expect(stepWorld(w, idle, frame)).toEqual([]);
  });

  it.each([
    [21, ["start", "end", "start"], ["AAB", "BAA", "ABBA"]],
    [22, ["end", "start", "start", "end"], ["BBAA", "BABAA", "AABB", "ABAB"]],
    [23, ["end", "end", "end", "end"], ["AAB", "BABAA", "ABBAA", "ABABBA"]],
  ] as const)("%i adasının her panosundaki yıldız gerçek hareket sırasını belirler", (index, ends, expected) => {
    const { marks } = STAGES[index].story!;
    expect(marks.map(mark => mark.route?.readFrom)).toEqual(ends);
    const actual = marks.map(mark => {
      const route = mark.route!;
      expect(routePictureIndex(route, 0)).toBe(route.readFrom === "end" ? route.count - 1 : 0);
      expect(routePictureIndex(route, route.count - 1)).toBe(route.readFrom === "end" ? 0 : route.count - 1);
      return Array.from({ length: route.count }, (_, beat) => routeActionAt(route, beat) === "step" ? "A" : "B").join("");
    });
    expect(actual).toEqual(expected);
  });

  it("İpek'in aynı baskılı sağ oklarında yıldızın öteki uçta olması bas-bas-vur dizisini vur-bas-bas yapar", () => {
    const w = createWorld(21);
    const [start, end] = w.stage.story!.marks;
    expect(start.route?.pattern).toEqual(end.route?.pattern);
    expect(walkTo(w, end)).toContain("storyMiss");
    expect(walkTo(w, start)).toContain("routeBeat");
    expect(punch(w)).toContain("storyMiss");
    expect(w.routeCount).toBe(1);
    walkTo(w, w.stage.crystals[0]);
    expect(walkTo(w, start)).toContain("routeBeat");
    expect(punch(w)).toContain("storyStep");
    expect(walkTo(w, end)).toContain("storyMiss");
    expect(w.routeCount).toBe(0);
    expect(punch(w)).toContain("routeBeat");
    expect(punch(w)).toContain("storyMiss");
    expect(w.routeCount).toBe(1);
    walkTo(w, w.stage.crystals[0]);
    expect(walkTo(w, end)).toContain("routeBeat");
    stepWorld(w, { ...idle, jump: true }, frame);
    expect(walkTo(w, end)).toContain("storyStep");
    expect(w.storyDone).toEqual([true, true, false]);
  });

  it("Çakıl'ın ters altılısı 5/6 olarak geri yüklenir; hazır feneri basılı ilk resimdeki son basış yakar", () => {
    let w = createWorld(23, 2);
    const [first, middle, high, far] = w.stage.crystals;
    const six = w.stage.story!.marks[3];
    walkTo(w, first);
    helpFriendOnBank(w, 0);
    walkTo(w, middle, 7.45);
    helpFriendOnBank(w, 1);
    walkTo(w, high, 14.95);
    expect(walkTo(w, six)).toContain("routeBeat");
    expect(punch(w)).toContain("routeBeat");
    expect(punch(w)).toContain("storyMiss");
    expect(w.routeCount).toBe(2);
    walkTo(w, high);
    expect(walkTo(w, six)).toContain("routeBeat");
    expect(punch(w)).toContain("routeBeat");
    expect(stepWorld(w, idle, 0.1)).not.toContain("routeBeat");
    expect(punch(w)).toContain("routeBeat");
    expect(w.routeCount).toBe(5);
    expect(punch(w)).toContain("storyMiss");
    walkTo(w, high);
    walkTo(w, far, 23.45);
    walkTo(w, w.stage.station);
    for (let span = 0; span < w.stage.bridge.length; span++) stepWorld(w, { ...idle, build: true }, frame);
    expect(walkTo(w, w.stage.beacon)).toContain("beaconCollect");
    saveCheckpoint("serkan", w);
    w = loadCheckpoint("serkan");
    expect(w).toMatchObject({ stageIndex: 23, beaconCollected: true, built: 4, routeCount: 5, won: false, lives: 2 });
    expect(routePictureIndex(six.route!, w.routeCount)).toBe(0);
    walkTo(w, w.stage.station);
    walkTo(w, { x: 0, y: 1.85, z: 25.8 });
    expect(walkTo(w, { x: 1.6, y: 1.25, z: 23 }, -Infinity)).toContain("jump");
    expect(walkTo(w, six).slice(-2)).toEqual(["storyStep", "win"]);
    expect(w.routeCount).toBe(0);
    expect(stepWorld(w, idle, frame)).toEqual([]);
  });
});

describe("Gök Adaları canları ve yaratıklar", () => {
  function waitFor(world: SkyWorld, predicate: () => boolean, input = idle) {
    const events: SkyEvent[] = [];
    for (let i = 0; i < 360 && !predicate(); i++) events.push(...stepWorld(world, input, frame));
    expect(predicate()).toBe(true);
    return events;
  }

  it("ilk kristale yürüyen ayıya yaylı uyarı verir ve atıldığında bir kalp alır", () => {
    const w = createWorld();
    walkTo(w, w.stage.crystals[0]);
    const spring = w.targets[0];
    waitFor(w, () => spring.phase === "warn");
    const warning = [spring.x, spring.z, spring.heading];
    for (let i = 0; i < 28; i++) stepWorld(w, idle, frame);
    expect([spring.x, spring.z, spring.heading]).toEqual(warning);
    expect(w.health).toBe(MAX_HEALTH);
    const attack = waitFor(w, () => w.health < MAX_HEALTH);
    expect(attack.filter(e => e === "hurt")).toHaveLength(1);
    expect(w.invulnerableTime).toBeGreaterThan(1);
    const recovery = waitFor(w, () => spring.phase === "rest");
    expect(recovery).not.toContain("hurt");
    expect(w.lives).toBe(STARTING_LIVES);
    expect(w.health).toBe(2);
    expect(walkTo(w, w.stage.heart)).toContain("heal");
    expect(w.health).toBe(3);
    w.health = 2;
    expect(stepWorld(w, idle, frame)).not.toContain("heal");
  });

  it("atılma yönü sabitlendikten sonra havaya sıçramak hasarı önler", () => {
    const w = createWorld();
    walkTo(w, w.stage.crystals[0]);
    const spring = w.targets[0];
    waitFor(w, () => spring.phase === "warn" && spring.phaseTime < 0.15);
    expect(stepWorld(w, { ...idle, jump: true }, frame)).toContain("jump");
    const events = waitFor(w, () => spring.phase === "rest");
    expect(events).not.toContain("hurt");
    expect(w.health).toBe(MAX_HEALTH);
  });

  it("kanyon muhafızının yer halkasından sıçranır, yakın yumrukla uyarı kesilir ve muhafız yenilir", () => {
    const w = createWorld(1);
    const guard = w.targets.find(t => t.kind === "guardian")!;
    walkTo(w, w.stage.crystals[0]);
    walkTo(w, w.stage.crystals[1], 6.7);
    walkTo(w, w.stage.crystals[2], 13.7);
    waitFor(w, () => guard.phase === "warn" && guard.phaseTime < 0.14);
    stepWorld(w, { ...idle, jump: true }, frame);
    const evade = waitFor(w, () => guard.phase === "rest");
    expect(evade).not.toContain("hurt");
    walkTo(w, guard);
    const groundAttack = waitFor(w, () => guard.phase === "attack");
    expect(groundAttack).toContain("hurt");
    waitFor(w, () => guard.phase === "warn");
    const encounter: SkyEvent[] = [];
    for (let i = 0; i < 3; i++) {
      encounter.push(...stepWorld(w, { ...idle, punch: true }, frame));
      expect(guard.phase).toBe("rest");
      expect(guard.health).toBe([3, 2, 0][i]);
      for (let f = 0; f < 7; f++) encounter.push(...stepWorld(w, idle, frame));
    }
    expect(encounter.filter(e => e === "defeat")).toHaveLength(1);
    expect(encounter).not.toContain("hurt");
    expect(encounter).not.toContain("win");
    expect(guard.alive).toBe(false);
    expect(w.stageIndex).toBe(1);
  });

  it("kazanma ve ölüm aynı fizik adımına gelirse fener bölümü tek seferde bitirir", () => {
    const w = createWorld();
    w.health = w.lives = 1;
    w.invulnerableTime = 0;
    w.built = w.stage.bridge.length;
    const goal = w.stage.beacon;
    Object.assign(w.player, goal);
    const spring = w.targets[0];
    Object.assign(spring, { ...goal, phase: "attack", phaseTime: 0.36, anchor: goal,
      warnX: goal.x, warnZ: goal.z, bank: w.stage.platforms.find(p => p.kind === "island" && p.z > w.stage.bridge.at(-1)!.z) });
    expect(stepWorld(w, idle, frame)).toEqual(["beaconCollect", "win"]);
    expect(w).toMatchObject({ health: 1, lives: 1, won: true, gameOver: false });
    expect(stepWorld(w, idle, frame)).toEqual([]);
  });

  it("tam sağlıktayken kalp saklanır; dokuz düşüşte son can tükenir ve oyun bekler", () => {
    const w = createWorld();
    expect(walkTo(w, w.stage.heart)).not.toContain("heal");
    expect(w.heartTaken).toBe(false);
    walkTo(w, w.stage.crystals[0]);
    for (let i = 1; i <= 9; i++) {
      const events: SkyEvent[] = [];
      for (let f = 0; f < 160 && !events.includes("hurt"); f++) {
        events.push(...stepWorld(w, { ...idle, forward: -1 }, frame));
      }
      expect(events.filter(e => e === "hurt")).toHaveLength(1);
      expect(events.includes("lifeLost")).toBe(i % 3 === 0);
      expect(events.includes("respawn")).toBe(i < 9);
      expect(w.lives).toBe(3 - Math.floor(i / 3));
      expect(w.health).toBe(i === 9 ? 0 : 3 - i % 3);
      expect(w.inventory).toBe(1);
      expect(w.collected[0]).toBe(true);
      expect(w.gameOver).toBe(i === 9);
      if (i < 9) {
        expect(w.player.grounded).toBe(true);
        expect(w.invulnerableTime).toBeGreaterThan(1);
      }
    }
    const stopTime = w.clock;
    expect(stepWorld(w, { ...idle, punch: true, jump: true }, frame)).toEqual([]);
    expect(w.clock).toBe(stopTime);
    expect(createWorld(w.stageIndex)).toMatchObject({ lives: 3, health: 3, gameOver: false });
    expect(createWorld(2, 1)).toMatchObject({ lives: 1, health: 3, heartTaken: false });
  });
});
