import { beforeEach, expect, it } from "vitest";
import { progressKey, readJSON, removeKey, skyCheckpointKey, writeJSON } from "@/lib/storage";
import { loadCheckpoint, saveCheckpoint } from "../checkpoint";
import { friendDialogue } from "../dialogue";
import { createWorld } from "../world";

beforeEach(() => {
  removeKey(skyCheckpointKey("dogukan"));
  removeKey(skyCheckpointKey("serkan"));
});

it("açılan sandık ve kurulan köprü oyuncunun kaydına birlikte döner", () => {
  const w = createWorld(1);
  const crate = w.targets.find(t => t.kind === "crate")!;
  crate.alive = false;
  w.collected[0] = true;
  w.built = 1;
  w.checkpoint = w.stage.platforms[1];
  saveCheckpoint("dogukan", w);
  const restored = loadCheckpoint("dogukan");
  expect(restored.targets.find(t => t.kind === "crate")).toMatchObject({ alive: false, health: 0 });
  expect(restored).toMatchObject({ stageIndex: 1, inventory: 0, built: 1 });
  expect(restored.player.x).toBe(w.checkpoint.x);
  expect(loadCheckpoint("serkan").stageIndex).toBe(0);
});

it("önceki kayıtta alınmış kestirme kristalini sandığın içine geri koymaz", () => {
  const w = createWorld();
  const collected = w.collected.map((_, i) => i === w.collected.length - 1);
  writeJSON(skyCheckpointKey("dogukan"), { stage: 0, collected, built: 0, island: -1 });
  const restored = loadCheckpoint("dogukan");
  expect(restored.inventory).toBe(1);
  expect(restored.beaconCollected).toBe(false);
  expect(restored).toMatchObject({ health: 3, lives: 3, gameOver: false, heartTaken: false });
  expect(restored.targets.find(t => t.kind === "crate")?.alive).toBe(false);
  expect(readJSON(skyCheckpointKey("serkan"), null)).toBeNull();
});

it("kalpler, canlar, tüketilen kalp ve yenilmiş muhafız oyuncunun kaydından geri gelir", () => {
  const w = createWorld(1, 2);
  w.health = 1;
  w.heartTaken = true;
  w.targets.find(t => t.kind === "guardian")!.alive = false;
  saveCheckpoint("dogukan", w);
  const restored = loadCheckpoint("dogukan");
  expect(restored).toMatchObject({ lives: 2, health: 1, heartTaken: true, gameOver: false });
  expect(restored.invulnerableTime).toBeGreaterThan(0);
  expect(restored.targets.find(t => t.kind === "guardian")).toMatchObject({ alive: false, health: 0 });
  expect(loadCheckpoint("serkan")).toMatchObject({ lives: 3, health: 3, heartTaken: false });
  w.gameOver = true;
  w.health = w.lives = 0;
  saveCheckpoint("dogukan", w);
  expect(loadCheckpoint("dogukan")).toMatchObject({ health: 0, lives: 0, gameOver: true });
});

it("erken alınan fener elması kayıttan geri gelir ve köprü malzemesine eklenmez", () => {
  const world = createWorld(2);
  world.collected[0] = true;
  world.collected[1] = true;
  world.built = 1;
  world.beaconCollected = true;
  saveCheckpoint("dogukan", world);
  expect(loadCheckpoint("dogukan")).toMatchObject({
    stageIndex: 2, inventory: 1, built: 1, beaconCollected: true,
  });
  expect(loadCheckpoint("serkan").beaconCollected).toBe(false);
});

