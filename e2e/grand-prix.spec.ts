import { expect, test, type Locator } from "@playwright/test";
import { KEYS } from "../src/lib/storage";

async function finger(control: Locator, id: number, across = 0.5) {
  const { x, y } = await control.evaluate((element, fraction) => {
    const box = element.getBoundingClientRect();
    return { x: box.left + box.width * fraction, y: box.top + box.height / 2 };
  }, across);
  return { x, y, id };
}

test("iki parmakla gaz ve analog direksiyon, ardından fren ve yeniden gaz", async ({
  page,
  context,
  baseURL,
}) => {
  const origin = new URL(baseURL!).origin;
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  );
  await page.clock.setFixedTime(new Date("2026-11-02T10:00:00+03:00"));
  await page.addInitScript((keys) => {
    sessionStorage.setItem(keys.loggedIn, "true");
    sessionStorage.setItem(keys.player, "serkan");
  }, KEYS);
  await page.goto("aktivite/viraj-gp/");
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  await expect(page.getByText("Gazı basılı tut")).toBeVisible({ timeout: 10_000 });

  const wheel = page.getByRole("slider", { name: "Direksiyon" });
  const gas = await finger(page.getByRole("button", { name: "Gaz", exact: true }), 2);
  const brake = await finger(page.getByRole("button", { name: "Fren", exact: true }), 2);
  const speed = () => page.getByLabel("Hız", { exact: true }).evaluate((el) =>
    parseInt(el.textContent ?? "", 10),
  );
  const session = await context.newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", ...touchPoints: typeof gas[]) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints });

  await touch("touchStart", await finger(wheel, 1), gas);
  await expect.poll(speed).toBeGreaterThan(8);
  const entrySpeed = await speed();
  await touch("touchMove", await finger(wheel, 1, 0.7), gas);
  await expect(wheel).toHaveAttribute("aria-valuenow", /^[45][0-9]$/);
  await expect.poll(speed).toBeGreaterThan(entrySpeed);
  await touch("touchMove", await finger(wheel, 1, 0.3), gas);
  await expect(wheel).toHaveAttribute("aria-valuenow", /^-[45][0-9]$/);

  await touch("touchEnd");
  await touch("touchStart", brake);
  await expect(wheel).toHaveAttribute("aria-valuenow", "0");
  await expect.poll(speed).toBe(0);
  await touch("touchEnd");
  await touch("touchStart", gas);
  await expect.poll(speed).toBeGreaterThan(14);
  await touch("touchEnd");
});
