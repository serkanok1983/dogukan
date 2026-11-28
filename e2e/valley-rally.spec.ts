import { expect, test, type Page } from "@playwright/test";
import { KEYS, valleyKey } from "../src/lib/storage";
import type { Valley } from "../src/activities/games/voxel/valley";

const morning = new Date("2026-11-02T10:00:00+03:00");
const savedValley = valleyKey("serkan");

async function enter(page: Page, game: string) {
  await page.goto("atari/");
  await page.getByRole("link", { name: game + " oyna", exact: true }).tap();
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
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
