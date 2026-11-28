import { expect, test, type CDPSession, type Page } from "@playwright/test";
import { KEYS, frontierKey } from "../src/lib/storage";
import type { FrontierState } from "../src/activities/games/voxel/frontier/craft";
import type { Pose } from "../src/activities/games/voxel/frontier/movement";
import {
  gridCenter,
  RESOURCE_NODES,
  type ResourceKind,
} from "../src/activities/games/voxel/frontier/terrain";

const key = frontierKey("serkan");
type Save = { world: FrontierState; pose: Pose };
async function read(page: Page): Promise<Save> {
  return page.evaluate(
    (k) => JSON.parse(localStorage.getItem(k) ?? "null"),
    key,
  );
}
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
async function mark(page: Page, name: string) {
  await button(page, "Harita").tap();
  await button(page, name).tap();
}
async function recipe(page: Page, tab: "Aletler" | "Yapılar", name: string) {
  await button(page, "Çanta").tap();
  const dialog = page.getByRole("dialog", { name: "Çanta" });
  await dialog.getByRole("button", { name: new RegExp(tab) }).tap();
  await dialog.getByRole("button", { name, exact: true }).tap();
  if (tab === "Aletler") await button(page, "Vadiye dön").tap();
}
async function hold(
  cdp: CDPSession,
  x: number,
  y: number,
  milliseconds: number,
) {
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y, id: 1 }],
  });
  try {
    await new Promise((resolve) => setTimeout(resolve, milliseconds));
  } finally {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }
}
// Steer the on-screen stick using the pose the game genuinely saves after each gesture.
// No terrain, bag, camera or building state is injected into the player profile.
async function walk(
  page: Page,
  cdp: CDPSession,
  x: number,
  z: number,
  tolerance = 0.24,
) {
  const pad = (await button(page, "Hareket çubuğu").boundingBox())!;
  let stalls = 0,
    previous = Infinity;
  for (let tries = 0; tries < 80; tries++) {
    const p = (await read(page)).pose,
      dx = x - p.x,
      dz = z - p.z,
      d = Math.hypot(dx, dz);
    if (d < tolerance) return;
    if (Math.abs(d - previous) < 0.035) {
      if (++stalls > 6)
        throw new Error(
          `Yol kapalı: (${p.x.toFixed(2)},${p.z.toFixed(2)}) → (${x.toFixed(2)},${z.toFixed(2)})`,
        );
    } else stalls = 0;
    previous = d;
    const speed = Math.min(1, Math.max(0.24, d / 2.6));
    const side = (dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) / d;
    const ahead = (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / d;
    await hold(
      cdp,
      pad.x + pad.width * (0.5 + side * 0.36 * speed),
      pad.y + pad.height * (0.5 - ahead * 0.36 * speed),
      Math.min(900, Math.max(90, d / (0.0056 * speed))),
    );
  }
  throw new Error("Çubuk hedefe ulaşmadı.");
}
async function look(page: Page, cdp: CDPSession, yaw: number, pitch: number) {
  const rect = (await page.locator(".gf-fr-world").boundingBox())!;
  for (let i = 0; i < 8; i++) {
    const p = (await read(page)).pose;
    const dx = Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)) / 0.008,
      dy = (pitch - p.pitch) / 0.006;
    if (Math.hypot(dx, dy) < 2.5) return;
    const x = rect.x + rect.width / 2,
      y = rect.y + rect.height * 0.43;
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y, id: 1 }],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        {
          x: x + Math.max(-rect.width * 0.4, Math.min(rect.width * 0.4, dx)),
          y:
            y + Math.max(-rect.height * 0.28, Math.min(rect.height * 0.28, dy)),
          id: 1,
        },
      ],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    // Tiny residual drags could be interpreted as a tap; allow the touch quantisation.
    const q = (await read(page)).pose;
    if (
      Math.abs(Math.atan2(Math.sin(yaw - q.yaw), Math.cos(yaw - q.yaw))) <
        0.04 &&
      Math.abs(q.pitch - pitch) < 0.035
    )
      return;
  }
}
const places: Record<ResourceKind, string> = {
  tree: "Çamlık",
  stone: "Taş ocağı",
  copper: "Bakır damarı",
  iron: "Demir damarı",
};
async function gather(page: Page, cdp: CDPSession, kind: ResourceKind) {
  const before = await read(page),
    p = before.pose,
    node = RESOURCE_NODES.filter(
      (n) => n.kind === kind && !before.world.depleted.includes(n.id),
    ).sort(
      (a, b) =>
        Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z),
    )[0];
  await mark(page, places[kind]);
  const d = Math.hypot(node.x - p.x, node.z - p.z);
  if (d > 3.5)
    await walk(
      page,
      cdp,
      node.x + ((p.x - node.x) * 2.8) / d,
      node.z + ((p.z - node.z) * 2.8) / d,
      0.4,
    );
  await mark(page, places[kind]);
  const area = (await button(page, "Eylem").boundingBox())!;
  await expect(button(page, "Eylem")).toContainText(
    kind === "tree" ? "Kes" : "Kaz",
  );
  await hold(cdp, area.x + area.width / 2, area.y + area.height / 2, 1800);
  await expect
    .poll(async () => (await read(page)).world.depleted)
    .toContain(node.id);
}

