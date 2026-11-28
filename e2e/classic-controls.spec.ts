import { expect, test, type Page } from "@playwright/test";
import { cabinetCover } from "../src/lib/arcade";
import { ACTIVITY_INFO } from "../src/lib/worlds";
import { KEYS } from "../src/lib/storage";

test.beforeEach(async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  await page.clock.setFixedTime(new Date("2026-11-02T10:00:00+03:00"));
  await page.addInitScript((keys) => {
    sessionStorage.setItem(keys.loggedIn, "true");
    sessionStorage.setItem(keys.player, "serkan");
  }, KEYS);
});

async function openGame(page: Page, slug: string) {
  await page.goto(`aktivite/${slug}/?salon=1`);
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
}
async function buttonCenter(page: Page, name: string, id: number) {
  const button = page.getByRole("button", { name, exact: true });
  await expect(button).toBeInViewport();
  const box = (await button.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, id };
}

test("Tank aynı anda ilerleyip ateş eder, parmaklar kalkınca durur", async ({
  page,
}) => {
  await openGame(page, "tank-savasi");
  const canvas = page.locator(".tank-canvas");
  const screen = () =>
    canvas.evaluate((el) => {
      const c = el as HTMLCanvasElement;
      const pixels = c
        .getContext("2d")!
        .getImageData(0, 0, c.width, c.height).data;
      let player = -1,
        shot = false;
      for (let y = Math.floor(c.height * 0.6); y < c.height; y += 2) {
        for (let x = 0; x < c.width; x += 2) {
          const i = (y * c.width + x) * 4;
          if (pixels[i] === 34 && pixels[i + 1] === 197 && pixels[i + 2] === 94)
            player = Math.max(player, x);
          if (
            pixels[i] === 253 &&
            pixels[i + 1] === 224 &&
            pixels[i + 2] === 71
          )
            shot = true;
        }
      }
      return { player, shot };
    });
  await expect.poll(async () => (await screen()).player).toBeGreaterThan(0);
  const before = (await screen()).player;
  const right = await buttonCenter(page, "Sağ", 1);
  const left = await buttonCenter(page, "Sol", 1);
  const fire = await buttonCenter(page, "Ateş", 2);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [right, fire],
  });
  await expect
    .poll(
      async () => {
        const state = await screen();
        return state.player > before + 4 && state.shot;
      },
      { intervals: [30, 50, 80] },
    )
    .toBe(true);
  const turning = (await screen()).player;
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [left, fire],
  });
  await expect
    .poll(async () => (await screen()).player, { intervals: [30, 50, 80] })
    .toBeLessThan(turning - 4);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(page.locator(".gf-touch-btn[data-held]")).toHaveCount(0);
  const released = (await screen()).player;
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  expect((await screen()).player).toBe(released);
});

for (const [slug, symbol] of [
  ["uzay-savunma", "🚀"],
  ["uzayli-istilasi", "🚀"],
  ["yagmur-damlasi", "☂️"],
  ["top-yakala", "🧺"],
]) {
  test(`${slug} parmağı kaldırmadan yön değiştirir, döndükten sonra dokunulan yere gider`, async ({
    page,
  }) => {
    // Observe the sprite's real drawing coordinates without touching input or physics.
    await page.addInitScript((mark) => {
      const original = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (
        text,
        x,
        y,
        maxWidth?,
      ) {
        if (text === mark)
          this.canvas.dataset.lastSpriteX = String(x / this.canvas.width);
        original.call(this, text, x, y, maxWidth);
      };
    }, symbol);
    await openGame(page, slug);
    const canvas = page.locator(".gf-classic-field canvas");
    const position = async () =>
      Number(await canvas.getAttribute("data-last-sprite-x"));
    await expect.poll(position).toBeGreaterThan(0.4);
    const before = await position();
    const left = await buttonCenter(page, "Sol", 1);
    const right = await buttonCenter(page, "Sağ", 1);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [left],
    });
    await expect
      .poll(position, { intervals: [30, 50, 80] })
      .toBeLessThan(before - 0.02);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [right],
    });
    await expect
      .poll(position, { intervals: [30, 50, 80] })
      .toBeGreaterThan(before);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await page.setViewportSize({ width: 844, height: 390 });
    await expect
      .poll(() => canvas.evaluate((el) => el.clientWidth / el.clientHeight))
      .toBeGreaterThan(1.5);
    const box = (await canvas.boundingBox())!;
    await page.touchscreen.tap(
      box.x + box.width * 0.78,
      box.y + box.height * 0.63,
    );
    await expect.poll(position).toBeCloseTo(0.78, 1);
  });
}

test("Yatay telefonda rota taşları yer değiştirir, hafıza kartları açılır", async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await openGame(page, "kaydir-puzzle");
  const tiles = page.locator("button.puzzle-tile");
  await expect(tiles).toHaveCount(9);
  for (const tile of await tiles.all())
    await expect(tile).toBeInViewport({ ratio: 1 });
  const move = (await page.locator("button.can-move").first().boundingBox())!;
  await page.touchscreen.tap(move.x + move.width / 2, move.y + move.height / 2);
  await expect(page.getByText("Hamle: 1")).toBeVisible();
  await openGame(page, "hafiza-kartlari");
  await page.getByRole("button", { name: /Kolay/ }).tap();
  const cards = page.locator(".memory-card");
  await cards.first().tap();
  await expect(cards.first()).toHaveClass(/flipped/);
  await cards.nth(1).tap();
  await expect(page.getByText(/👆 1/)).toBeVisible();
});

for (const viewport of [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
]) {
  test(`Klasiklerin sahnesi ve tuşları ${viewport.width}×${viewport.height} ekrana sığar`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [slug, info] of Object.entries(ACTIVITY_INFO)) {
      if (info.kind !== "arcade" || cabinetCover(slug)) continue;
      await test.step(slug, async () => {
        await openGame(page, slug);
        if (slug === "hafiza-kartlari")
          await page.getByRole("button", { name: /Kolay/ }).tap();
        const field = page
          .locator(
            ".gf-classic-field canvas:not([aria-hidden]), .memory-grid, .balloon-sky, .puzzle-grid:not(.puzzle-grid-goal)",
          )
          .first();
        await expect(field).toBeVisible();
        await expect
          .poll(() =>
            field.evaluate((el) => {
              const panel = el.closest(".game-panel, .asteroids-game")!;
              const play = panel.getBoundingClientRect(),
                board = el.getBoundingClientRect();
              const viewport = document.documentElement;
              const outside = Array.from(
                panel.querySelectorAll<HTMLButtonElement>(
                  "button:not(:disabled)",
                ),
              ).filter((button) => {
                const r = button.getBoundingClientRect();
                if (!r.width || !r.height) return false;
                const hit = document.elementFromPoint(
                  r.x + r.width / 2,
                  r.y + r.height / 2,
                );
                return (
                  r.x < -1 ||
                  r.y < -1 ||
                  r.right > innerWidth + 1 ||
                  r.bottom > innerHeight + 1 ||
                  (button.matches(".gf-touch-btn") &&
                    Math.min(r.width, r.height) < 72) ||
                  !button.contains(hit)
                );
              });
              return (
                play.width >= innerWidth - 1 &&
                play.bottom >= innerHeight - 1 &&
                board.y >= play.y - 1 &&
                board.bottom <= innerHeight + 1 &&
                viewport.scrollHeight === innerHeight &&
                viewport.scrollWidth === innerWidth &&
                outside.length === 0
              );
            }),
          )
          .toBe(true);
      });
    }
  });
}
