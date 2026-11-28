import { expect, test, type Page } from "@playwright/test";
import { KEYS, skyCheckpointKey } from "../src/lib/storage";

test.use({ reducedMotion: "reduce" });

async function crossFirstGap(page: Page) {
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(155);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.down("ArrowUp");
  await page.clock.runFor(905);
  await page.keyboard.press("Space");
  await page.clock.runFor(1210);
  await page.keyboard.up("ArrowUp");
  await page.clock.runFor(180);
}

test("Gök Adaları telefonda duraklar, kristali saklar ve ilk köprüden geçilir", async ({ page, context }) => {
  const morning = new Date("2026-11-02T10:00:00+03:00");
  await page.clock.install({ time: morning });
  await page.goto("./");
  await page.getByRole("button", { name: /Doğukan/ }).first().click();
  await page.getByRole("button", { name: /Kaptan/ }).click();
  await page.getByRole("link", { name: "Maceraya başla" }).click();
  await expect(page).toHaveURL(/\/aktivite\/gok-adalari\/$/);
  const start = page.getByRole("button", { name: /Başla/ });
  await start.click();

  const inventory = page.locator(".gf-sky-inventory");
  await expect(inventory).toHaveText("0");
  await page.getByRole("button", { name: "Görev haritasını aç" }).tap();
  const map = page.getByRole("dialog", { name: "Görev haritası" });
  await expect(map.getByRole("heading", { name: "Çam Koyu" })).toBeVisible();
  await expect(map.getByRole("img", { name: /ayının yerini/ })).toBeVisible();
  await expect(map).toContainText("kristal");
  await map.getByRole("button", { name: "Oyuna dön" }).tap();
  await expect(map).toBeHidden();
  await page.screenshot({ path: "test-results/flow/gok-adalari-dikey.png" });
  await page.getByRole("button", { name: "Durdur" }).click();
  const paused = page.getByRole("dialog", { name: "Oyun durdu" });
  await expect(paused).toBeVisible();
  await page.keyboard.down("ArrowUp");
  await page.clock.runFor(900);
  await page.keyboard.up("ArrowUp");
  await expect(inventory).toHaveText("0");
  await paused.getByRole("button", { name: /Devam/ }).click();
  await page.clock.runFor(3200);
  await expect(paused).toBeHidden();

  const stick = page.locator(".gf-sky-stick");
  await expect(stick).toBeVisible();
  const bounds = await stick.boundingBox();
  if (!bounds) throw new Error("Sanal kumanda görünmüyor");
  const contact = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2, id: 1 };
  const touch = await context.newCDPSession(page);
  await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [contact] });
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchMove", touchPoints: [{ ...contact, y: contact.y - bounds.height * 0.4 }],
  });
  await expect(inventory).toHaveText("1");
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await touch.detach();

  await page.reload();
  await start.click();
  await expect(inventory).toHaveText("1");
  // Replay a parkour run with frame time under our control. A restored
  // explorer stands in the centre of the first safe island.
  await page.clock.pauseAt(new Date(morning.getTime() + 60_000));
  await crossFirstGap(page);
  await expect(inventory).toHaveText("2");
  await page.keyboard.press("e");
  await page.clock.runFor(80);
  await expect(inventory).toHaveText("1");
  await page.keyboard.press("e");
  await page.clock.runFor(80);
  await expect(inventory).toHaveText("0");
  await page.keyboard.down("ArrowUp");
  await page.clock.runFor(2400);
  await page.keyboard.up("ArrowUp");
  const next = page.getByRole("button", { name: "Sıradaki adaya uç" });
  await expect(next).toBeVisible();
  await page.clock.resume();
  await next.click();
  await expect(page.getByText("Bakır Kanyon", { exact: true })).toBeVisible();
  await expect(inventory).toHaveText("0");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.clock.pauseAt(new Date(morning.getTime() + 120_000));
  await page.keyboard.press("Space");
  await page.clock.runFor(150);
  await expect(page.getByRole("button", { name: "Süzül", exact: true })).toBeVisible();
  await page.keyboard.press("Space");
  await page.clock.runFor(150);
  await expect(page.getByRole("button", { name: "Süzülüyor", exact: true })).toBeVisible();
  await page.screenshot({ path: "test-results/flow/gok-adalari-suzulme.png" });
});