it("eski finalin sıfırladığı kaydı yeni sefere taşır, devam eden turu ve yeni tekrar seçimini korur", () => {
  const key = skyCheckpointKey("serkan");
  const reset = { stage: 0, collected: [false, false, false], built: 0, island: -1 };
  writeJSON("dogukan-scores-serkan", { "gok-adalari": 9 });
  try {
    writeJSON(key, reset);
    expect(loadCheckpoint("serkan").stage.name).toBe("Yel Değirmenleri");
    expect(loadCheckpoint("dogukan").stageIndex).toBe(0);
    writeJSON(key, { ...reset, collected: [true, false, false] });
    expect(loadCheckpoint("serkan")).toMatchObject({ stageIndex: 0, inventory: 1 });
    saveCheckpoint("serkan", createWorld());
    expect(loadCheckpoint("serkan").stageIndex).toBe(0);
    removeKey(key);
    writeJSON("dogukan-scores-serkan", null);
    expect(loadCheckpoint("serkan").stageIndex).toBe(0);
  } finally {
    removeKey("dogukan-scores-serkan");
  }
});

it("ikinci aydan başlayan iskele sırasını ve hangi çanın çalındığını geri getirir", () => {
  const harbor = createWorld(5, 2);
  harbor.storyDone = [false, true, true];
  saveCheckpoint("dogukan", harbor);
  expect(loadCheckpoint("dogukan")).toMatchObject({ stageIndex: 5, storyDone: [false, true, true], lives: 2 });
  harbor.storyDone = [false, true, false];
  saveCheckpoint("dogukan", harbor);
  expect(loadCheckpoint("dogukan").storyDone).toEqual([false, false, false]);
  const cave = createWorld(4);
  cave.storyDone[1] = true;
  saveCheckpoint("serkan", cave);
  expect(loadCheckpoint("serkan").storyDone).toEqual([false, true, false]);
});

it.each([
  { level: 6, score: 17, next: "Mercan Geçidi", source: "seviye" },
  { level: 6, score: 17, next: "Mercan Geçidi", source: "puan" },
  { level: 9, score: 27, next: "Sazlık Deltası", source: "seviye" },
  { level: 9, score: 27, next: "Sazlık Deltası", source: "puan" },
  { level: 12, score: 37, next: "Ateş Böceği Korusu", source: "seviye" },
  { level: 12, score: 37, next: "Ateş Böceği Korusu", source: "puan" },
  { level: 15, score: 47, next: "Gelgit İskelesi", source: "seviye" },
  { level: 15, score: 47, next: "Gelgit İskelesi", source: "puan" },
  { level: 18, score: 57, next: "Uçurtma Çayırı", source: "seviye" },
  { level: 18, score: 57, next: "Uçurtma Çayırı", source: "puan" },
  { level: 21, score: 67, next: "Yosun Koyu", source: "seviye" },
  { level: 21, score: 67, next: "Yosun Koyu", source: "puan" },
  { level: 24, score: 77, next: "İmbat İstasyonu", source: "seviye" },
  { level: 24, score: 77, next: "İmbat İstasyonu", source: "puan" },
])("$level adalık eski finali $source ile tanır ve yalnız o oyuncuyu yeni sefere taşır", ({ level, score, next, source }) => {
  const key = skyCheckpointKey("serkan");
  const reset = { stage: 0, collected: [false, false, false], built: 0, island: 0, storyDone: [], ...(level >= 9 && { islandCount: level }) };
  writeJSON(key, reset);
  if (source === "seviye") {
    writeJSON(progressKey("serkan"), { v: 1, activities: { "gok-adalari": { bestLevel: level } } });
  } else {
    writeJSON("dogukan-scores-serkan", { "gok-adalari": score });
  }
  expect(loadCheckpoint("serkan").stage.name).toBe(next);
  expect(loadCheckpoint("dogukan").stageIndex).toBe(0);
  writeJSON(key, { ...reset, collected: [false, true, false] });
  expect(loadCheckpoint("serkan")).toMatchObject({ stageIndex: 0, inventory: 1 });
  saveCheckpoint("serkan", createWorld());
  expect(loadCheckpoint("serkan").stageIndex).toBe(0);
});

