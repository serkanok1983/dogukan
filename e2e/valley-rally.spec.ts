import { expect, test, type Page } from "@playwright/test";
import { KEYS, valleyKey } from "../src/lib/storage";
import type { Valley } from "../src/activities/games/voxel/valley";

const morning = new Date("2026-11-02T10:00:00+03:00");
const savedValley = valleyKey("serkan");

async function enter(page: Page, game: string) {
  await page.goto("atari/");
  await page.getByRole("link", { name: game + " oyna", exact: true }).tap();
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  if (game === "Küp Vadisi") {
    const coast = page.getByRole("button", { name: "Üstten bak", exact: true });
    const map = page.getByRole("button", { name: "Harita", exact: true });
    await expect(map.or(coast)).toBeVisible();
    if (await map.isVisible()) {
      await map.tap();
      await page.getByRole("button", { name: /Fener Koyu/ }).tap();
    }
    await expect(coast).toBeVisible();
  }
}

async function readValley(page: Page): Promise<Valley | null> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), savedValley);
}

// The centers of the unrotated isometric tile faces in CSS pixels.
async function tapTile(page: Page, id: number, height: number) {
  const canvas = page.locator(".gf-valley canvas[aria-label]");
  const rect = await canvas.boundingBox();
  if (!rect) throw new Error("Vadi arazisi görünmüyor.");
  const tile = Math.min(rect.width / 15.6, rect.height / 12.7);
  const col = (id % 7) - 3;
  const row = Math.floor(id / 7) - 3;
  await page.touchscreen.tap(
    rect.x + rect.width * 0.5 + (col - row) * tile,
    rect.y + rect.height * 0.57 + (col + row) * tile * 0.51 - height * tile * 0.57,
  );
}

test.describe.configure({ mode: "parallel", timeout: 70_000 });
test.beforeEach(async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await context.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await context.routeWebSocket("**/*", socket => {
    if (new URL(socket.url()).host === new URL(origin).host) socket.connectToServer();
    else socket.close();
  });
  await page.clock.setFixedTime(morning);
  await page.addInitScript((keys) => {
    sessionStorage.setItem(keys.loggedIn, "true");
    sessionStorage.setItem(keys.player, "serkan");
  }, KEYS);
});

for (const viewport of [{ width: 320, height: 568 }, { width: 568, height: 320 }]) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport, reducedMotion: "reduce" });

    test("ağaçtan çıkan bloklarla kurulan atölye yeniden açılınca kullanılabilir", async ({ page }) => {
      await enter(page, "Küp Vadisi");
      await page.getByRole("button", { name: "Üstten bak", exact: true }).tap();
      await page.getByRole("button", { name: "Kaz", exact: true }).tap();
      await tapTile(page, 28, 2);
      await expect.poll(async () => (await readValley(page))?.pack).toBe(2);
      await page.getByRole("button", { name: "Kur", exact: true }).tap();
      const plans = page.getByRole("dialog", { name: "Yapı planları" });
      await plans.getByRole("button", { name: "Atölye", exact: true }).tap();
      await tapTile(page, 29, 1);
      await expect.poll(async () => (await readValley(page))?.cells[29].cap).toBe("workshop");
      expect((await readValley(page))?.pack).toBe(0);

      await enter(page, "Küp Vadisi");
      await page.getByRole("button", { name: "Üstten bak", exact: true }).tap();
      await page.getByRole("button", { name: "Kaz", exact: true }).tap();
      await tapTile(page, 21, 2);
      await expect.poll(async () => (await readValley(page))?.pack).toBe(3);
      expect((await readValley(page))?.cells[29].cap).toBe("workshop");
    });

    test("seçilen araba ve pist yarışa girer, nitro kullanılabilir ve seçim saklanır", async ({ page }) => {
      await enter(page, "Şerit Yarışı");
      await page.getByRole("button", { name: "Garaj", exact: true }).tap();
      const garage = page.getByRole("dialog", { name: "Yarış garajı" });
      await garage.getByRole("button", { name: "Sonraki araba" }).tap();
      await garage.getByRole("button", { name: "Sonraki pist" }).tap();
      await expect(garage).toContainText("Şimşek RS");
      await expect(garage).toContainText("Çam Serpantini");
      await garage.getByRole("button", { name: "Yarışa çık" }).tap();
      const race = page.locator(".gf-street");
      await expect(race).toContainText("Şimşek RS");
      await expect(race).toContainText("Çam Serpantini");
      await race.getByRole("button", { name: "Sol", exact: true }).tap();
      await race.getByRole("button", { name: /Nitro [1-9]/ }).tap();
      await expect(race.getByRole("button", { name: "Nitro 0" })).toBeVisible();
      await expect.poll(async () => Number((await race.getByText(/\d+ km\/sa/).textContent())?.match(/\d+/)?.[0])).toBeGreaterThan(175);
      await enter(page, "Şerit Yarışı");
      await expect(page.locator(".gf-street")).toContainText("Şimşek RS");
      await expect(page.locator(".gf-street")).toContainText("Çam Serpantini");
    });
  });
}