test.beforeEach(async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  await context.routeWebSocket("**/*", (socket) =>
    new URL(socket.url()).host === new URL(origin).host
      ? socket.connectToServer()
      : socket.close(),
  );
  await page.clock.setFixedTime(new Date("2026-11-02T10:00:00+03:00"));
  await page.addInitScript((keys) => {
    sessionStorage.setItem(keys.loggedIn, "true");
    sessionStorage.setItem(keys.player, "serkan");
  }, KEYS);
});
async function start(page: Page) {
  await page.goto("aktivite/kup-vadisi/");
  await button(page, "Başla").tap();
  await expect(page.locator(".gf-forest")).toBeVisible();
  await expect.poll(() => read(page)).toBeTruthy();
}

test("dokunarak cevher çıkar, alet üret, kendi kapılı evine gir ve kayıttan dön", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "Gerçek çoklu parmak olayları için Chromium CDP kullanılır.",
  );
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const cdp = await context.newCDPSession(page);
  await start(page);
  await test.step("Baltayla ikinci ağacı kes ve kazma üret", async () => {
    await gather(page, cdp, "tree");
    await gather(page, cdp, "stone");
    await recipe(page, "Aletler", "Taş balta");
    await recipe(page, "Aletler", "Taş kazma");
    await gather(page, cdp, "tree");
    expect((await read(page)).world.bag.wood).toBe(11);
  });
  await test.step("Köprüden madene yürü, bakır kazma ve demir balta yap", async () => {
    await mark(page, "Dere köprüsü");
    await walk(page, cdp, 7.2, 5.5, 0.2);
    await walk(page, cdp, 7.1, 8, 0.2);
    await walk(page, cdp, 20.8, 8, 0.4);
    await gather(page, cdp, "copper");
    await recipe(page, "Aletler", "Bakır kazma");
    await walk(page, cdp, 24, 12, 0.3);
    await gather(page, cdp, "iron");
    await recipe(page, "Aletler", "Demir balta");
    expect((await read(page)).world.tools).toEqual([
      "axe",
      "pick",
      "copperPick",
      "ironAxe",
    ]);
  });
  await test.step("Bir zemine dört ayrı cephe ve bir çatı kur", async () => {
    await mark(page, "Ev arsası");
    await walk(page, cdp, 23, 10.6, 0.4);
    await walk(page, cdp, 21, 8, 0.4);
    await walk(page, cdp, 7.2, 8, 0.3);
    await walk(page, cdp, 7, 1, 0.4);
    await walk(page, cdp, -15, 0.1, 0.16);
    await look(page, cdp, 0, 0.45);
    const action = button(page, "Eylem"),
      turn = button(page, "Parçayı döndür");
    await recipe(page, "Yapılar", "Zemin");
    await action.tap();
    await expect
      .poll(async () => (await read(page)).world.parts.length)
      .toBe(1);
    await recipe(page, "Yapılar", "Duvar");
    await action.tap();
    await turn.tap();
    await action.tap();
    await recipe(page, "Yapılar", "Kapı");
    await turn.tap();
    await action.tap();
    await recipe(page, "Yapılar", "Pencere");
    await turn.tap();
    await action.tap();
    await recipe(page, "Yapılar", "Çatı");
    await action.tap();
    await button(page, "Yapı modundan çık").tap();
    const parts = (await read(page)).world.parts;
    expect(parts.map((p) => p.kind)).toEqual([
      "floor",
      "wall",
      "wall",
      "door",
      "window",
      "roof",
    ]);
    expect(
      parts.every((p) => p.gx === parts[0].gx && p.gz === parts[0].gz),
    ).toBe(true);
  });
  await test.step("Kapalı kapı yürüyüşü durdurur, açınca karakter eve girer", async () => {
    const save = await read(page),
      door = save.world.parts.find((p) => p.kind === "door")!,
      pos = gridCenter(door.gx, door.gz);
    await walk(page, cdp, pos.x, pos.z - 2.15, 0.16);
    await look(page, cdp, 0, 0.05);
    const pad = (await button(page, "Hareket çubuğu").boundingBox())!;
    await hold(cdp, pad.x + pad.width / 2, pad.y + pad.height * 0.12, 1000);
    expect((await read(page)).pose.z).toBeLessThan(pos.z - 0.85);
    await expect(button(page, "Eylem")).toContainText("Aç");
    await button(page, "Eylem").tap();
    await expect
      .poll(
        async () =>
          (await read(page)).world.parts.find((p) => p.kind === "door")?.open,
      )
      .toBe(true);
    await walk(page, cdp, pos.x, pos.z, 0.18);
    expect((await read(page)).pose.y).toBeGreaterThan(0.1);
  });
  const saved = await read(page);
  await start(page);
  const loaded = await read(page);
  expect(loaded.world).toEqual(saved.world);
  expect(
    Math.hypot(loaded.pose.x - saved.pose.x, loaded.pose.z - saved.pose.z),
  ).toBeLessThan(0.25);
  expect(errors).toEqual([]);
});

