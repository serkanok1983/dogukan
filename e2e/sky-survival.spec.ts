import { expect, test, type CDPSession, type Locator, type Page } from "@playwright/test";
import { STAGES, type Stage } from "../src/activities/games/sky/world";
import { KEYS, skyCheckpointKey } from "../src/lib/storage";

test.use({ reducedMotion: "reduce" });

const morning = new Date("2026-11-02T10:00:00+03:00");
const slot = skyCheckpointKey("serkan");
type Save = { stage: number; island: number; built: number; collected: boolean[]; health: number; lives: number };
type Position = { x: number; z: number };

async function startAdventure(page: Page, save?: Save, legacyScore?: number) {
  await page.clock.install({ time: morning });
  await page.goto("./");
  await page.evaluate(({ keys, slot, save, legacyScore }) => {
    sessionStorage.setItem(keys.loggedIn, "true");
    sessionStorage.setItem(keys.player, "serkan");
    if (save) localStorage.setItem(slot, JSON.stringify(save));
    if (legacyScore !== undefined) localStorage.setItem("dogukan-scores-serkan", JSON.stringify({ "gok-adalari": legacyScore }));
  }, { keys: KEYS, slot, save, legacyScore });
  await page.goto("aktivite/gok-adalari/");
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  await page.clock.pauseAt(new Date(morning.getTime() + 60_000));
}

function checkpoint(page: Page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? "null"), slot);
}

async function playUntil(page: Page, visible: Locator, simulationMs: number) {
  for (let time = 0; time < simulationMs && !await visible.isVisible(); time += 120) {
    await page.clock.runFor(120);
  }
  await expect(visible).toBeVisible();
}

function health(page: Page, amount: number) {
  return page.getByRole("img", { name: `Sağlık: ${amount}/3 kalp`, exact: true });
}

function lives(page: Page, amount: number) {
  return page.getByRole("img", { name: `Kalan can: ${amount}`, exact: true });
}

async function walk(page: Page, touch: CDPSession, from: Position, to: Position, icy = false, jumpAtZ?: number) {
  const stick = await page.getByRole("group", { name: "Yürü" }).boundingBox();
  if (!stick) throw new Error("Yürüme çubuğu görünmüyor.");
  const center = { x: stick.x + stick.width / 2, y: stick.y + stick.height / 2, id: 1 };
  const dx = to.x - from.x, dz = to.z - from.z;
  const distance = Math.hypot(dx, dz);
  const thumb = {
    ...center, x: center.x + stick.width * 0.43 * dx / distance, y: center.y - stick.width * 0.43 * dz / distance,
  };
  await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [center] });
  await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [thumb] });
  // A full stick walks 6.5 units per second. Release slightly earlier on ice to allow for the slide.
  let duration = Math.round(distance * 1000 / 6.5) - (icy ? 90 : 0);
  if (jumpAtZ !== undefined) {
    const runUp = Math.round((jumpAtZ - from.z) / (dz / distance) * 1000 / 6.5) + 45;
    await page.clock.runFor(runUp);
    const jump = await page.getByRole("button", { name: "Zıpla", exact: true }).boundingBox();
    if (!jump) throw new Error("Zıplama düğmesi görünmüyor.");
    const secondThumb = { x: jump.x + jump.width / 2, y: jump.y + jump.height / 2, id: 2 };
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [thumb, secondThumb] });
    await page.clock.runFor(32);
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [secondThumb] });
    duration -= runUp + 32;
  }
  await page.clock.runFor(duration);
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.clock.runFor(400);
}

function questProgress(page: Page, count: number, total: number) {
  return page.getByRole("group", { name: "Arkadaş görevi" })
    .getByRole("img", { name: `Görev ilerlemesi: ${count}/${total}`, exact: true });
}

