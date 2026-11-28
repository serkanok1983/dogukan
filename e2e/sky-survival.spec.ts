import { expect, test, type CDPSession, type Locator, type Page } from "@playwright/test";
import { routeActionAt, type StoryRoute } from "../src/activities/games/sky/story";
import { STAGES, type Stage } from "../src/activities/games/sky/world";
import { KEYS, progressKey, skyCheckpointKey } from "../src/lib/storage";

test.use({ reducedMotion: "reduce" });

const morning = new Date("2026-11-02T10:00:00+03:00");
const slot = skyCheckpointKey("serkan");
const childSlot = skyCheckpointKey("dogukan");
type Save = { stage: number; island: number; built: number; collected: boolean[]; health: number; lives: number; storyDone?: boolean[]; islandCount?: number };
type Position = { x: number; z: number };
type LegacyResult = { score?: number; level?: number };

async function openAdventure(page: Page, save?: Save, legacy?: LegacyResult) {
  await page.clock.install({ time: morning });
  await page.goto("./");
  await page.evaluate(({ keys, slot, save, legacy, progress }) => {
    sessionStorage.setItem(keys.loggedIn, "true");
    sessionStorage.setItem(keys.player, "serkan");
    if (save) localStorage.setItem(slot, JSON.stringify(save));
    if (legacy?.score !== undefined) localStorage.setItem("dogukan-scores-serkan", JSON.stringify({ "gok-adalari": legacy.score }));
    if (legacy?.level !== undefined) {
      localStorage.setItem(progress, JSON.stringify({ v: 1, activities: { "gok-adalari": { bestLevel: legacy.level } } }));
    }
  }, { keys: KEYS, slot, save, legacy, progress: progressKey("serkan") });
  await page.goto("aktivite/gok-adalari/");
}

async function startAdventure(page: Page, save?: Save, legacy?: LegacyResult) {
  await openAdventure(page, save, legacy);
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  await page.clock.pauseAt(new Date(morning.getTime() + 60_000));
}

async function inspectFriendCard(page: Page, ...details: string[]) {
  await page.getByRole("button", { name: "Arkadaşının görev kartını aç" }).tap();
  const card = page.getByRole("dialog", { name: "Görev haritası" });
  await expect(card.getByRole("img", { name: "Beyaz nokta ayının yerini, altın halka hedefi gösterir" })).toBeVisible();
  for (const detail of details) await expect(card).toContainText(detail);
  await card.getByRole("button", { name: "Oyuna dön" }).tap();
  await expect(card).toBeHidden();
}

function checkpoint(page: Page, key = slot) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? "null"), key);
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
    .getByRole("img", { name: new RegExp(`^Görev ilerlemesi: ${count}/${total}(?:\\.|$)`) });
}

function routeProgress(page: Page, complete: number, count: number, target: number, total = 3) {
  return page.getByRole("img", { name: `Görev ilerlemesi: ${complete}/${total}. Bu işarette ${count}/${target} hareket`, exact: true });
}

async function punch(page: Page) {
  await page.getByRole("button", { name: "Vur", exact: true }).tap();
  await page.clock.runFor(80);
}

async function jumpInPlace(page: Page) {
  await page.getByRole("button", { name: "Zıpla", exact: true }).tap();
  await page.clock.runFor(900);
}

async function centerOnCompass(page: Page, touch: CDPSession) {
  const compass = page.locator(".gf-sky-compass");
  const bearing = () => compass.evaluate(el => Number.parseFloat(el.style.transform.slice("rotate(".length)));
  let angle = await bearing();
  for (let i = 0; i < 7; i++) {
    await walk(page, touch, { x: 0, z: 0 }, { x: Math.sin(angle) * 0.65, z: Math.cos(angle) * 0.65 });
    const next = await bearing();
    if (Math.cos(next - angle) < 0) return;
    angle = next;
  }
  throw new Error("Pusulanın gösterdiği kıyı merkezine ulaşılamadı.");
}

function touchSequence(route: StoryRoute) {
  const printed = route.pattern ?? Array.from({ length: route.count }, () => route.action);
  return route.readFrom === "end" ? [...printed].reverse() : printed;
}

async function playRouteMark(page: Page, index: number, route: StoryRoute, total: number, start?: number, end: number = route.count) {
  const beats = touchSequence(route);
  // The walk onto the mark already contributed an opening footstep.
  for (let count = start ?? (beats[0] === "step" ? 1 : 0); count < end; count++) {
    await expect(routeProgress(page, index, count, beats.length, total)).toBeVisible();
    if (beats[count] === "step") {
      // Let the previous punch end so the next A is a jump, outside the uppercut combo.
      if (beats[count - 1] === "punch") await page.clock.runFor(400);
      await jumpInPlace(page);
    } else {
      await punch(page);
    }
  }
}