test("A ve B dokunuş sırası, uçuş ve tutamaklı duvar gerçek oyunda çalışır", async ({ page, context }) => {
  const morning = new Date("2026-11-02T10:00:00+03:00");
  await page.clock.install({ time: morning });
  await page.goto("aktivite/gok-adalari/");
  await page.getByRole("button", { name: "Başla" }).click();
  const pause = page.getByRole("button", { name: "Durdur" });
  await pause.click();
  await page.getByRole("button", { name: "Hareketler" }).click();
  const guide = page.getByRole("region", { name: "Hareketler" });
  const dive = guide.getByRole("button", { name: "Dalış vuruşu" });
  await dive.tap();
  await expect(dive).toHaveAttribute("aria-expanded", "true");
  await expect(dive).toContainText("Önce zıpla. Havadayken yumruk düğmesine bas.");
  await guide.getByRole("button", { name: "Geri" }).click();
  await page.getByRole("button", { name: "Devam" }).click();
  await page.clock.runFor(3200);

  const a = page.locator('[data-sky-action="jump"]');
  const b = page.locator('[data-sky-action="punch"]');
  const feedback = page.locator(".gf-sky-feedback");
  await expect(a).toBeVisible();
  await expect(b).toBeVisible();
  const aRect = await a.boundingBox();
  const bRect = await b.boundingBox();
  if (!aRect || !bRect) throw new Error("Dokunmatik eylem düğmeleri bulunamadı.");
  const aPoint = { x: aRect.x + aRect.width / 2, y: aRect.y + aRect.height / 2, id: 1 };
  const bPoint = { x: bRect.x + bRect.width / 2, y: bRect.y + bRect.height / 2, id: 2 };
  await page.clock.pauseAt(new Date(morning.getTime() + 60_000));
  const touch = await context.newCDPSession(page);
  await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [bPoint] });
  await page.clock.runFor(65);
  await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [bPoint, aPoint] });
  await page.clock.runFor(90);
  await expect(feedback).toHaveText("Yükselen yumruk!");
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.clock.runFor(1300);

  await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [aPoint] });
  await page.clock.runFor(540);
  await expect(a).toHaveAccessibleName("Uçuyor");
  await expect(page.getByRole("meter", { name: "Uçuş gücü" })).toBeVisible();
  await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [aPoint, bPoint] });
  await page.clock.runFor(32);
  await expect(feedback).toHaveText("Dalış vuruşu!");
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await touch.detach();
  await page.clock.runFor(350);
  await expect(feedback).toHaveText("Yer sarsıldı!");
  await page.screenshot({ path: "test-results/flow/gok-adalari-dalis.png" });
  await page.clock.runFor(700);

  // Spawn -> south face of the first climbing wall, using its visible approach.
  await page.keyboard.down("ArrowLeft");
  await page.clock.runFor(625);
  await page.keyboard.up("ArrowLeft");
  await page.keyboard.down("ArrowUp");
  await page.clock.runFor(700);
  await expect(a).toHaveAccessibleName("Sıçra");
  await page.keyboard.press("a");
  await page.clock.runFor(40);
  await page.keyboard.up("ArrowUp");
  await expect(feedback).toHaveText("Duvardan sıçra!");
});

test("gece doğrudan açılan oyunda baba kısayoluna dokunulur ve iptal odağı geri getirir", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-11-02T21:00:00+03:00"));
  await page.goto("./");
  await page.getByRole("button", { name: "Doğukan", exact: true }).tap();
  await page.goto("aktivite/gok-adalari/");
  const gameUrl = page.url();
  const night = page.getByRole("dialog", { name: /İyi geceler Doğukan/ });
  const father = night.getByRole("button", { name: "Baba olarak oyna" });
  await father.tap();
  const gate = page.getByRole("dialog", { name: "Ebeveyn kapısı" });
  await expect(gate).toBeVisible();
  await gate.getByRole("button", { name: "Vazgeç" }).tap();
  await expect(gate).toBeHidden();
  await expect(father).toBeFocused();
  await expect(page).toHaveURL(gameUrl);
});