async function helpFriendOnBank(page: Page, touch: CDPSession, stage: Stage, bank: number) {
  const story = stage.story;
  if (!story) return;
  const bells = story.friend === "tikir";
  const harbor = story.friend === "kopuk";
  // Tıkır's third bell stands across the first gap. The wind wheels and harbor seals share one deck.
  if (bank > (bells ? 1 : 0)) return;
  let marks = story.marks;
  if (bells) marks = bank === 0 ? marks.slice(0, 2) : marks.slice(2);
  const landing = stage.crystals[bank];
  let from: Position = landing;
  let count = bank === 0 ? 0 : 2;
  await expect(questProgress(page, count, story.marks.length)).toBeVisible();
  if (story.friend === "pera") {
    await walk(page, touch, from, story.marks[1]);
    await expect(questProgress(page, 0, 2)).toBeVisible();
    from = story.marks[1];
  }
  if (harbor) {
    // Clear the spring beside the sun. Its immediate attack warning takes priority over the seal hint.
    await page.getByRole("button", { name: "Zıpla", exact: true }).tap();
    await page.clock.runFor(120);
    await page.getByRole("button", { name: "Dal", exact: true }).tap();
    await page.clock.runFor(450);
    await expect(page.locator(".gf-sky-feedback")).toHaveText("Yaratığı yendin!");
    const sun = story.marks[1];
    await walk(page, touch, from, sun);
    await expect(page.locator(".gf-sky-feedback")).toHaveText("Önce aya bas");
    await expect(questProgress(page, 0, 3)).toBeVisible();
    from = sun;
    // Start with the other moon, then revisit the same sun that was too early.
    marks = [story.marks[2], sun, story.marks[0]];
  }
  for (const mark of marks) {
    await walk(page, touch, from, mark);
    if (bells) {
      // Walking up to the bell does not ring it; each bell needs its own B press.
      await expect(questProgress(page, count, 3)).toBeVisible();
      await page.getByRole("button", { name: "Vur", exact: true }).tap();
      await page.clock.runFor(80);
    }
    count++;
    await expect(questProgress(page, count, story.marks.length)).toBeVisible();
    from = mark;
    if (bells && count === 1) {
      const partial = { stage: 4, island: 0, storyDone: [true, false, false] };
      await expect.poll(() => checkpoint(page)).toMatchObject(partial);
      await page.clock.resume();
      await page.reload();
      await page.getByRole("button", { name: "Başla", exact: true }).tap();
      await page.clock.pauseAt(new Date(morning.getTime() + 180_000));
      await expect(page.locator(".gf-sky-mission")).toContainText("Yankı Mağarası");
      await expect(questProgress(page, 1, 3)).toBeVisible();
      await expect.poll(() => checkpoint(page)).toMatchObject(partial);
      from = stage.platforms[0];
    }
  }
  // Rejoin the crystal route before the next jump or bridge.
  await walk(page, touch, from, landing);
}

async function buildBridgeAndLightBeacon(page: Page, touch: CDPSession, stage: Stage) {
  let from: Position = stage.spawn;
  const icy = stage.biome === "frost";
  for (let i = 0; i < stage.bridge.length; i++) {
    const landing = stage.crystals[i];
    const launch = stage.platforms[i - 1];
    await walk(page, touch, from, landing, icy, launch ? launch.z + launch.d / 2 - 0.85 : undefined);
    await expect(page.locator(".gf-sky-inventory")).toHaveText(String(i + 1));
    await helpFriendOnBank(page, touch, stage, i);
    from = landing;
  }
  await walk(page, touch, from, stage.station, icy);
  for (let i = 0; i < stage.bridge.length; i++) {
    await page.getByRole("button", { name: "Kur", exact: true }).tap();
    await page.clock.runFor(32);
  }
  await expect(page.locator(".gf-sky-planks .gf-sky-filled")).toHaveCount(stage.bridge.length);
  await walk(page, touch, stage.station, stage.beacon, icy);
}

