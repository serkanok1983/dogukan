import { expect, test, type Page } from "@playwright/test";
import { KEYS } from "../src/lib/storage";

const morning = new Date("2026-11-02T10:00:00+03:00");
const directions = { u: "Yukarı git", d: "Aşağı git", l: "Sola git", r: "Sağa git" } as const;
test.use({ reducedMotion: "reduce" });

test.beforeEach(async ({ page, context, baseURL }) => {
  const host = new URL(baseURL!).host;
  await context.route("**/*", route => new URL(route.request().url()).host === host ? route.continue() : route.abort());
  await context.routeWebSocket("**/*", socket => {
    if (new URL(socket.url()).host === host) socket.connectToServer();
    else socket.close();
  });
  await page.clock.install({ time: morning });
  await page.addInitScript(keys => {
    sessionStorage.setItem(keys.loggedIn, "true");
    sessionStorage.setItem(keys.player, "serkan");
  }, KEYS);
});

async function playByTouch(page: Page, route: string, moves: string, stepMs: number) {
  await page.goto(`aktivite/${route}/`);
  await page.clock.pauseAt(new Date(morning.getTime() + 60_000));
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  const points = new Map<string, { x: number; y: number }>();
  for (const [key, label] of Object.entries(directions)) {
    const button = page.getByRole("button", { name: label, exact: true });
    await expect(button).toBeVisible();
    const bounds = await button.boundingBox();
    if (!bounds) throw new Error(`${label} görünmüyor.`);
    expect(bounds.width).toBeGreaterThanOrEqual(72);
    expect(bounds.height).toBeGreaterThanOrEqual(72);
    points.set(key, { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 });
  }
  for (const key of moves) {
    const position = points.get(key)!;
    await page.touchscreen.tap(position.x, position.y);
    await page.clock.runFor(stepMs);
  }
  const next = page.getByRole("button", { name: "Sonraki bölüm" });
  await expect(next).toBeVisible();
  await next.tap();
}

test("Telefonda salondan oyuna girilir ve duraklama menüsünden salona dönülür", async ({ page }) => {
  await page.goto("atari/");
  await page.getByRole("link", { name: "Neon Bölge oyna" }).tap();
  await expect(page).toHaveURL(/\/aktivite\/neon-bolge\/\?salon=1$/);
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  await page.getByRole("button", { name: "Durdur" }).tap();
  await page.getByRole("dialog", { name: "Oyun durdu" }).getByRole("button", { name: /Evet/ }).tap();
  await expect(page).toHaveURL(/\/atari\/$/);
  await expect(page.getByRole("heading", { name: "Atari Salonu" })).toBeVisible();
});

test("Çekirdek Kuryesi dört çekirdeği dokunarak toplar ve ikinci mağaraya geçer", async ({ page }) => {
  await playByTouch(page, "cekirdek-kuryesi", "ddrrllddddrrrrruuuuuurrrrdldlddrddr", 160);
  await expect(page.getByText("Bakır Damarı", { exact: true })).toBeVisible();
  await expect(page.getByText("0 / 5 çekirdek", { exact: true })).toBeVisible();
});

test("Neon Bölge iki alanı dokunarak kapatır ve bir sonraki yörüngeyi açar", async ({ page }) => {
  await playByTouch(page, "neon-bolge", "u".repeat(18) + "ll" + "d".repeat(18), 32);
  await expect(page.getByText("İkiz Aylar", { exact: true })).toBeVisible();
  await expect(page.getByText("Alan %0 / %58 · 3 kalkan", { exact: true })).toBeVisible();
});

test("Çekirdek Kuryesi iki ekran yönünde de parmağı kaldırmadan döner ve çekirdeği toplar", async ({ page, context }) => {
  await page.goto("aktivite/cekirdek-kuryesi/");
  await page.clock.pauseAt(new Date(morning.getTime() + 60_000));
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  const cdp = await context.newCDPSession(page);
  const arrow = (dir: keyof typeof directions) => page.getByRole("button", { name: directions[dir], exact: true });
  const center = async (dir: keyof typeof directions) => {
    const box = (await arrow(dir).boundingBox())!;
    return { id: 1, x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  for (const viewport of [{ width: 390, height: 844 }, { width: 568, height: 320 }]) {
    await page.setViewportSize(viewport);
    await page.getByRole("button", { name: "Mağarayı baştan kaz" }).tap();
    await page.clock.runFor(32);
    const canvas = page.locator(".gf-grid-screen canvas");
    await expect.poll(() => canvas.evaluate(el => {
      const box = el.getBoundingClientRect();
      const image = el as HTMLCanvasElement;
      return box.height > innerHeight * .6 && Math.abs(box.width / box.height - image.width / image.height) < .01;
    })).toBe(true);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [await center("u")] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [await center("d")] });
    await expect(arrow("d")).toHaveAttribute("data-held", "");
    await expect(arrow("u")).not.toHaveAttribute("data-held", "");
    await cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
    await expect(arrow("d")).not.toHaveAttribute("data-held", "");
    await page.clock.runFor(320);
    for (const dir of ["d", "r", "r"] as const) await arrow(dir).tap();
    await expect(page.getByText("1 / 4 çekirdek", { exact: true })).toBeVisible();
  }
});
