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
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  await context.routeWebSocket("**/*", (socket) => {
    if (new URL(socket.url()).host === new URL(baseURL!).host)
      socket.connectToServer();
    else socket.close();
  });
  await page.clock.setFixedTime(new Date("2026-11-02T10:00:00+03:00"));
  await page.addInitScript((keys) => {
    sessionStorage.setItem(keys.loggedIn, "true");
    sessionStorage.setItem(keys.player, "serkan");
  }, KEYS);
  await page.goto("aktivite/viraj-gp/");
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  await expect(page.getByText("Gazı basılı tut")).toBeVisible({
    timeout: 10_000,
  });

  const wheel = page.getByRole("slider", { name: "Direksiyon" });
  const gas = await finger(
    page.getByRole("button", { name: "Gaz", exact: true }),
    2,
  );
  const brake = await finger(
    page.getByRole("button", { name: "Fren", exact: true }),
    2,
  );
  const speed = () =>
    page
      .getByLabel("Hız", { exact: true })
      .evaluate((el) => parseInt(el.textContent ?? "", 10));
  const session = await context.newCDPSession(page);
  const touch = (
    type: "touchStart" | "touchMove" | "touchEnd",
    ...touchPoints: (typeof gas)[]
  ) => session.send("Input.dispatchTouchEvent", { type, touchPoints });

  const grip = await finger(wheel, 1, 0.43);
  await touch("touchStart", grip, gas);
  await expect.poll(speed).toBeGreaterThan(8);
  await expect(wheel).toHaveAttribute("aria-valuenow", "0");
  const entrySpeed = await speed();
  await touch("touchMove", { ...grip, x: grip.x + 26 }, gas);
  await expect
    .poll(async () => Number(await wheel.getAttribute("aria-valuenow")))
    .toBeGreaterThan(35);
  expect(Number(await wheel.getAttribute("aria-valuenow"))).toBeLessThan(75);
  await expect.poll(speed).toBeGreaterThan(entrySpeed);
  await touch("touchMove", { ...grip, x: grip.x - 26 }, gas);
  await expect
    .poll(async () => Number(await wheel.getAttribute("aria-valuenow")))
    .toBeLessThan(-35);

  await touch("touchMove", grip, brake);
  await expect(
    page.getByRole("button", { name: "Fren", exact: true }),
  ).toHaveAttribute("data-held");
  await expect(
    page.getByRole("button", { name: "Gaz", exact: true }),
  ).not.toHaveAttribute("data-held");
  await expect(wheel).toHaveAttribute("aria-valuenow", "0");
  await expect.poll(speed).toBe(0);
  await touch("touchMove", grip, gas);
  await expect.poll(speed).toBeGreaterThan(8);
  await touch("touchEnd");
  await touch("touchStart", await finger(wheel, 1, 0.88), gas);
  await expect
    .poll(async () => Number(await wheel.getAttribute("aria-valuenow")))
    .toBeGreaterThan(75);
  await expect.poll(speed).toBeGreaterThan(14);
  await touch("touchEnd");
});
