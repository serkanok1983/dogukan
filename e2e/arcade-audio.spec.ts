import { expect, test } from "@playwright/test";
import { CABINETS } from "../src/lib/arcade";
import { findActivity } from "../src/lib/menu";
import { KEYS } from "../src/lib/storage";

declare global {
  interface Window {
    arcadeAudioProbe: { speech: string[]; level: () => number; peak: number };
  }
}
test.describe.configure({ mode: "parallel" });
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
    const speech: string[] = [];
    const monitor: AnalyserNode[] = [];
    const data = new Float32Array(1024);
    window.arcadeAudioProbe = {
      speech,
      peak: 0,
      level() {
        let peak = 0;
        for (const a of monitor) {
          a.getFloatTimeDomainData(data);
          for (const sample of data) peak = Math.max(peak, Math.abs(sample));
        }
        return peak;
      },
    };
    const sampleFrame = () => {
      const probe = window.arcadeAudioProbe;
      probe.peak = Math.max(probe.peak, probe.level());
      requestAnimationFrame(sampleFrame);
    };
    requestAnimationFrame(sampleFrame);
    const original = AudioNode.prototype.connect;
    AudioNode.prototype.connect = new Proxy(original, {
      apply(connect, node: AudioNode, args) {
        const result = Reflect.apply(connect, node, args);
        if (node instanceof GainNode && args[0] === node.context.destination) {
          const a = node.context.createAnalyser();
          a.fftSize = data.length;
          Reflect.apply(connect, node, [a]);
          monitor.push(a);
        }
        return result;
      },
    });
    if (window.speechSynthesis) {
      const say = speechSynthesis.speak.bind(speechSynthesis);
      speechSynthesis.speak = (u) => {
        if (u.text.trim()) speech.push(u.text);
        say(u);
      };
    }
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if ((this.currentSrc || this.src).includes("/voice/"))
        speech.push(this.src);
      return play.call(this);
    };
  }, KEYS);
});

for (const cabinet of CABINETS) {
  test(`${cabinet.slug} konuşmadan açılır, oyunda ses üretir ve duraklar`, async ({
    page,
  }) => {
    await page.goto("atari/");
    await page.getByRole("link", { name: "Fosil Sokağı oyna" }).waitFor();
    await page
      .getByRole("link", { name: findActivity(cabinet.slug)!.label + " oyna" })
      .tap();
    await page.getByRole("button", { name: "Başla", exact: true }).tap();
    await expect
      .poll(() => page.evaluate(() => window.arcadeAudioProbe.level()))
      .toBeGreaterThan(0.004);
    await expect(page.getByRole("button", { name: /dinle/i })).toHaveCount(0);
    await page.getByRole("button", { name: "Durdur", exact: true }).tap();
    await expect(
      page.getByRole("dialog", { name: "Oyun durdu" }),
    ).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => window.arcadeAudioProbe.level()))
      .toBeLessThan(0.0002);
    await expect(
      page.getByRole("button", { name: "Müzik açık" }),
    ).toBeVisible();
    expect(await page.evaluate(() => window.arcadeAudioProbe.speech)).toEqual(
      [],
    );
  });
}

test("Müzik tercihi efektten bağımsız saklanır ve genel sessiz düğmesi hemen uygulanır", async ({
  page,
}) => {
  await page.goto("atari/");
  await page.getByRole("link", { name: "Küp Vadisi oyna" }).tap();
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  const level = () => page.evaluate(() => window.arcadeAudioProbe.level());
  await expect.poll(level).toBeGreaterThan(0.004);
  await page.getByRole("button", { name: "Oyun sesini kapat" }).tap();
  await expect.poll(level).toBeLessThan(0.0002);
  await page.getByRole("button", { name: "Oyun sesini aç" }).tap();
  await expect.poll(level).toBeGreaterThan(0.004);
  await page.getByRole("button", { name: "Durdur" }).tap();
  await page.getByRole("button", { name: "Müzik açık" }).tap();
  await page.getByRole("button", { name: /Devam/ }).tap();
  await expect(page.getByRole("dialog", { name: "Oyun durdu" })).toBeHidden();
  await expect.poll(level).toBeLessThan(0.0002);
  await page.evaluate(() => { window.arcadeAudioProbe.peak = 0; });
  await page.getByRole("button", { name: "Eylem", exact: true }).tap();
  await expect.poll(() => page.evaluate(() => window.arcadeAudioProbe.peak)).toBeGreaterThan(0.004);
  await page.getByRole("button", { name: "Durdur" }).tap();
  await page.getByRole("button", { name: /Evet/ }).tap();
  await page.getByRole("link", { name: "Şerit Yarışı oyna" }).tap();
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  await page.getByRole("button", { name: "Durdur" }).tap();
  await expect(
    page.getByRole("button", { name: "Müzik kapalı" }),
  ).toBeVisible();
  expect(await page.evaluate(() => window.arcadeAudioProbe.speech)).toEqual([]);
});
