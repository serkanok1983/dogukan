import { expect, test } from "@playwright/test";
import { KEYS } from "../src/lib/storage";

test("Dur-Git'te göl ve yüzme şeritleri telefonu çevirince kaydırmadan görülebilir", async ({ page, context, baseURL }) => {
  const host = new URL(baseURL!).host;
  await context.route("**/*", route => new URL(route.request().url()).host === host ? route.continue() : route.abort());
  await context.routeWebSocket("**/*", socket => new URL(socket.url()).host === host ? socket.connectToServer() : socket.close());
  await page.clock.setFixedTime(new Date("2026-11-10T10:00:00+03:00"));
  await page.addInitScript(keys => {
    sessionStorage.setItem(keys.loggedIn, "true");
    sessionStorage.setItem(keys.player, "serkan");
  }, KEYS);
  await page.goto("aktivite/dur-git/");
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  const pond = page.getByRole("group", { name: "Göl", exact: true });
  await expect(pond).toBeVisible();
  for (const viewport of [{ width: 375, height: 600 }, { width: 667, height: 327 }]) {
    await page.setViewportSize(viewport);
    await expect.poll(() => pond.evaluate(el => {
      const water = el.getBoundingClientRect();
      const lanes = el.querySelector(".dg-lanes")!.getBoundingClientRect();
      const topbar = document.querySelector(".gf-topbar")!.getBoundingClientRect();
      const rule = document.querySelector(".dg-banner")!.getBoundingClientRect();
      return scrollY === 0 && water.top === topbar.bottom && water.width === innerWidth &&
        water.bottom === innerHeight && lanes.top >= rule.bottom && lanes.height >= 96 &&
        lanes.bottom <= innerHeight;
    })).toBe(true);
  }
});