for (const built of [0, 2]) {
  const order = built === 0 ? "köprüyü kurmadan önce" : "köprüyü kurduktan sonra";
  test(`eski kayıtta son açık kristal ${order} alınır ve saklanır`, async ({ page }) => {
    const morning = new Date("2026-11-02T10:00:00+03:00");
    await page.clock.install({ time: morning });
    await page.goto("./");

    // A valid older save. The grove's first and hidden crystals have been found;
    // the exposed crystal on the second island is the last one still in the world.
    const slot = skyCheckpointKey("serkan");
    await page.evaluate(({ keys, slot, built }) => {
      sessionStorage.setItem(keys.loggedIn, "true");
      sessionStorage.setItem(keys.player, "serkan");
      localStorage.setItem(slot, JSON.stringify({ stage: 0, island: 0, built, collected: [true, false, true] }));
    }, { keys: KEYS, slot, built });
    const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? "null"), slot);

    await page.goto("aktivite/gok-adalari/");
    const start = page.getByRole("button", { name: "Başla" });
    await start.click();
    const bag = page.locator(".gf-sky-inventory");
    const bridge = page.locator(".gf-sky-planks .gf-sky-filled");
    await expect(bag).toHaveAccessibleName(`${2 - built} kristal`);
    await expect(bridge).toHaveCount(built);

    // Walk across the landing, jump the gap, and run through the crystal.
    await page.clock.pauseAt(new Date(morning.getTime() + 60_000));
    await crossFirstGap(page);
    await expect.poll(saved).toMatchObject({ island: 1, built, collected: [true, true, true] });
    await expect(bag).toHaveText(String(3 - built));
    await expect(bridge).toHaveCount(built);

    for (let segments = built + 1; segments <= 2; segments++) {
      await page.keyboard.press("e");
      await page.clock.runFor(80);
      await expect(bag).toHaveText(String(3 - segments));
      await expect(bridge).toHaveCount(segments);
    }
    await expect.poll(saved).toMatchObject({ built: 2, collected: [true, true, true] });
    await page.clock.resume();
    await page.reload();
    await start.click();
    await expect(bag).toHaveText("1");
    await expect(bridge).toHaveCount(2);
  });
}

async function resumeBeforeBeacon(page: Page, island: number) {
  const morning = new Date("2026-11-02T10:00:00+03:00");
  await page.clock.install({ time: morning });
  await page.goto("./");

  const slot = skyCheckpointKey("serkan");
  await page.evaluate(({ keys, slot, island }) => {
    sessionStorage.setItem(keys.loggedIn, "true");
    sessionStorage.setItem(keys.player, "serkan");
    localStorage.setItem(slot, JSON.stringify({ stage: 0, island, built: 0, collected: [true, true, false] }));
  }, { keys: KEYS, slot, island });
  await page.goto("aktivite/gok-adalari/");
  await page.getByRole("button", { name: "Başla", exact: true }).click();
  await page.clock.pauseAt(new Date(morning.getTime() + 60_000));
}

async function expectBeaconAndNextIsland(page: Page) {
  const finish = page.getByRole("dialog", { name: "Çam Koyu feneri yanıyor!" });
  await expect(finish).toBeVisible();
  await expect(finish).toContainText("Fener elmasını aldın!");
  await expect(finish).toContainText("Köprüye iki kristal koydun.");
  await expect(page.locator(".gf-sky-planks .gf-sky-filled")).toHaveCount(2);
  await expect(page.locator(".gf-sky-inventory")).toHaveText("0");
  const slot = skyCheckpointKey("serkan");
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? "null"), slot))
    .toMatchObject({ stage: 1, built: 0 });
  await page.clock.resume();
  await finish.getByRole("button", { name: "Sıradaki adaya uç" }).click();
  const canyon = page.getByText("Bakır Kanyon", { exact: true });
  await expect(canyon).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Başla", exact: true }).click();
  await expect(canyon).toBeVisible();
}

test("köprüsüz karşı kıyıya uçan ayı kemerdeki bitiş elmasını alır ve sonraki adayı açar", async ({ page }) => {
  await resumeBeforeBeacon(page, 1);

  // Fly across the empty gap, release the wings and land short of the arch.
  await page.keyboard.down("ArrowUp");
  await page.clock.runFor(420);
  await page.keyboard.down("a");
  await page.clock.runFor(900);
  await page.keyboard.up("a");
  await page.clock.runFor(650);
  await page.keyboard.up("ArrowUp");
  await page.clock.runFor(850);
  await expect(page.locator(".gf-sky-inventory")).toHaveText("2");
  await expect(page.locator(".gf-sky-planks .gf-sky-filled")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sıradaki adaya uç" })).toBeHidden();

  // Walk straight through the prize, without pressing the bridge-building button.
  await page.keyboard.down("ArrowUp");
  await page.clock.runFor(750);
  await page.keyboard.up("ArrowUp");
  await expectBeaconAndNextIsland(page);
});

test("karşı kıyıdaki eski kayıt açılınca kemerdeki bitiş elması alınır", async ({ page }) => {
  // The island centre used by the old checkpoint is within reach of the pedestal.
  await resumeBeforeBeacon(page, 4);
  const finish = page.getByRole("dialog", { name: "Çam Koyu feneri yanıyor!" });
  await expect(page.getByRole("region", { name: "Gök Adaları" })).toBeVisible();
  await expect.poll(async () => {
    await page.clock.runFor(100);
    return finish.isVisible();
  }).toBe(true);
  await expectBeaconAndNextIsland(page);
});