test("altı adalık seferde parkur, arkadaşların görevleri ve son fener dokunmatik kumandayla tamamlanır", async ({ page, context }) => {
  test.slow();
  await startAdventure(page);
  const touch = await context.newCDPSession(page);
  expect(STAGES.map(stage => stage.name)).toEqual([
    "Çam Koyu", "Bakır Kanyon", "Buz Sırtı", "Yel Değirmenleri", "Yankı Mağarası", "Yıldız Limanı",
  ]);
  for (const [index, stage] of STAGES.entries()) {
    await test.step(stage.name, async () => {
      await expect(page.locator(".gf-sky-mission")).toContainText(stage.name);
      if (stage.story) await page.getByRole("button", { name: "Arkadaşını dinle" }).tap();
      await buildBridgeAndLightBeacon(page, touch, stage);
      const last = index === STAGES.length - 1;
      if (last) {
        const finish = page.getByRole("dialog", { name: "Oyun bitti" });
        await expect(finish.getByText("Yıldız vapuru eve döndü!", { exact: true })).toBeVisible();
        await expect(finish.getByRole("img", { name: "3 yıldız" })).toBeVisible();
      } else {
        const next = page.getByRole("button", { name: index === 2 ? "Pera ile uç" : "Sıradaki adaya uç" });
        const finish = page.getByRole("dialog").filter({ has: next });
        await expect(finish).toBeVisible();
        if (index < 3) await expect(finish).toHaveAccessibleName(stage.name + " feneri yanıyor!");
        if (index < 2) await expect(finish).toContainText("Fener elmasını aldın!");
        await expect.poll(() => checkpoint(page)).toMatchObject({ stage: index + 1 });
        await next.tap();
        await page.clock.runFor(80);
      }
      await expect.poll(() => checkpoint(page)).toMatchObject({ stage: last ? 0 : index + 1 });
    });
  }
  await touch.detach();
});

test("yaylıdan kaçılır, alınan darbe duraklamada tekrarlanmaz ve B ile yenilen yaratık kaydedilir", async ({ page, context }) => {
  test.slow();
  await startAdventure(page);
  const touch = await context.newCDPSession(page);
  const grove = STAGES[0], first = grove.crystals[0];
  await expect(health(page, 3)).toBeVisible();
  await walk(page, touch, grove.spawn, first);
  await playUntil(page, page.getByText("Yana kaç!", { exact: true }), 3200);

  // The spring commits to its attack direction. Leave its path while the warning is visible.
  const refuge = { x: 0, z: 6.7 };
  await walk(page, touch, first, refuge);
  await page.clock.runFor(350);
  await expect(health(page, 3)).toBeVisible();

  await walk(page, touch, refuge, first);
  await playUntil(page, health(page, 2), 5400);
  await expect(lives(page, 3)).toBeVisible();
  await expect(page.getByText("Bir kalp eksildi", { exact: true })).toBeVisible();
  await page.clock.runFor(550);
  await expect(health(page, 2)).toBeVisible();
  await page.getByRole("button", { name: "Durdur" }).tap();
  const paused = page.getByRole("dialog", { name: "Oyun durdu" });
  await expect(paused).toBeVisible();
  await page.clock.runFor(5500);
  await expect.poll(() => checkpoint(page)).toMatchObject({ health: 2, lives: 3 });
  await paused.getByRole("button", { name: "Devam" }).tap();
  await page.clock.runFor(3100);
  await expect(health(page, 2)).toBeVisible();

  const spring = { x: 1.6, z: 3.5 };
  await walk(page, touch, first, spring);
  const defeated = page.getByText("Yaratığı yendin!", { exact: true });
  for (let hit = 0; hit < 6 && !await defeated.isVisible(); hit++) {
    await page.getByRole("button", { name: "Vur", exact: true }).tap();
    await page.clock.runFor(145);
  }
  await expect(defeated).toBeVisible();
  await walk(page, touch, spring, grove.heart);
  await expect(page.getByText("Bir kalp doldu!", { exact: true })).toBeVisible();
  await expect(health(page, 3)).toBeVisible();

  await touch.detach();
  await page.clock.resume();
  await page.reload();
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  await expect(health(page, 3)).toBeVisible();
  await expect.poll(() => checkpoint(page)).toMatchObject({ health: 3, lives: 3, heartTaken: true });
  expect((await checkpoint(page)).cleared[0]).toBe(true);
  await expect(page.locator(".gf-sky-inventory")).toHaveText("1");
});