async function helpFriendOnBank(page: Page, touch: CDPSession, stage: Stage, bank: number) {
  const story = stage.story;
  if (!story) return;
  const floor = stage.platforms[bank];
  let marks = story.marks.filter(mark => mark.y === floor.y &&
    Math.abs(mark.x - floor.x) <= floor.w / 2 && Math.abs(mark.z - floor.z) <= floor.d / 2);
  if (!marks.length) return;
  const landing = stage.crystals[bank];
  let from: Position = landing;
  const backtrack = ["inci", "seksek", "cise"].includes(story.friend);
  // On these routes the third mark is back on the first shore. İnci alone ends on the middle shore.
  if (backtrack && bank === 0) marks = [story.marks[0]];
  if (backtrack && bank === 1) marks = story.marks.slice(1, story.friend === "inci" ? 4 : 3);
  let count = story.marks.indexOf(marks[0]);
  await expect(questProgress(page, count, story.marks.length)).toBeVisible();
  if (bank === 0 && ["pera", "lila", "gumbur", "kivil", "kiskac", "puskul", "ipek"].includes(story.friend)) {
    // Kıvıl's two left arrows and Kıskaç's two forward arrows have different dot counts.
    await walk(page, touch, from, story.marks[1]);
    if (story.friend === "gumbur") await punch(page);
    await expect(questProgress(page, 0, story.marks.length)).toBeVisible();
    if (story.friend === "kivil" || story.friend === "kiskac") await expect(routeProgress(page, 0, 0, 2)).toBeVisible();
    if (story.friend === "puskul" || story.friend === "ipek") {
      await punch(page);
      await expect(routeProgress(page, 0, 0, 3)).toBeVisible();
    }
    from = story.marks[1];
  }
  if (bank === 0 && backtrack) {
    await walk(page, touch, from, story.marks[2]);
    await expect(routeProgress(page, 0, 0, story.marks[0].route!.count, 4)).toBeVisible();
    from = story.marks[2];
  }
  if (story.friend === "kopuk") {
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
    if (backtrack && count === 2) {
      const shore = { x: 0, z: 6 };
      await walk(page, touch, from, landing);
      await walk(page, touch, landing, shore, false, 10);
      from = shore;
    }
    await walk(page, touch, from, mark);
    if (mark.route) {
      await playRouteMark(page, count, mark.route, story.marks.length);
    } else if (story.friend === "tikir" || story.friend === "gumbur" || (story.friend === "poyraz" && count === 2)) {
      // Contact alone cannot ring a bell, beat a drum or strike the polar star gong.
      await expect(questProgress(page, count, story.marks.length)).toBeVisible();
      await punch(page);
    }
    count++;
    await expect(questProgress(page, count, story.marks.length)).toBeVisible();
    from = mark;
    if (backtrack && count === 3) {
      await walk(page, touch, from, stage.crystals[0]);
      await walk(page, touch, stage.crystals[0], landing, false, 7.1);
      // After crossing twice, follow the on-screen compass to this bank's center before aiming for İnci's last mirror.
      if (story.friend === "inci") await centerOnCompass(page, touch);
      from = landing;
    }
    if (story.friend === "tikir" && count === 1) {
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
  if (from !== landing) await walk(page, touch, from, landing);
}

async function buildBridgeAndLightBeacon(page: Page, touch: CDPSession, stage: Stage, firstBank = 0) {
  let from: Position = firstBank === 0 ? stage.spawn : stage.crystals[firstBank - 1];
  const icy = stage.biome === "frost";
  for (let i = firstBank; i < stage.bridge.length; i++) {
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

test("Yakamoz'u bitiren oyuncu Pupa ile rüzgâr sancağını dokunarak kaldırır", async ({page, context, baseURL}) => {
  test.setTimeout(85_000);
  const origin = new URL(baseURL!).origin;
  await context.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await context.routeWebSocket("**/*", socket => new URL(socket.url()).host === new URL(origin).host ? socket.connectToServer() : socket.close());
  await startAdventure(page, {stage:0, island:0, built:0, collected:[false,false,false], storyDone:[], health:3, lives:3, islandCount:24}, {level:24});
  const stage = STAGES[24];
  await expect(page.locator(".gf-sky-mission")).toContainText(stage.name);
  await inspectFriendCard(page,"Pupa");
  const touch=await context.newCDPSession(page);
  await buildBridgeAndLightBeacon(page,touch,stage);
  const end = page.getByRole("dialog",{name:"Oyun bitti"});
  await expect(end.getByText("Fırtına sancağı yükseldi!",{exact:true})).toBeVisible();
  await expect(end.locator(".pr-score")).toContainText("80");
  await touch.detach();
});

test("yirmi beş adalık seferde parkurlar ve arkadaşların görevleri dokunmatik kumandayla tamamlanıp üç mektup teslim edilir", async ({ page, context }) => {
  test.setTimeout(360_000);
  await startAdventure(page);
  const touch = await context.newCDPSession(page);
  expect(STAGES.map(stage => stage.name)).toEqual([
    "Çam Koyu", "Bakır Kanyon", "Buz Sırtı", "Yel Değirmenleri", "Yankı Mağarası", "Yıldız Limanı",
    "Mercan Geçidi", "Davul Kayalıkları", "Kutup Feneri", "Sazlık Deltası", "Bulut Tersanesi", "Şafak Bahçesi",
    "Ateş Böceği Korusu", "Çiy Kemerleri", "Ay Gözlemevi",
    "Gelgit İskelesi", "Sedef Mağarası", "Çan Kayalığı",
    "Uçurtma Çayırı", "Rüzgâr Terasları", "Bulut Postanesi",
    "Yosun Koyu", "Kristal Çağlayan", "Yakamoz Kulesi", "İmbat İstasyonu",
  ]);
  expect(STAGES.slice(9, 12).map(stage => stage.story!.marks.map(mark => [mark.symbol, mark.route?.count, mark.route?.action]))).toEqual([
    [["left", 1, "punch"], ["right", 2, "punch"], ["left", 3, "punch"]],
    [["right", 2, "punch"], ["left", 1, "punch"], ["right", 3, "punch"]],
    [["left", 3, "step"], ["right", 1, "punch"], ["left", 2, "step"]],
  ]);
  expect(STAGES.slice(12, 21).map(stage => stage.story!.marks.map(mark => {
    const route = mark.route!;
    const actions = route.pattern ?? Array.from({ length: route.count }, () => route.action);
    return [mark.symbol, route.count, actions.join(" ")];
  }))).toEqual([
    [["left", 2, "punch punch"], ["left", 3, "step step step"], ["right", 2, "punch punch"]],
    [["right", 3, "punch punch punch"], ["left", 2, "step punch"], ["right", 4, "step step step step"]],
    [["left", 2, "punch step"], ["right", 3, "step punch step"], ["right", 2, "punch punch"], ["left", 4, "step step punch punch"]],
    [["forward", 2, "punch step"], ["forward", 3, "step punch step"], ["right", 3, "punch punch step"]],
    [["back", 3, "step punch step"], ["left", 4, "punch step step punch"], ["back", 4, "step step punch punch"], ["forward", 3, "punch step punch"]],
    [["right", 3, "step punch step"], ["forward", 4, "punch step punch step"], ["back", 4, "step punch punch step"], ["left", 5, "step punch step punch step"]],
    [["right", 3, "punch step punch"], ["right", 3, "step punch step"], ["forward", 4, "step step punch punch"]],
    [["back", 4, "step punch step step"], ["left", 5, "punch step punch punch step"], ["back", 4, "step step punch step"], ["forward", 4, "punch step punch step"]],
    [["forward", 3, "step step punch"], ["left", 4, "step punch punch step"], ["left", 4, "step punch step punch"], ["right", 6, "step punch punch step punch punch"]],
  ]);
  // For each sign check direction, printed order and the actual inputs from the star.
  expect(STAGES.slice(21).map(stage => stage.story!.marks.map(mark => {
    const route = mark.route!;
    const key = (action: string) => action === "step" ? "A" : "B";
    return [mark.symbol, route.readFrom, route.pattern!.map(key).join(""),
      Array.from({ length: route.count }, (_, beat) => key(routeActionAt(route, beat))).join("")];
  }))).toEqual([
    [["right", "start", "AAB", "AAB"], ["right", "end", "AAB", "BAA"], ["forward", "start", "ABBA", "ABBA"]],
    [["back", "end", "AABB", "BBAA"], ["left", "start", "BABAA", "BABAA"], ["back", "start", "AABB", "AABB"], ["forward", "end", "BABA", "ABAB"]],
    [["forward", "end", "BAA", "AAB"], ["left", "end", "AABAB", "BABAA"], ["left", "end", "AABBA", "ABBAA"], ["right", "end", "ABBABA", "ABABBA"]],
    [["right", "start", "ABB", "ABB"], ["forward", "end", "ABAB", "BABA"], ["forward", "start", "ABAB", "ABAB"], ["left", "end", "AABAB", "BABAA"]],
  ]);
  for (const [index, stage] of STAGES.entries()) {
    await test.step(stage.name, async () => {
      await expect(page.locator(".gf-sky-mission")).toContainText(stage.name);
      if (stage.story) await inspectFriendCard(page);
      await buildBridgeAndLightBeacon(page, touch, stage);
      const last = index === STAGES.length - 1;
      if (last) {
        const finish = page.getByRole("dialog", { name: "Oyun bitti" });
        await expect(finish.getByText("Fırtına sancağı yükseldi!", { exact: true })).toBeVisible();
        await expect(finish.getByRole("img", { name: "3 yıldız" })).toBeVisible();
        await expect(finish.locator(".pr-score")).toContainText("80");
      } else {
        const chapter = [
          { island: 2, next: "Pera ile uç", title: "Buz Sırtı feneri yanıyor!" },
          { island: 5, next: "Lila ile yola çık", title: "Yıldız vapuru eve döndü!" },
          { island: 8, next: "Mavi ile deltaya git", title: "Kutup Feneri yeniden yandı!" },
          { island: 11, next: "Kıvıl ile koruya git", title: "Şafak Bahçesi çiçek açtı!" },
          { island: 14, next: "Kıskaç ile iskeleye git", title: "Ay Atlası ışıldadı!" },
          { island: 17, next: "Püskül ile çayıra git", title: "Yavrular denize ulaştı!" },
          { island: 20, next: "İpek ile koya git", title: "Mektuplar havalandı!" },
          { island: 23, next: "Pupa ile istasyona git", title: "Üç mektup yerine ulaştı!" },
        ].find(chapter => chapter.island === index);
        const nextLabel = chapter?.next ?? "Sıradaki adaya uç";
        const next = page.getByRole("button", { name: nextLabel, exact: true });
        const finish = page.getByRole("dialog").filter({ has: next });
        await expect(finish).toBeVisible();
        if (index < 3) await expect(finish).toHaveAccessibleName(stage.name + " feneri yanıyor!");
        if (index < 2) await expect(finish).toContainText("Fener elmasını aldın!");
        if (chapter) {
          await expect(finish).toHaveAccessibleName(chapter.title);
          await expect(page.getByRole("dialog", { name: "Oyun bitti" })).toBeHidden();
        }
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
  await startAdventure(page, { stage: 0, island: -1, collected: [false, false, false], built: 0, health: 3, lives: 3 }, { score: 9 });
  await expect(page.locator(".gf-sky-mission")).toContainText("Yel Değirmenleri");
  await expect(questProgress(page, 0, 2)).toBeVisible();
  await inspectFriendCard(page, "Ben Pera.");
});

test("eski altı fenerin on yedi puanlık bitiş kaydı Lila ile devam eder", async ({ page }) => {
  // Finishing the six-island edition left an empty starting slot with the story array.
  await startAdventure(page, { stage: 0, island: -1, collected: [false, false, false], built: 0, health: 3, lives: 3, storyDone: [] }, { score: 17 });
  await expect(page.locator(".gf-sky-mission")).toContainText("Mercan Geçidi");
  await expect(questProgress(page, 0, 3)).toBeVisible();
});

for (const edition of [
  { islands: 9, score: 27, next: "Sazlık Deltası", count: 1 },
  { islands: 12, score: 37, next: "Ateş Böceği Korusu", count: 2 },
  { islands: 15, score: 47, next: "Gelgit İskelesi", count: 2 },
  { islands: 18, score: 57, next: "Uçurtma Çayırı", count: 3 },
  { islands: 21, score: 67, next: "Yosun Koyu", count: 3 },
]) {
  for (const result of [{ score: edition.score }, { level: edition.islands }]) {
    test(`eski ${edition.islands} adalık kayıtta ${result.score ? result.score + " puan" : result.level + ". bölüm"} ile ${edition.next} açılır`, async ({ page }) => {
      const oldFinish = {
        stage: 0, collected: [false, false, false], built: 0, beaconCollected: false, island: -1,
        cleared: [false, false, false], health: 3, lives: 3, heartTaken: false, storyDone: [], islandCount: edition.islands,
        ...(edition.islands >= 12 && { routeCount: 0 }),
      };
      await startAdventure(page, oldFinish, result);
      await expect(page.locator(".gf-sky-mission")).toContainText(edition.next);
      await expect(routeProgress(page, 0, 0, edition.count)).toBeVisible();
    });
  }
}

test("baba dar dikey ve yatay telefonda yirmi beşinci adayı seçip görevde ilerler, iki oyuncunun macerası korunur", async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const saved = { stage: 4, island: 0, collected: [true, false, false, false], built: 0, health: 2, lives: 2, storyDone: [true, false, false] };
  await openAdventure(page, saved);
  const childSaved = { stage: 10, island: 0, collected: [true, false, false, false, false], built: 0, health: 3, lives: 3,
    storyDone: [false, false, false], routeCount: 1, islandCount: 12 };
  await page.evaluate(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)), { key: childSlot, save: childSaved });
  const touch = await context.newCDPSession(page);
  const tower = STAGES[24];
  for (const orientation of ["dikey", "yatay"]) {
    if (orientation === "yatay") {
      await page.setViewportSize({ width: 568, height: 320 });
      await page.getByRole("button", { name: "Durdur" }).tap();
    }
    await page.getByRole("button", { name: "Bölüm seç", exact: true }).tap();
    const menu = page.getByRole("dialog", { name: "Bölüm seç", exact: true });
    for (const stage of STAGES) await expect(menu.getByRole("button", { name: stage.name, exact: true })).toHaveCount(1);
    const last = menu.getByRole("button", { name: "İmbat İstasyonu", exact: true });
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport();
    await last.tap();
    await expect(menu).toBeHidden();
    await expect(page.locator(".gf-sky-mission")).toContainText("İmbat İstasyonu");
    await expect(routeProgress(page, 0, 0, 3, 4)).toBeVisible();
    if (orientation === "dikey") await page.clock.pauseAt(new Date(morning.getTime() + 60_000));
    await walk(page, touch, tower.spawn, tower.story!.marks[0]);
    await expect(routeProgress(page, 0, 1, 3, 4)).toBeVisible();
    await expect.poll(() => checkpoint(page)).toEqual(saved);
    await expect.poll(() => checkpoint(page, childSlot)).toEqual(childSaved);
  }
  await touch.detach();
  await page.clock.resume();
  await page.reload();
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  await expect(page.locator(".gf-sky-mission")).toContainText("Yankı Mağarası");
  await expect(questProgress(page, 1, 3)).toBeVisible();
  await expect.poll(() => checkpoint(page, childSlot)).toEqual(childSaved);
});

test("Talaş yanlış perçinde yarım kalmış vuruşu saklar, yenileyince kalan tek vuruşla ilerler", async ({ page, context }) => {
  const yard = STAGES[10], [first, second] = yard.story!.marks;
  await startAdventure(page, { stage: 10, island: -1, collected: yard.crystals.map(() => false), built: 0, health: 3, lives: 3 });
  const touch = await context.newCDPSession(page);
  await walk(page, touch, yard.spawn, first);
  await punch(page);
  await expect(routeProgress(page, 0, 1, 2)).toBeVisible();
  await walk(page, touch, first, second);
  await punch(page);
  await expect(page.locator(".gf-sky-feedback")).toHaveText("Sağa bir kez daha vur");
  await expect(routeProgress(page, 0, 1, 2)).toBeVisible();
  const partial = { stage: 10, island: 0, storyDone: [false, false, false], routeCount: 1 };
  await expect.poll(() => checkpoint(page)).toMatchObject(partial);

  await page.clock.resume();
  await page.reload();
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  await page.clock.pauseAt(new Date(morning.getTime() + 180_000));
  await expect(routeProgress(page, 0, 1, 2)).toBeVisible();
  await walk(page, touch, yard.platforms[0], first);
  await punch(page);
  await expect(routeProgress(page, 1, 0, 1)).toBeVisible();
  await expect.poll(() => checkpoint(page)).toMatchObject({ stage: 10, storyDone: [true, false, false], routeCount: 0 });
  await touch.detach();
});

test("Ay Gözlemevi'nde ikinci yumruk basış yerine geçmez, yarım ayar yenileyince doğru hareketle tamamlanır", async ({ page, context }) => {
  const observatory = STAGES[14], first = observatory.story!.marks[0];
  await startAdventure(page, { stage: 14, island: -1, collected: observatory.crystals.map(() => false), built: 0, health: 3, lives: 3 });
  const touch = await context.newCDPSession(page);
  await walk(page, touch, observatory.spawn, first);
  await expect(routeProgress(page, 0, 0, 2, 4)).toBeVisible();
  await punch(page);
  await expect(routeProgress(page, 0, 1, 2, 4)).toBeVisible();
  // Stay on the mark and press B again. Neither a second fist nor stationary contact is a fresh step.
  await punch(page);
  await page.clock.runFor(700);
  await expect(routeProgress(page, 0, 1, 2, 4)).toBeVisible();
  const partial = { stage: 14, island: 0, storyDone: [false, false, false, false], routeCount: 1 };
  await expect.poll(() => checkpoint(page)).toMatchObject(partial);
  await page.clock.resume();
  await page.reload();
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  await page.clock.pauseAt(new Date(morning.getTime() + 180_000));
  await expect(routeProgress(page, 0, 1, 2, 4)).toBeVisible();
  await walk(page, touch, observatory.platforms[0], first);
  await expect(routeProgress(page, 1, 0, 3, 4)).toBeVisible();
  await expect.poll(() => checkpoint(page)).toMatchObject({ stage: 14, storyDone: [true, false, false, false], routeCount: 0 });
  await touch.detach();
});

for (const trial of [
  { index: 17, name: "Yel", icons: ["👣", "👊", "👣", "👊", "👣"] },
  { index: 20, name: "Zarf", icons: ["👣", "👊", "👊", "👣", "👊", "👊"] },
  { index: 23, name: "Çakıl", icons: ["👣", "👊", "👊", "👣", "👊", "👣"] },
]) {
  test(`${trial.name} son dizide yanlış basışı saymaz, yenilemeden sonra kalan iki hareketle bitirilir`, async ({ page, context }) => {
    const stage = STAGES[trial.index], bank = 2, mark = stage.story!.marks[3];
    const route = mark.route!, savedBeats = trial.icons.length - 2;
    const done = [true, true, true, false];
    await startAdventure(page, { stage: trial.index, island: bank, collected: stage.crystals.map((_, i) => i <= bank),
      built: 0, health: 3, lives: 3, storyDone: done, islandCount: 24 });
    const touch = await context.newCDPSession(page);
    await walk(page, touch, stage.platforms[bank], mark);
    await expect(routeProgress(page, 3, 1, route.count, 4)).toBeVisible();
    // Each final sequence needs a punch next. A second landing cannot advance it.
    await jumpInPlace(page);
    await expect(routeProgress(page, 3, 1, route.count, 4)).toBeVisible();
    await playRouteMark(page, 3, route, 4, 1, savedBeats);
    await expect(routeProgress(page, 3, savedBeats, route.count, 4)).toBeVisible();
    if (trial.name === "Çakıl") {
      await page.clock.runFor(400);
      await jumpInPlace(page);
      await expect(routeProgress(page, 3, 4, 6, 4)).toBeVisible();
    }
    await expect.poll(() => checkpoint(page)).toMatchObject({ stage: trial.index, island: bank, storyDone: done, routeCount: savedBeats });

    await page.clock.resume();
    await page.reload();
    await page.getByRole("button", { name: "Başla", exact: true }).tap();
    await page.clock.pauseAt(new Date(morning.getTime() + 180_000));
    await expect(routeProgress(page, 3, savedBeats, route.count, 4)).toBeVisible();
    const pattern = page.getByRole("button", { name: "Arkadaşının görev kartını aç" }).locator(".gf-sky-pattern");
    await expect(pattern.locator("i")).toHaveText(trial.icons);
    await expect(pattern.locator("[data-done=true]")).toHaveCount(savedBeats);
    await expect(pattern.locator("[data-next=true]")).toHaveText("👊");
    if (trial.name === "Çakıl") {
      await expect(pattern.locator("i").nth(1)).toHaveAttribute("data-next", "true");
      await expect(pattern.locator("i[data-done=true]")).toHaveText(trial.icons.slice(2));
    }
    await walk(page, touch, stage.platforms[bank], mark);
    await playRouteMark(page, 3, route, 4, savedBeats);
    await expect(questProgress(page, 4, 4)).toBeVisible();
    await walk(page, touch, mark, stage.crystals[bank]);
    await buildBridgeAndLightBeacon(page, touch, stage, bank + 1);
    if (trial.name === "Çakıl") {
      const chapter = page.getByRole("dialog", { name: "Üç mektup yerine ulaştı!" });
      await expect(chapter.getByRole("button", { name: "Pupa ile istasyona git" })).toBeVisible();
    } else if (trial.name === "Zarf") {
      const arrival = page.getByRole("dialog", { name: "Mektuplar havalandı!" });
      await expect(arrival.getByRole("button", { name: "İpek ile koya git" })).toBeVisible();
    } else {
      const arrival = page.getByRole("dialog", { name: "Yavrular denize ulaştı!" });
      await expect(arrival.getByRole("button", { name: "Püskül ile çayıra git" })).toBeVisible();
    }
    await touch.detach();
  });
}

for (const [width, height] of [[320, 568], [568, 320]]) {
  test(`son ödülün açılışında yıldız ve skor bildirimleri üç yıldızı ve teknelerin öyküsünü örtmez (${width}×${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const tower = STAGES[24];
    const farBank = tower.platforms.findIndex(p => p.kind === "island" && p.z > tower.station.z);
    await startAdventure(page, { stage: 24, island: farBank, collected: tower.crystals.map((_, i) => i < tower.bridge.length),
      built: tower.bridge.length, health: 3, lives: 3, storyDone: [true, true, true, true], islandCount: 25 });
    const end = page.getByRole("dialog", { name: "Oyun bitti" });
    await playUntil(page, end, 2400);
    const title = end.getByText("Fırtına sancağı yükseldi!", { exact: true });
    await expect(title).toBeInViewport({ ratio: 0.99 });
    await expect(end.getByRole("img", { name: "3 yıldız" })).toBeInViewport({ ratio: 0.99 });
    await expect(end.locator(".pr-score")).toContainText("80");
    // Check the first instant of the card, before either temporary notice can expire.
    await expect(page.locator(".gf-toast")).toBeHidden();
    await expect(page.locator(".pr-toast")).toBeHidden();
    const map = end.getByRole("button", { name: /Harita/ });
    await map.scrollIntoViewIfNeeded();
    await expect(map).toBeInViewport({ ratio: 0.99 });
    await map.tap();
    await expect(end).toBeHidden();
  });
}

test("mağara fenerini çanlardan önce almak görev tamamlanana kadar adayı açık tutar", async ({ page }) => {
  const stage = STAGES[4];
  const farBank = stage.platforms.findIndex(p => p.kind === "island" && p.z > stage.station.z);
  await startAdventure(page, { stage: 4, island: farBank, collected: [true, true, true, false], built: 3, health: 3, lives: 3 });
  await expect.poll(async () => {
    await page.clock.runFor(150);
    return checkpoint(page);
  }).toMatchObject({ stage: 4, beaconCollected: true, storyDone: [false, false, false] });
  await expect(questProgress(page, 0, 3)).toBeVisible();
  await expect(page.locator(".gf-sky-mission")).toContainText("Bir çana vur");
  await expect(page.getByRole("button", { name: "Sıradaki adaya uç" })).toBeHidden();
});

test("Kutup Feneri'nde ay ile güneş yanmadan yıldız gonguna vurmak sayılmaz", async ({ page, context }) => {
  const stage = STAGES[8];
  await startAdventure(page, {
    stage: 8, island: 2, collected: [true, true, true, false, false], built: 0, health: 3, lives: 3, storyDone: [false, false, false],
  });
  const touch = await context.newCDPSession(page);
  await walk(page, touch, stage.platforms[2], stage.story!.marks[2]);
  await punch(page);
  await expect(page.locator(".gf-sky-feedback")).toHaveText("Aya bas");
  await expect(questProgress(page, 0, 3)).toBeVisible();
  await expect.poll(() => checkpoint(page)).toMatchObject({ stage: 8, storyDone: [false, false, false] });
  await touch.detach();
});

const mapMissions = [
  { index: 3, name: "Pera", hint: "Önce soldaki çarka dokun.", result: "Sol çark dönüyor!", next: "Şimdi sağdaki çarka dokun." },
  { index: 4, name: "Tıkır", hint: "Turkuaz yumruk düğmesiyle vur.", result: "Bir çan çaldı!", next: "Sesi çıkmayan iki çan kaldı." },
  { index: 5, name: "Köpük", hint: "Yerdeki iki aydan birine bas.", result: "Ay yandı!", next: "Şimdi güneşin üstüne bas." },
  { index: 6, name: "Lila", hint: "Sola bakan oklardan birine bas.", result: "İlk şamandıra yandı!", next: "Şimdi sağa bakan oka bas." },
  { index: 7, name: "Gümbür", hint: "Tek noktalı davula yaklaş ve yumruk at.", result: "Bir nokta, tek vuruş!", next: "İki noktası olan davulu bulup ona vur." },
  { index: 8, name: "Poyraz", hint: "Üstüne basarak yak.", result: "Ay ışık verdi!", next: "Sırada güneş var." },
  { index: 9, name: "Mavi", introduction: "Ben balıkçıl Mavi.", hint: "Sola bakan tek noktalı tokmağı bul.", result: "bir! İlk kapak açıldı!", next: "Sağa bakan tokmağa git." },
  { index: 10, name: "Talaş", introduction: "Ben kunduz Talaş.", hint: "Sağa bakan iki noktalı perçini bul.", result: "iki! İlk perçin yerinde!", next: "Sola bakan tek noktalı perçine bir kez vur." },
  { index: 11, name: "Polen", hint: "Üstünde zıplayıp yeniden inerek üçü tamamla.", result: "üç! Tohumlar toprağa girdi!", next: "Şimdi sağa bakan yağmur çanına bir kez vur." },
  { index: 12, name: "Kıvıl", introduction: "Ben ateş böceği Kıvıl.", hint: "İki ok da sola bakıyor.", result: "iki! İlk fenerden bir ışık yükseldi!", next: "Şimdi üç noktalı sol basamağa git." },
  { index: 13, name: "Damla", introduction: "Ben ağaç kurbağası Damla.", hint: "Sağa bakan üç noktalı kapağa üç kez vur.", result: "üç! İlk oluk açıldı!", next: "Önce üstüne bas, sonra orada durup bir yumruk vur." },
  { index: 14, name: "Hilal", introduction: "Ben yarasa Hilal.", hint: "İki noktalı sol işarete vur.", result: "iki! İlk halka döndü!", next: "İki sağ ok var. Üç noktalı olanı seç." },
  { index: 15, name: "Kıskaç", introduction: "Ben yengeç Kıskaç.", hint: "Ucu yukarı bakan, iki noktalı oku bul.", result: "iki! İlk şamandıra sudan çıktı!", next: "Öteki ileri oka git. Üç noktası var.",
    wrong: { mark: 1, explanation: "İkisi de ileri ok. Bu okta üç nokta var. Aradığın okta iki nokta var." } },
  { index: 16, name: "İnci", introduction: "Ben su samuru İnci.", hint: "Ucu aşağı bakan ok geriyi gösterir.", result: "üç! İlk aynada ayı görüyorum!", next: "Dört noktalı sol oku bul." },
  { index: 17, name: "Yel", introduction: "Ben deniz papağanı Yel.", hint: "Üç noktalı sağ oka git. Bas, vur, bas.", result: "üç! İlk çanın sesi kumsala ulaştı!", next: "İki okta da dört nokta var." },
  { index: 18, name: "Püskül", introduction: "Ben tarla faresi Püskül.", hint: "İlk resmi yumruk olanı seç.", result: "üç! İlk uçurtmanın ipi açıldı!", next: "Öteki sağ oka git.",
    wrong: { mark: 1, explanation: "İki okta da üç nokta var. İlk resme bak. Burada ayak izi var. Aradığın resim yumruk.",
      reading: "Yanındaki sağ okta üç nokta var. Soldan sağa ayak izi, yumruk, ayak izi görünüyor." } },
  { index: 19, name: "Seksek", introduction: "Ben dağ tavşanı Seksek.", hint: "İkinci resmi yumruk olanı bul.", result: "dört! İlk kanat rüzgârı yakaladı!", next: "Bir sonraki terasa çık.",
    wrong: { mark: 2, explanation: "İki okta da dört nokta var. İkinci resme bak. Burada ayak izi var. Aradığın resim yumruk.",
      reading: "Yanındaki geri okta dört nokta var. Soldan sağa ayak izi, ayak izi, yumruk, ayak izi görünüyor." } },
  { index: 20, name: "Zarf", introduction: "Ben leylek Zarf.", hint: "İki kez bas, bir kez vur.", result: "üç! İlk mandal açıldı!", next: "Üçüncü resmi yumruk olanı bul." },
  { index: 21, name: "İpek", introduction: "Ben vatoz İpek.", hint: "Yıldızı solda olanı bul.", result: "üç! İlk halka ipi tuttu!", next: "Vur, bas, bas.",
    wrong: { mark: 1, explanation: "İki okta da üç nokta var. Burada yıldız sağda. Yıldızı solda olan oku bul.",
      reading: "Yanındaki sağ okta üç nokta var. Yıldız sağda. Yıldızdan başlayınca yumruk, ayak izi, ayak izi görünüyor." } },
  { index: 22, name: "Çise", introduction: "Ben yalıçapkını Çise.", hint: "Yıldızı sağda olanı seç.", result: "dört! İlk kapaktan su aktı!", next: "Yıldız solda. Vur, bas, vur, bas, bas.",
    wrong: { mark: 2, explanation: "İki okta da dört nokta var. Burada yıldız solda. Yıldızı sağda olan oku bul.",
      reading: "Yanındaki geri okta dört nokta var. Yıldız solda. Yıldızdan başlayınca ayak izi, ayak izi, yumruk, yumruk görünüyor." } },
  { index: 23, name: "Çakıl", introduction: "Ben fok Çakıl.", hint: "Sağdaki yıldızdan sola doğru git. Bas, bas, vur.", result: "üç! Kabuk penceresi parladı!", next: "Yıldızın yanında yumruk olanı seç." },
];

for (const mission of mapMissions) {
  test(`${mission.name} yönü ve hareketi konuşmadan görev kartında gösterir`, async ({ page, context }) => {
    const stage = STAGES[mission.index], story = stage.story!;
    await page.addInitScript(keys => {
      if (!location.pathname.includes("/aktivite/gok-adalari/")) return;
      // Keep musical accompaniment out of the bell/drum frequency counts.
      const settings = JSON.parse(localStorage.getItem(keys.settings) ?? "{}");
      localStorage.setItem(keys.settings, JSON.stringify({ ...settings, arcadeMusicOn: false }));
      const spoken: string[] = [];
      (window as Window & { adventureSpeech?: string[] }).adventureSpeech = spoken;
      const original = speechSynthesis.speak.bind(speechSynthesis);
      speechSynthesis.speak = utterance => {
        if (utterance.text.trim()) spoken.push(utterance.text);
        original(utterance);
      };
    }, KEYS);
    await startAdventure(page, {
      stage: mission.index, island: -1, collected: stage.crystals.map(() => false), built: 0, health: 3, lives: 3,
    });
    const output = await page.evaluateHandle(() => {
      const notes: number[] = [];
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (when) {
        if (this.type === "sine") notes.push(Math.round(this.frequency.value));
        start.call(this, when);
      };
      return { notes };
    });
    await inspectFriendCard(page, mission.introduction ?? `Ben ${mission.name}.`, mission.hint);

    const touch = await context.newCDPSession(page);
    let from: Position = stage.spawn;
    if (mission.wrong) {
      const other = story.marks[mission.wrong.mark];
      await walk(page, touch, from, other);
      if (story.friend === "puskul" || story.friend === "ipek") await punch(page);
      await expect(routeProgress(page, 0, 0, story.marks[0].route!.count, story.marks.length)).toBeVisible();
      await inspectFriendCard(page, mission.wrong.explanation, ...(mission.wrong.reading ? [mission.wrong.reading] : []), mission.hint);
      from = other;
    }
    await walk(page, touch, from, story.marks[0]);
    const route = story.marks[0].route;
    if (route) {
      const actions = touchSequence(route);
      const cardButton = page.getByRole("button", { name: "Arkadaşının görev kartını aç" });
      const dots = cardButton.locator(".gf-sky-signs b").first().locator(".gf-sky-beats i[data-lit=true]");
      for (let beat = actions[0] === "step" ? 1 : 0; beat < route.count; beat++) {
        await expect(dots).toHaveCount(beat);
        if (route.pattern) {
          await expect(cardButton.locator(".gf-sky-pattern i[data-next=true]")).toHaveText(actions[beat] === "step" ? "👣" : "👊");
        }
        await playRouteMark(page, 0, route, story.marks.length, beat, beat + 1);
      }
    } else if (story.friend === "tikir" || story.friend === "gumbur") await punch(page);
    await inspectFriendCard(page, mission.result, mission.next);

    if (story.friend === "zarf" || story.friend === "cakil") {
      const fromStar = story.friend === "cakil";
      const count = fromStar ? 5 : 4;
      await walk(page, touch, story.marks[0], stage.crystals[0]);
      const launch = stage.platforms[0];
      await walk(page, touch, stage.crystals[0], stage.crystals[1], false, launch.z + launch.d / 2 - 0.85);
      await walk(page, touch, stage.crystals[1], story.marks[2]);
      await punch(page);
      await expect(routeProgress(page, 1, 0, count, 4)).toBeVisible();
      await inspectFriendCard(page, fromStar
        ? "İki okta da beş nokta var. Yıldızdan başla. İlk resme bak. Burada ayak izi var. Aradığın resim yumruk."
        : "İki okta da dört nokta var. Üçüncü resme bak. Burada ayak izi var. Aradığın resim yumruk.", fromStar
        ? "Yanındaki sol okta beş nokta var. Yıldız sağda. Yıldızdan başlayınca ayak izi, yumruk, yumruk, ayak izi, ayak izi görünüyor."
        : "Yanındaki sol okta dört nokta var. Soldan sağa ayak izi, yumruk, ayak izi, yumruk görünüyor.");
      await walk(page, touch, story.marks[2], story.marks[1]);
      if (fromStar) await punch(page);
      await expect(routeProgress(page, 1, 1, count, 4)).toBeVisible();
    }
    if (story.friend === "gumbur") {
      // One, two and three dots produce the same number of audible drum beats.
      for (const [index, mark] of story.marks.entries()) {
        if (index > 0) {
          await walk(page, touch, story.marks[index - 1], mark);
          await punch(page);
        }
        await expect.poll(() => output.evaluate(o => o.notes.filter(note => note === 125).length)).toBe(index + 1);
        await output.evaluate(o => { o.notes.length = 0; });
      }
      await expect(questProgress(page, 3, 3)).toBeVisible();
    }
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
      await inspectFriendCard(page, "Üç çan çaldı!");
    }
    expect(await page.evaluate(() =>
      (window as Window & { adventureSpeech?: string[] }).adventureSpeech
    )).toEqual([]);
    await touch.detach();
    await output.dispose();
  });
}
