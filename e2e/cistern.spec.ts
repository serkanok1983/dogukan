import { expect, test, type Page } from "@playwright/test";
import { KEYS } from "../src/lib/storage";

test.use({ reducedMotion: "reduce" });
test("çarkları bularak dört sarnıç katını dokunmatik kumandayla geçer", async ({
  page,
  context,
  baseURL,
}) => {
  test.setTimeout(160_000);
  const origin = new URL(baseURL!).origin;
  await context.route("**/*", (r) =>
    new URL(r.request().url()).origin === origin ? r.continue() : r.abort(),
  );
  await context.routeWebSocket("**/*", (s) => {
    if (new URL(s.url()).host === new URL(origin).host) s.connectToServer();
    else s.close();
  });
  const startTime = new Date("2026-11-02T10:00:00+03:00");
  await page.clock.install({ time: startTime });
  await page.addInitScript((keys) => {
    sessionStorage.setItem(keys.loggedIn, "true");
    sessionStorage.setItem(keys.player, "serkan");
  }, KEYS);
  await page.goto("aktivite/labirent/");
  await page.clock.pauseAt(new Date(startTime.getTime() + 60000));
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  const region = page.getByRole("region", { name: "Labirent", exact: true });
  await expect(region.getByText("Kat 1/4")).toBeVisible();
  const session = await context.newCDPSession(page);
  const dispatch = (
    type: "touchStart" | "touchEnd",
    touchPoints: { x: number; y: number; id: number }[] = [],
  ) => session.send("Input.dispatchTouchEvent", { type, touchPoints });
  const move = await region
    .getByRole("button", { name: "Yürü", exact: true })
    .boundingBox();
  const look = await region
    .getByRole("button", { name: "Dön", exact: true })
    .boundingBox();
  if (!move || !look) throw new Error("Yürüyüş düğmeleri bulunamadı");
  function finger(
    rect: NonNullable<typeof move>,
    right: number,
    up: number,
    id: number,
  ) {
    return {
      x: rect.x + rect.width * (0.5 + right * 0.36),
      y: rect.y + rect.height * (0.5 - up * 0.36),
      id,
    };
  }
  await dispatch("touchStart", [
    finger(move, 0, 0.8, 1),
    finger(look, 0.7, 0, 2),
  ]);
  await page.clock.runFor(250);
  await dispatch("touchEnd");
  async function plan(p: Page) {
    await p.getByRole("button", { name: "Harita", exact: true }).tap();
    const map = p.getByRole("dialog", { name: "Sarnıç planı" });
    const path = await map.locator("polyline").getAttribute("points");
    const transform = await map
      .getByLabel("Konum", { exact: true })
      .getAttribute("transform");
    await map.getByRole("button", { name: /Geri/ }).tap();
    const numbers = transform?.match(/-?[\d.]+/g)?.map(Number);
    if (!path || !numbers) throw new Error("Planda güzergâh veya konum yok");
    return {
      points: path.split(" ").map((pair) => pair.split(",").map(Number)),
      x: numbers[0],
      z: numbers[1],
      yaw: (-numbers[2] * Math.PI) / 180,
    };
  }
  for (let floor = 0; floor < 4; floor++) {
    const actions = [2, 2, 3, 4][floor];
    for (let n = 0; n < actions; n++) {
      const route = await plan(page);
      if (floor === 0 && n === 0)
        expect(Math.abs(route.yaw - Math.PI / 2)).toBeGreaterThan(0.12);
      let measured = route;
      // Follow the game's visible paper plan through each corner; do not access simulation state.
      const targets = route.points.filter(
        (p, i, list) =>
          i === 0 ||
          i === list.length - 1 ||
          p[0] - list[i - 1][0] !== list[i + 1][0] - p[0] ||
          p[1] - list[i - 1][1] !== list[i + 1][1] - p[1],
      );
      for (const [tx, tz] of targets) {
        for (let attempt = 0; attempt < 3; attempt++) {
          const dx = tx - measured.x,
            dz = tz - measured.z,
            length = Math.hypot(dx, dz);
          if (length < 0.1) break;
          const strength = 0.64;
          const forward =
            (Math.sin(measured.yaw) * dx + Math.cos(measured.yaw) * dz) /
            length;
          const side =
            (Math.cos(measured.yaw) * dx - Math.sin(measured.yaw) * dz) /
            length;
          await dispatch("touchStart", [
            finger(move, side * strength, forward * strength, 1),
          ]);
          await page.clock.runFor(
            Math.round((length / (1.55 * strength)) * 1000),
          );
          await dispatch("touchEnd");
          measured = await plan(page);
        }
        expect(
          Math.hypot(measured.x - tx, measured.z - tz),
          `Kat ${floor + 1}: ${tx},${tz} hedefine ${measured.x.toFixed(2)},${measured.z.toFixed(2)} konumundan erişim`,
        ).toBeLessThan(0.21);
      }
      await page.clock.runFor(80);
      const fixture = region.getByRole("button", {
        name: n === actions - 1 ? "Çıkışa geç" : "Çarkı çevir",
        exact: true,
      });
      await expect(fixture, `Kat ${floor + 1}, hedef ${n + 1}`).toBeVisible({
        timeout: 3500,
      });
      await fixture.tap();
      await page.clock.runFor(700);
    }
  }
  await expect(
    region.getByRole("dialog", { name: "Sarnıcın çıkışı" }),
  ).toContainText("Dört katın kapısı açıldı");
  await region.getByRole("button", { name: "Tekrar gez" }).tap();
  await expect(region.getByText("Kat 1/4")).toBeVisible();
});