test("Bakır Kanyon'da can kaybı, son saldırı ve aynı adayı yeniden oynama", async ({ page, context }) => {
  test.slow();
  await startAdventure(page, { stage: 1, island: 0, built: 0, collected: [false, false, false, false], health: 1, lives: 2 });
  const touch = await context.newCDPSession(page);
  const canyon = STAGES[1];
  await expect(health(page, 1)).toBeVisible();
  await expect(lives(page, 2)).toBeVisible();
  await walk(page, touch, canyon.platforms[0], canyon.crystals[0]);
  await playUntil(page, lives(page, 1), 5200);
  await expect(health(page, 3)).toBeVisible();
  await expect(page.locator(".gf-sky-inventory")).toHaveText("1");
  await expect.poll(() => checkpoint(page)).toMatchObject({ stage: 1, island: 0, health: 3, lives: 1 });

  await walk(page, touch, canyon.platforms[0], canyon.crystals[0]);
  await playUntil(page, health(page, 2), 6400);
  await playUntil(page, health(page, 1), 5400);
  const end = page.getByRole("dialog", { name: "Canların bitti" });
  await playUntil(page, end, 5400);
  await expect(page.getByRole("button", { name: "Vur" })).toBeHidden();
  await expect.poll(() => checkpoint(page)).toMatchObject({ stage: 1, health: 0, lives: 0 });

  await touch.detach();
  await page.clock.resume();
  await page.reload();
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  await end.getByRole("button", { name: "Adayı tekrar dene" }).tap();
  await expect(end).toBeHidden();
  await expect(page.getByText("Bakır Kanyon", { exact: true })).toBeVisible();
  await expect(health(page, 3)).toBeVisible();
  await expect(lives(page, 3)).toBeVisible();
  await expect(page.locator(".gf-sky-inventory")).toHaveText("0");
  await expect.poll(() => checkpoint(page)).toMatchObject({ stage: 1, health: 3, lives: 3 });
});

test("muhafızın Zıpla uyarısında A'ya hemen dokunmak dalgayı atlatır, hareketsiz kalmak kalp götürür", async ({ page }) => {
  await startAdventure(page, { stage: 1, island: 2, built: 0, collected: [true, true, true, false], health: 3, lives: 3 });
  const cue = page.getByText("Zıpla!", { exact: true });
  await playUntil(page, cue, 3600);
  await page.getByRole("button", { name: "Zıpla", exact: true }).tap();
  await page.clock.runFor(1350);
  await expect(health(page, 3)).toBeVisible();

  // The next wave reaches the same spot. Stay on the ground this time.
  await playUntil(page, cue, 5600);
  await playUntil(page, health(page, 2), 1400);
  await expect(lives(page, 3)).toBeVisible();
});

test("eski üç fenerin dokuz puanlık bitiş kaydı Pera'nın adasında devam eder", async ({ page }) => {
  // The previous ending wrote a fresh starting slot and kept the nine-point finish in the scoreboard.
  await startAdventure(page, { stage: 0, island: -1, collected: [false, false, false], built: 0, health: 3, lives: 3 }, 9);
  await expect(page.locator(".gf-sky-mission")).toContainText("Yel Değirmenleri");
  await expect(questProgress(page, 0, 2)).toBeVisible();
  await page.getByRole("button", { name: "Arkadaşını dinle" }).tap();
});