for (const viewport of [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
]) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });
    test("harita ve çanta açılır, dünya düğmeleri ekrana sığar", async ({
      page,
    }) => {
      await start(page);
      for (const name of [
        "Harita",
        "Çanta",
        "Zıpla",
        "Eylem",
        "Hareket çubuğu",
      ]) {
        const r = (await button(page, name).boundingBox())!;
        expect(r.width).toBeGreaterThanOrEqual(72);
        expect(r.height).toBeGreaterThanOrEqual(72);
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.x + r.width).toBeLessThanOrEqual(viewport.width + 1);
        expect(r.y + r.height).toBeLessThanOrEqual(viewport.height + 1);
      }
      await mark(page, "Ev arsası");
      await expect(page.locator(".gf-fr-bearing")).toContainText("Ev arsası");
      await button(page, "Çanta").tap();
      await expect(
        page
          .getByRole("dialog")
          .getByRole("button", { name: "Taş balta", exact: true }),
      ).toBeVisible();
      await button(page, "Vadiye dön").tap();
    });
  });
}

test("bir parmakla yürürken ikinci parmak zıplatır", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "İki ayrı parmak için Chromium CDP kullanılır.",
  );
  await start(page);
  const cdp = await context.newCDPSession(page);
  const pad = (await button(page, "Hareket çubuğu").boundingBox())!;
  const jump = (await button(page, "Zıpla").boundingBox())!;
  const first = {
    id: 1,
    x: pad.x + pad.width * 0.82,
    y: pad.y + pad.height * 0.5,
  };
  const second = {
    id: 2,
    x: jump.x + jump.width * 0.5,
    y: jump.y + jump.height * 0.5,
  };
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [first],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [first, second],
  });
  await page.waitForTimeout(250);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  const { pose } = await read(page);
  expect(pose.x).toBeGreaterThan(0.04);
  expect(pose.y).toBeGreaterThan(0.2);
  await cdp.detach();
});