test("Küp Vadisi'nde dokunarak hedef kazılır, yanına blok konur ve 3B dünya geri açılır", async ({
  page,
  context,
}) => {
  await enter(page, "Küp Vadisi");
  const dig = page.getByRole("button", { name: "Kaz", exact: true });
  const target = page.locator(".gf-valley-target");
  await expect(target).toHaveText("Mavi kristal");
  await dig.tap();
  await expect.poll(async () => (await readValley(page))?.crystals).toBe(1);
  const session = await context.newCDPSession(page);
  const terrain = await page
    .locator(".gf-valley-explore canvas[aria-label]")
    .boundingBox();
  if (!terrain) throw Error("Vadi manzarası yüklenmedi");
  const x = terrain.x + terrain.width * 0.48,
    y = terrain.y + terrain.height * 0.43;
  const move = (
    type: "touchStart" | "touchMove" | "touchEnd",
    points: { x: number; y: number; id: number }[] = [],
  ) => session.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  await move("touchStart", [{ x, y, id: 1 }]);
  await move("touchMove", [{ x, y: y + 91, id: 1 }]);
  await move("touchEnd");
  await expect(target).toHaveText("Çimen");
  await page.getByRole("button", { name: "Kur", exact: true }).tap();
  await expect
    .poll(async () => (await readValley(page))?.bricks?.length)
    .toBe(1);
  await enter(page, "Küp Vadisi");
  await expect(target).toHaveText("Yapı bloğu");
  await dig.tap();
  await expect
    .poll(async () => (await readValley(page))?.bricks?.length)
    .toBe(0);

  const pad = await page
    .getByRole("button", { name: "Hareket çubuğu" })
    .boundingBox();
  const jump = page.getByRole("button", { name: "Zıpla" }),
    jumpBox = await jump.boundingBox();
  if (!pad || !jumpBox) throw Error("Vadi kontrolleri görülmüyor");
  const stick = {
    id: 1,
    x: pad.x + pad.width * 0.5,
    y: pad.y + pad.height * 0.15,
  };
  await move("touchStart", [
    stick,
    {
      id: 2,
      x: jumpBox.x + jumpBox.width / 2,
      y: jumpBox.y + jumpBox.height / 2,
    },
  ]);
  await expect(jump).toBeDisabled();
  await expect.poll(async () => (await readValley(page))?.pilot).not.toBe(29);
  await move("touchEnd");
  await expect(jump).toBeEnabled();

  const pause = await page
    .getByRole("button", { name: "Durdur", exact: true })
    .boundingBox();
  if (!pause) throw Error("Duraklatma düğmesi görünmüyor.");
  await move("touchStart", [stick]);
  await move("touchStart", [
    stick,
    { id: 2, x: pause.x + pause.width / 2, y: pause.y + pause.height / 2 },
  ]);
  await move("touchEnd");
  const dialog = page.getByRole("dialog", { name: "Oyun durdu" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /Devam/ }).tap();
  await expect(dialog).toBeHidden();
  // Held controls are released when the pause screen steals the second finger.
  await page.waitForTimeout(490);
  const rest = (await readValley(page))?.explorer;
  await page.waitForTimeout(520);
  expect((await readValley(page))?.explorer).toEqual(rest);
});

for (const [route, car, back] of [
  ["Lav Geçidi", "Vaşak Buggy", 2],
  ["Sisli Boğaz", "Kırlangıç Sprint", 1],
] as const) {
  test(`${route} garajdan açılır ve ilk pist özelliği dokunarak kullanılır`, async ({ page, context }) => {
    await enter(page, "Şerit Yarışı");
    await page.getByRole("button", { name: "Garaj", exact: true }).tap();
    const garage = page.getByRole("dialog", { name: "Yarış garajı" });
    for (let i = 0; i < back; i++) {
      await garage.getByRole("button", { name: "Önceki araba" }).tap();
      await garage.getByRole("button", { name: "Önceki pist" }).tap();
    }
    await expect(garage).toContainText(route);
    await expect(garage).toContainText(car);
    await garage.getByRole("button", { name: "Yarışa çık" }).tap();
    const race = page.locator(".gf-street");
    await expect(race).toContainText(car);
    if (route === "Lav Geçidi") {
      await expect(race).toContainText("Havadasın!", { timeout: 15_000 });
      await expect(race).toContainText("Bazalt Sırtı");
    } else {
      await expect(race.getByRole("button", { name: "Nitro 2" })).toBeVisible();
      await expect(race).toContainText("İkinci feneri yak", { timeout: 15_000 });
      const box = await race.locator("canvas").boundingBox();
      if (!box) throw Error("Boğaz yolu görünmüyor");
      const finger = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
      const cdp = await context.newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [finger] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{...finger, x: finger.x + 38}] });
      // The lane changes under the held thumb, before touchEnd.
      await expect(race.getByLabel(/sağ şerit/)).toBeVisible();
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await expect(race).toContainText("Kalkan hazır", { timeout: 9_000 });
    }
  });
}
