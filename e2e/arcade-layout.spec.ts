import { expect, test } from "@playwright/test";
import { CABINETS } from "../src/lib/arcade";
import { findActivity } from "../src/lib/menu";
import { KEYS } from "../src/lib/storage";

const pads: Record<string, string> = {
  "sapan-kalesi": ".gf-sling-controls button",
  "buharli-ekspres": ".gf-express-controls button",
  "kurtarma-helikopteri": ".gf-chopper-controls > *",
  "melodi-bilyeleri": ".gf-marble-controls button",
  "mercan-denizaltisi": ".gf-sub-controls > *",
  "royal-match": ".gf-garden-board,.gf-garden-footer button",
  labirent: ".gf-cistern-controls > *",
  "hazine-haritasi": ".gf-hunt-controls > *",
  "viraj-gp": ".gf-gp-controls > *",
  "ritim-rihtimi": ".gf-rhythm-pads button",
  "serit-yarisi": ".gf-street-key",
  "fosil-sokagi": ".gf-street-stick,.gf-street-key",
  "kup-vadisi": ".gf-fr-nav,.gf-fr-actions button,.gf-fr-stick",
  "prizma-kalesi": ".gf-frontier-controls button",
  "ada-komutani": ".gf-frontier-controls button",
  "yorunge-kirici": ".gf-orbit-pad button",
  "neon-bolge": ".gf-grid-controls button",
  "cekirdek-kuryesi": ".gf-grid-controls button,.gf-grid-reset",
  "pinball-space-cadet": ".game-touch-bar button",
  "dovus-arenasi": ".game-touch-bar button",
  "gok-adalari": ".gf-sky-stick,[data-sky-action]",
};
test.describe.configure({ mode: "parallel" });
for (const viewport of [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
]) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport, reducedMotion: "reduce" });
    for (const { slug } of CABINETS) {
      test(`${slug} kumandalarına kaydırmadan erişilir`, async ({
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
        await page.clock.setFixedTime(new Date("2026-11-02T10:00:00+03:00"));
        await page.addInitScript((keys) => {
          sessionStorage.setItem(keys.loggedIn, "true");
          sessionStorage.setItem(keys.player, "serkan");
        }, KEYS);
        await page.goto("atari/");
        await page.getByRole("link", { name: "Fosil Sokağı oyna" }).waitFor();
        await page
          .getByRole("link", { name: findActivity(slug)!.label + " oyna" })
          .tap();
        await page.getByRole("button", { name: "Başla", exact: true }).tap();
        const controls = page.locator(pads[slug]);
        await expect(controls.first()).toBeVisible();
        await expect
          .poll(() =>
            controls.evaluateAll((els) =>
              els.flatMap((el) => {
                const b = el.getBoundingClientRect();
                const hit = document.elementFromPoint(
                  b.x + b.width / 2,
                  b.y + b.height / 2,
                );
                const ok =
                  b.width >= 71.99 &&
                  b.height >= 71.99 &&
                  b.x >= -0.01 &&
                  b.y >= -0.01 &&
                  b.right <= innerWidth + 0.01 &&
                  b.bottom <= innerHeight + 0.01 &&
                  hit &&
                  el.contains(hit);
                return ok
                  ? []
                  : [
                      {
                        control:
                          el.getAttribute("aria-label") || el.textContent,
                        width: Math.round(b.width),
                        height: Math.round(b.height),
                        x: Math.round(b.x),
                        y: Math.round(b.y),
                      },
                    ];
              }),
            ),
          )
          .toEqual([]);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        ).toBe(true);
      });
    }
  });
}
