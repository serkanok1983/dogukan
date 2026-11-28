import { test, expect } from "@playwright/test";
import { KEYS, frontierKey, gardenKey, progressKey, valleyKey } from "../src/lib/storage";
import { SIDE, newGarden, gardenHint, type Garden } from "../src/activities/games/matchGarden/garden";
import { act, valley } from "../src/activities/games/voxel/valley";

test.beforeEach(async ({ page, context, baseURL }) => {
  const host = new URL(baseURL!).host;
  await context.route("**/*", route => new URL(route.request().url()).host === host ? route.continue() : route.abort());
  await context.routeWebSocket("**/*", socket => {
    if (new URL(socket.url()).host === host) socket.connectToServer();
    else socket.close();
  });
  await page.clock.setFixedTime(new Date("2026-11-02T10:00:00+03:00"));
  await page.addInitScript(keys => {
    sessionStorage.setItem(keys.loggedIn, "true");
    sessionStorage.setItem(keys.player, "serkan");
  }, KEYS);
});

test("Prizma Kalesi dönüşten sonra da ekranı doldurur ve sahneye dokunulabilir", async ({ page }) => {
  await page.goto("aktivite/prizma-kalesi/");
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  const screen = page.locator(".gf-frontier-prism canvas");
  for (const viewport of [{ width: 390, height: 844 }, { width: 568, height: 320 }, { width: 320, height: 568 }]) {
    await page.setViewportSize(viewport);
    await expect.poll(() => screen.evaluate(el => {
      const rect = el.getBoundingClientRect();
      const bar = document.querySelector(".gf-topbar")!.getBoundingClientRect();
      const canvas = el as HTMLCanvasElement;
      return Math.abs(rect.width - innerWidth) < 1 && Math.abs(rect.bottom - innerHeight) < 1 &&
        rect.top <= bar.bottom + 1 && Math.abs(canvas.width / canvas.height - rect.width / rect.height) < 0.01 &&
        document.elementFromPoint(rect.width / 2, rect.top + rect.height * .4) === el;
    })).toBe(true);
    await page.getByRole("button", { name: "İleri", exact: true }).tap();
    await page.getByRole("button", { name: "Atış", exact: true }).tap();
  }
  await page.getByRole("button", { name: "Durdur", exact: true }).tap();
  await expect(page.getByRole("dialog", { name: "Oyun durdu" })).toBeVisible();
});

test("Saray Bahçesi dokunmayla onarılır ve sonraki bölümde kalınan tahta açılır", async ({ page }) => {
  test.setTimeout(70_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const read = (): Promise<Garden | null> => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? "null"), gardenKey("serkan"));
  await page.goto("atari/");
  await page.getByRole("searchbox").fill("royal match");
  await page.getByRole("link", { name: "Saray Bahçesi oyna" }).tap();
  const start = page.getByRole("button", { name: "Başla", exact: true });
  await start.tap();
  const board = page.getByRole("application", { name: /Eşleştirme tahtası/ });
  const hint = page.getByRole("button", { name: "Hamle ipucu" });
  const box = (await board.boundingBox())!;
  const cell = (i: number) => [box.x + ((i % SIDE) + 0.5) * box.width / SIDE, box.y + (Math.floor(i / SIDE) + 0.5) * box.height / SIDE] as const;
  let game = newGarden();
  while (game.status === "play" && game.moves > 0) {
    await expect(hint).toBeEnabled();
    const pair = gardenHint(game.board, game.targets, game.moss);
    expect(pair).toBeTruthy();
    for (const index of pair!) await page.touchscreen.tap(...cell(index));
    await expect.poll(async () => (await read())?.moves).toBe(game.moves - 1);
    game = (await read())!;
  }
  expect(game.status).toBe("won");
  await page.goto("aktivite/royal-match/");
  await start.tap();
  const result = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).activities["royal-match"], progressKey("serkan"));
  expect(result.plays).toBe(1);
  expect(result.best).toBe(game.score);
  await page.getByRole("button", { name: /Sonraki bölüm/ }).tap();
  const second = (await read())!;
  expect(second.level).toBe(2);
  await page.goto("aktivite/royal-match/");
  await start.tap();
  await expect(page.locator(".gf-garden")).toHaveAttribute("data-level", "2");
  expect((await read())?.board).toEqual(second.board);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).activities["royal-match"].plays, progressKey("serkan"))).toBe(1);
});

test("eski kıyı kaydı ormana gidiş dönüşte kendi adasını ve malzemelerini korur", async ({ page }) => {
  const original = act(valley(1), "dig", 28).world;
  const coastKey = valleyKey("serkan");
  await page.addInitScript(({ coastKey, original }) => {
    if (!localStorage.getItem(coastKey)) localStorage.setItem(coastKey, JSON.stringify(original));
  }, { coastKey, original });
  await page.goto("aktivite/kup-vadisi/");
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  await page.getByRole("button", { name: "Orman Vadisi’ne git", exact: true }).tap();
  const use = page.getByRole("button", { name: "Eylem", exact: true });
  for (let hit = 0; hit < 3; hit++) await use.tap();
  await page.getByRole("button", { name: "Harita", exact: true }).tap();
  await page.getByRole("button", { name: /Fener Koyu/ }).tap();
  await expect(page.getByRole("button", { name: "Üstten bak" })).toBeVisible();
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), coastKey);
  expect(saved.cells).toEqual(original.cells);
  expect(saved.pack).toBe(original.pack);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).world.bag.wood, frontierKey("serkan"))).toBe(6);
  expect(await page.evaluate(key => localStorage.getItem(key), frontierKey("dogukan"))).toBeNull();
});
