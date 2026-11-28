import { expect, test, type Page } from "@playwright/test";
import { MENU } from "../src/lib/menu";
import { EPISODES, episodeHref } from "../src/lib/capsules";
import { TOPICS } from "../src/lib/encyclopedia";
import { KEYS } from "../src/lib/storage";

test.use({ reducedMotion: "reduce", timezoneId: "Europe/Istanbul" });
test.beforeEach(async ({ page, baseURL, context }) => {
  const origin = new URL(baseURL!).origin;
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  await context.routeWebSocket("**/*", (ws) => {
    if (new URL(ws.url()).host === new URL(origin).host) ws.connectToServer();
    else ws.close();
  });
  await page.clock.setFixedTime(new Date("2026-11-02T10:00:00+03:00"));
});

async function profile(
  page: Page,
  player: "serkan" | "dogukan",
  family = false,
) {
  await page.addInitScript(
    ({ keys, player, family }) => {
      sessionStorage.setItem(keys.loggedIn, "true");
      sessionStorage.setItem(keys.player, player);
      localStorage.setItem(
        keys.settings,
        JSON.stringify({ firstLaunchDone: true, babaIleEnabled: family }),
      );
    },
    { keys: KEYS, player, family },
  );
}

const library = (page: Page) =>
  page.getByRole("region", { name: "Oyunlar ve keşifler", exact: true });

test("ilk girişte seçilen oyun, isim seçiminden sonra doğrudan açılır", async ({
  page,
}) => {
  await page.goto("./");
  const search = library(page).getByRole("searchbox");
  await search.fill("viraj");
  await library(page)
    .getByRole("button", { name: "Viraj GP", exact: true })
    .tap();
  await expect(
    page.getByRole("heading", { name: "Viraj GP için kim oynuyor?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Doğukan", exact: true }).tap();
  await page.getByRole("button", { name: "Kaptan", exact: true }).tap();
  await expect(page).toHaveURL(/\/aktivite\/viraj-gp\/$/);
  await expect(
    page.getByRole("button", { name: "Başla", exact: true }),
  ).toBeVisible();
});

test("baba tüm kayıtlı etkinlik, kapsül ve ansiklopedi sayfalarına ana sayfadan ulaşır", async ({
  page,
}) => {
  await profile(page, "serkan");
  await page.goto("./");
  const shelf = library(page);
  await expect(
    shelf.getByRole("link", { name: "Viraj GP", exact: true }),
  ).toBeVisible();
  const destinations = await shelf
    .getByRole("link")
    .evaluateAll((links) =>
      links.map((link) => new URL((link as HTMLAnchorElement).href).pathname),
    );
  const expected = [
    ...MENU.flatMap((group) =>
      group.items.map((item) => `/aktivite/${item.slug}/`),
    ),
    ...EPISODES.map((ep) => episodeHref(ep.topic)),
    ...TOPICS.map((topic) => `/kesfet/${topic.slug}/`),
  ];
  for (const path of expected)
    expect(
      destinations.filter((url) => url.endsWith(path)),
      path,
    ).toHaveLength(1);
  await shelf.getByRole("button", { name: "Keşfet", exact: true }).tap();
  await expect(
    shelf.getByRole("link", { name: "Viraj GP", exact: true }),
  ).toHaveCount(0);
  await expect(
    shelf.getByRole("region", { name: "Merak kapsülleri" }).getByRole("link"),
  ).toHaveCount(EPISODES.length);
  await expect(
    shelf
      .getByRole("region", { name: "Merak Ansiklopedisi" })
      .getByRole("link"),
  ).toHaveCount(TOPICS.length + 1);
  await expect(
    shelf.getByRole("link", { name: "Ansiklopediyi aç" }),
  ).toHaveAttribute("href", /\/kesfet\/$/);
  await shelf.getByRole("searchbox").fill("SERIT");
  await shelf.getByRole("link", { name: "Şerit Yarışı", exact: true }).tap();
  await expect(page).toHaveURL(/\/aktivite\/serit-yarisi\/$/);
});

test("çocuk kapsülü doğrudan açar ve baba içerikleri izinsiz görünmez", async ({
  page,
}) => {
  await profile(page, "dogukan");
  await page.goto("./");
  const shelf = library(page);
  await expect(
    shelf.getByRole("link", { name: "Viraj GP", exact: true }),
  ).toBeVisible();
  await expect(shelf.getByText("Fosil Sokağı", { exact: true })).toHaveCount(0);
  await expect(shelf.getByText("Alfabe Sırası", { exact: true })).toHaveCount(
    0,
  );
  await shelf.getByRole("button", { name: "Keşfet", exact: true }).tap();
  await expect(
    shelf.getByRole("region", { name: "Merak Ansiklopedisi" }),
  ).toHaveCount(0);
  await shelf.getByRole("link", { name: EPISODES[0].title, exact: true }).tap();
  await expect(page).toHaveURL(
    new RegExp(episodeHref(EPISODES[0].topic) + "$"),
  );
});

test("akşam yarış dinlenir, aile oyunu kendi kapısını açar", async ({
  page,
}) => {
  await profile(page, "dogukan", true);
  await page.clock.setFixedTime(new Date("2026-11-02T20:12:00+03:00"));
  await page.goto("./");
  const shelf = library(page);
  await expect(
    shelf.getByRole("button", { name: "Viraj GP · Sabah oynayalım" }),
  ).toBeDisabled();
  await shelf
    .getByRole("button", { name: "Fosil Sokağı · Babanla oyna" })
    .tap();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Vazgeç" }).tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    shelf.getByRole("button", { name: "Viraj GP · Sabah oynayalım" }),
  ).toBeDisabled();
});
