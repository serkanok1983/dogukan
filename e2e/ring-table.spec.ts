import { expect, test, type Locator, type Page } from "@playwright/test";
import { KEYS } from "../src/lib/storage";

const morning = new Date("2026-11-02T10:00:00+03:00");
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

async function enter(page: Page, slug: string) {
  await page.goto(`aktivite/${slug}/`);
  await page.clock.pauseAt(new Date(morning.getTime() + 60_000));
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
}

async function finger(control: Locator, id: number, horizontal = .5, vertical = .5) {
  const box = (await control.boundingBox())!;
  return { x: box.x + box.width * horizontal, y: box.y + box.height * vertical, id };
}

test("Dövüş Arenası'nda çapraz sıçrama ve ikinci parmakla yumruk iptal edilince bırakılır", async ({ page, context }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await enter(page, "dovus-arenasi");
  const pad = page.getByRole("group", { name: "Yön tuşları" });
  const up = pad.getByRole("button", { name: "Zıpla" });
  const right = pad.getByRole("button", { name: "Sağa git" });
  const punch = page.getByRole("button", { name: "Hafif yumruk" });
  // Read the copper suit from the rendered glass, including any camera transform.
  const fighter = () => page.locator(".fight-stage canvas").evaluate(element => {
    const canvas = element as HTMLCanvasElement;
    const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
    let x = 0, y = 0, count = 0, left = canvas.width, right = 0;
    for (let p = 0; p < data.length; p += 4) {
      if (data[p] !== 188 || data[p+1] !== 114 || data[p+2] !== 80) continue;
      const column = (p / 4) % canvas.width;
      x += column;
      left = Math.min(left, column);
      right = Math.max(right, column);
      y += Math.floor(p / 4 / canvas.width);
      count++;
    }
    return { x: x / count, y: y / count, count, width: right - left };
  });
  await expect(pad).toBeVisible();
  await expect.poll(async () => {
    await page.clock.runFor(240);
    return (await fighter()).count;
  }, { intervals: [50] }).toBeGreaterThan(20);
  const start = await fighter();
  expect(start.count).toBeGreaterThan(20);
  const cdp = await context.newCDPSession(page);
  const diagonal = await finger(pad, 1, .76, .24);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [diagonal] });
  await expect(right).toHaveAttribute("aria-pressed", "true");
  await expect(up).toHaveAttribute("aria-pressed", "true");
  await page.clock.runFor(112);
  const jump = await fighter();
  expect(jump.y).toBeLessThan(start.y - 8);
  expect(jump.x).toBeGreaterThan(start.x + 2);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [diagonal, await finger(punch, 2)] });
  await expect(punch).toHaveAttribute("data-held", "");
  await expect(right).toHaveAttribute("aria-pressed", "true");
  await expect(up).toHaveAttribute("aria-pressed", "true");
  // The outstretched punching arm widens the actual airborne silhouette.
  let reach = jump.width;
  for (let i = 0; i < 4; i++) {
    await page.clock.runFor(32);
    reach = Math.max(reach, (await fighter()).width);
  }
  expect(reach).toBeGreaterThan(jump.width + 4);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
  await expect(right).toHaveAttribute("aria-pressed", "false");
  await expect(up).toHaveAttribute("aria-pressed", "false");
  await expect(punch).not.toHaveAttribute("data-held", "");
});

test("Pinbol topu fırladıktan sonra telefon çevrilince yörüngesi ve canı korunur", async ({ page, context }) => {
  await enter(page, "pinball-space-cadet");
  const glass = page.getByLabel("Uzay pinbol masası");
  const fire = page.getByRole("button", { name: "Topu fırlat" });
  await page.clock.runFor(48);
  async function checkTable() {
    await expect.poll(() => glass.evaluate(element => {
      const canvas = element as HTMLCanvasElement;
      const r = canvas.getBoundingClientRect();
      return r.width > innerWidth * .75 && r.height > innerHeight * .6 &&
        Math.abs(r.width / r.height - canvas.width / canvas.height) < .01;
    })).toBe(true);
  }
  // Only the moving chrome ball produces a new white highlight in the upper shooter lane.
  async function ballPosition(milliseconds: number) {
    const canvas = (await glass.elementHandle())!;
    const before = await canvas.evaluateHandle(element => {
      const image = element as HTMLCanvasElement;
      return image.getContext("2d")!.getImageData(0, 0, image.width, image.height);
    });
    await page.clock.runFor(milliseconds);
    const position = await canvas.evaluate((element, previous) => {
      const image = element as HTMLCanvasElement;
      const { width, height, data } = image.getContext("2d")!.getImageData(0, 0, image.width, image.height);
      let ySum = 0, count = 0;
      for (let y = 0; y < height * .86; y++) {
        for (let x = Math.floor(width * .82); x < width; x++) {
          const i = 4 * (width * y + x);
          if (data[i] < 225 || data[i+1] < 236 || data[i+2] < 234 || data[i] - previous.data[i] < 40) continue;
          ySum += y;
          count++;
        }
      }
      return { y: ySum / count / height, count };
    }, before);
    await before.dispose();
    await canvas.dispose();
    expect(position.count).toBeGreaterThan(2);
    return position.y;
  }
  await checkTable();
  const life = page.locator(".gf-cadet-dash .round-label");
  const before = await life.innerText();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [await finger(fire, 1)] });
  await page.clock.runFor(600);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  const launched = await ballPosition(200);
  expect(launched).toBeLessThan(.83);
  const rising = await ballPosition(48);
  expect(rising).toBeLessThan(launched - .015);
  await page.setViewportSize({ width: 568, height: 320 });
  await page.clock.runFor(32);
  await checkTable();
  const rotated = await ballPosition(48);
  expect(rotated).toBeLessThan(rising);
  expect(rotated).toBeGreaterThan(rising - .3);
  await expect(life).toHaveText(before);
  for (const label of ["Sol palet", "Sağ palet"]) await page.getByRole("button", { name: label }).tap();
  expect(await ballPosition(48)).toBeLessThan(rotated);
});

test("Pinbol paleti dokununca yükselir ve bırakınca yayla geri döner", async ({ page, context }) => {
  await enter(page, "pinball-space-cadet");
  const glass = page.getByLabel("Uzay pinbol masası");
  const left = page.getByRole("button", { name: "Sol palet" });
  await page.clock.runFor(48);
  const paddleHeight = () => glass.evaluate(element => {
    const canvas = element as HTMLCanvasElement;
    const { data, width, height } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
    let total = 0, count = 0;
    for (let y = Math.floor(height * .68); y < height; y++) {
      for (let x = Math.floor(width * .25); x < width * .56; x++) {
        const i = 4 * (y * width + x);
        if (data[i] === 228 && data[i + 1] === 165 && data[i + 2] === 91) {
          total += y;
          count++;
        }
      }
    }
    return total / count;
  });
  const start = await paddleHeight();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [await finger(left, 1, .77, .33)] });
  await page.clock.runFor(16);
  const rising = await paddleHeight();
  await page.clock.runFor(64);
  const raised = await paddleHeight();
  await expect(left).toHaveAttribute("data-held", "");
  expect(raised).toBeLessThan(rising - 1);
  expect(rising).toBeLessThan(start - 1);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.clock.runFor(128);
  expect(await paddleHeight()).toBeCloseTo(start, 0);
});