it("aynı yöne bakan durakların sırasını ve yalnız geçerli durağın tekrar sayısını yükler", () => {
  const world = createWorld(9, 2);
  world.storyDone[0] = true;
  world.routeCount = 1;
  saveCheckpoint("dogukan", world);
  expect(loadCheckpoint("dogukan")).toMatchObject({ stageIndex: 9, lives: 2, storyDone: [true, false, false], routeCount: 1 });
  expect(loadCheckpoint("serkan")).toMatchObject({ stageIndex: 0, routeCount: 0 });
  world.routeCount = 2;
  saveCheckpoint("dogukan", world);
  expect(loadCheckpoint("dogukan")).toMatchObject({ storyDone: [true, false, false], routeCount: 0 });
  world.storyDone = [false, false, true];
  world.routeCount = 1;
  saveCheckpoint("dogukan", world);
  expect(loadCheckpoint("dogukan")).toMatchObject({ storyDone: [false, false, false], routeCount: 0 });
});

it("dört hareketli son halkada iki basıştan sonra kaydı açınca Hilal vuruşu tarif eder", () => {
  const world = createWorld(14, 2);
  world.storyDone = [true, true, true, false];
  world.routeCount = 2;
  saveCheckpoint("dogukan", world);
  const restored = loadCheckpoint("dogukan");
  expect(restored).toMatchObject({ storyDone: world.storyDone, stageIndex: 14, routeCount: 2, lives: 2 });
  expect(friendDialogue(restored.stage.story!, 3, restored.routeCount)).toMatchObject({ goal: "Şimdi vur" });
});

it("dört hareketli geri oku ve son çandaki beşinci hareketi kayıttan doğru tarif eder", () => {
  const world = createWorld(17, 2);
  world.storyDone = [true, true, false, false];
  world.routeCount = 2;
  saveCheckpoint("dogukan", world);
  const cliff = loadCheckpoint("dogukan");
  expect(friendDialogue(cliff.stage.story!, 2, cliff.routeCount)).toMatchObject({
    goal: "Şimdi vur", hint: expect.stringContaining("geri okta kalan hareketleri yap. Vur, bas."),
  });
  world.storyDone[2] = true;
  world.routeCount = 4;
  saveCheckpoint("dogukan", world);
  const lastBell = loadCheckpoint("dogukan");
  expect(lastBell).toMatchObject({ stageIndex: 17, storyDone: world.storyDone, routeCount: 4, lives: 2 });
  expect(friendDialogue(lastBell.stage.story!, 3, lastBell.routeCount)).toMatchObject({
    goal: "Şimdi bas", hint: expect.stringContaining("beş noktalı sol okta"),
  });
  expect(loadCheckpoint("serkan").stageIndex).toBe(0);
});

it("son mandalda beş hareket tamamlanmışsa kalan tek yumruğu hatırlar", () => {
  const world = createWorld(20, 2);
  world.storyDone = [true, true, true, false];
  world.routeCount = 5;
  saveCheckpoint("dogukan", world);
  const restored = loadCheckpoint("dogukan");
  expect(restored).toMatchObject({ stageIndex: 20, storyDone: world.storyDone, routeCount: 5, lives: 2 });
  expect(friendDialogue(restored.stage.story!, 3, restored.routeCount).goal).toBe("Şimdi vur");
});

it.each([6, 7, 8])("yeni adada %i için görev sırası ve canlar kayıttan sürer", index => {
  const world = createWorld(index, 2);
  world.storyDone = [true, true, false];
  world.health = 1;
  saveCheckpoint("dogukan", world);
  expect(loadCheckpoint("dogukan")).toMatchObject({ stageIndex: index, storyDone: world.storyDone, health: 1, lives: 2 });
});

it.each([0, 1, 2])("%i adasında yedek kristal hem harcamadan önce hem köprü kurulduktan sonra korunur", index => {
  const world = createWorld(index);
  world.collected.fill(true);
  const cost = world.stage.bridge.length;
  for (const built of [0, 1, cost]) {
    world.built = built;
    saveCheckpoint("dogukan", world);
    expect(loadCheckpoint("dogukan")).toMatchObject({
      stageIndex: index, built, inventory: cost + 1 - built, collected: world.collected,
    });
  }
  // Owning a spare crystal does not make an oversized bridge valid.
  writeJSON(skyCheckpointKey("dogukan"), { stage: index, collected: world.collected, built: cost + 1, island: -1 });
  expect(loadCheckpoint("dogukan").built).toBe(0);
});