test("mağara fenerini çanlardan önce almak görev tamamlanana kadar adayı açık tutar", async ({ page }) => {
  const stage = STAGES[4];
  const farBank = stage.platforms.findIndex(p => p.kind === "island" && p.z > stage.station.z);
  await startAdventure(page, { stage: 4, island: farBank, collected: [true, true, true, false], built: 3, health: 3, lives: 3 });
  await page.clock.runFor(150);
  await expect.poll(() => checkpoint(page)).toMatchObject({ stage: 4, beaconCollected: true, storyDone: [false, false, false] });
  await expect(questProgress(page, 0, 3)).toBeVisible();
  await expect(page.locator(".gf-sky-mission")).toContainText("Bir çana vur");
  await expect(page.getByRole("button", { name: "Sıradaki adaya uç" })).toBeHidden();
});

const spokenMissions = [
  { index: 3, name: "Pera", hint: "Önce soldaki çarka dokun.", result: "Sol çark dönüyor!", next: "Şimdi sağdaki çarka dokun." },
  { index: 4, name: "Tıkır", hint: "Turkuaz yumruk düğmesiyle vur.", result: "Bir çan çaldı!", next: "Sesi çıkmayan iki çan kaldı." },
  { index: 5, name: "Köpük", hint: "Yerdeki iki aydan birine bas.", result: "Ay yandı!", next: "Şimdi güneşin üstüne bas." },
];

for (const mission of spokenMissions) {
  test(`${mission.name} dinleme düğmesinde ve görev adımında Türkçe konuşur`, async ({ page, context }) => {
    const stage = STAGES[mission.index], story = stage.story!;
    await startAdventure(page, {
      stage: mission.index, island: -1, collected: stage.crystals.map(() => false), built: 0, health: 3, lives: 3,
    });
    // Observe the browser APIs after starting. Preserve native synthesis and playback.
    const output = await page.evaluateHandle(() => {
      const lines: string[] = [], notes: number[] = [];
      const say = speechSynthesis.speak.bind(speechSynthesis);
      speechSynthesis.speak = utterance => {
        if (utterance.lang === "tr-TR") lines.push(utterance.text);
        say(utterance);
      };
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (when) {
        if (this.type === "sine") notes.push(Math.round(this.frequency.value));
        start.call(this, when);
      };
      return { lines, notes };
    });
    const heard = () => output.evaluate(o => o.lines.join(" "));
    await page.getByRole("button", { name: "Arkadaşını dinle" }).tap();
    await expect.poll(heard).toContain(`Ben ${mission.name}.`);
    await expect.poll(heard).toContain(mission.hint);
    await output.evaluate(o => { o.lines.length = 0; });

    const touch = await context.newCDPSession(page);
    await walk(page, touch, stage.spawn, story.marks[0]);
    if (story.friend === "tikir") {
      await page.getByRole("button", { name: "Vur", exact: true }).tap();
      await page.clock.runFor(80);
    }
    await expect.poll(heard).toContain(mission.result);
    await expect.poll(heard).toContain(mission.next);

    if (story.friend === "tikir") {
      const hearBell = async (frequency: number) => {
        await expect.poll(() => output.evaluate(o => o.notes)).toContain(frequency);
        await output.evaluate(o => { o.notes.length = 0; });
      };
      await hearBell(392);
      await walk(page, touch, story.marks[0], story.marks[1]);
      await page.getByRole("button", { name: "Vur", exact: true }).tap();
      await page.clock.runFor(80);
      await hearBell(494);
      await walk(page, touch, story.marks[1], stage.crystals[0]);
      const launch = stage.platforms[0];
      await walk(page, touch, stage.crystals[0], stage.crystals[1], false, launch.z + launch.d / 2 - 0.85);
      await walk(page, touch, stage.crystals[1], story.marks[2]);
      await page.getByRole("button", { name: "Vur", exact: true }).tap();
      await page.clock.runFor(80);
      await hearBell(587);
      await expect.poll(heard).toContain("Üç çan çaldı!");
    }
    await touch.detach();
    await output.dispose();
  });
}
