import { expect, test } from "@playwright/test";
import { KEYS } from "../src/lib/storage";

test("kıyıda yürüyüp kazılan hazine tekrar açıldığında çantada durur", async ({
  page,
  context,
  baseURL,
}) => {
  const address = new URL(baseURL!);
  await context.route("**/*", (r) =>
    new URL(r.request().url()).origin === address.origin
      ? r.continue()
      : r.abort(),
  );
  await context.routeWebSocket("**/*", (ws) => {
    if (new URL(ws.url()).host === address.host) ws.connectToServer();
    else ws.close();
  });
  await page.addInitScript((keys) => {
    sessionStorage.setItem(keys.loggedIn, "true");
    sessionStorage.setItem(keys.player, "serkan");
  }, KEYS);
  await page.clock.setFixedTime(new Date("2026-11-02T10:00:00+03:00"));
  async function openFromHome() {
    await page.goto("./");
    const library = page.getByRole("region", { name: "Oyunlar ve keşifler" });
    await library.getByRole("searchbox").fill("hazine");
    await library
      .getByRole("link", { name: "Hazine Haritası", exact: true })
      .tap();
    await page.getByRole("button", { name: "Başla", exact: true }).tap();
  }
  await openFromHome();
  await page.getByRole("button", { name: "Kaz", exact: true }).tap();
  await expect(page.getByText("Kumu yokladın. Pusulayı izle.")).toBeVisible();
  await expect(page.getByText("0/10", { exact: true })).toBeVisible();
  const pad = page.locator(".gf-hunt-controls .gf-street-stick");
  const bounds = await pad.boundingBox();
  if (!bounds) throw new Error("Yön çubuğu görünmüyor.");
  const touch = await context.newCDPSession(page);
  const left = {
    id: 1,
    x: bounds.x + bounds.width * 0.5,
    y: bounds.y + bounds.height * 0.13,
  };
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [left],
  });
  await expect(page.getByText("Burada kaz", { exact: true })).toBeVisible();
  const shovel = await page
    .getByRole("button", { name: "Kaz", exact: true })
    .boundingBox();
  if (!shovel) throw new Error("Kürek görünmüyor.");
  const right = {
    id: 2,
    x: shovel.x + shovel.width * 0.5,
    y: shovel.y + shovel.height * 0.5,
  };
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [left, right],
  });
  await expect(page.getByText("Sedef düğme", { exact: true })).toBeVisible();
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await openFromHome();
  await expect(page.getByText("1/10", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Hazine haritasını aç" }).tap();
  await page.getByText("Çantam · 1/10", { exact: true }).tap();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Sedef düğme" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Adaya dön", exact: true }).tap();
  await expect(
    page.getByText("Kırmızı yelkenli kayığın burnunu bul.", { exact: true }),
  ).toBeVisible();
});
