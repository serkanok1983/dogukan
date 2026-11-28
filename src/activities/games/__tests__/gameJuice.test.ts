import { afterEach, describe, expect, it, vi } from "vitest";
import { createGameJuice, POP_FONT } from "@/lib/gameJuice";
import { fakeContext2d } from "./canvasStub";

describe("gameJuice skor baloncukları", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.style.removeProperty("--font-nunito");
  });

  it("darbe halkası yalnız kısa bir süre çizilir ve az hareket tercihinde oluşmaz", () => {
    const preference = { matches: false };
    vi.stubGlobal("matchMedia", () => preference);
    const { ctx } = fakeContext2d();
    ctx.stroke = vi.fn();
    const fx = createGameJuice();
    fx.burst(20, 30);
    fx.draw(ctx, 100, 100);
    expect(ctx.stroke).toHaveBeenCalledTimes(1);
    fx.update(16);
    fx.draw(ctx, 100, 100);
    preference.matches = true;
    fx.burst(10, 20);
    fx.draw(ctx, 100, 100);
    expect(ctx.stroke).toHaveBeenCalledTimes(1);
  });

  it("ctx.font'a çözülmemiş CSS değişkeni yazmaz (canvasFont)", () => {
    expect(POP_FONT).toContain("var(--font-nunito)");
    const { ctx, fonts } = fakeContext2d();
    const fx = createGameJuice();
    fx.popScore(10, 10, "+10");
    fx.draw(ctx, 100, 100);
    expect(fonts.length).toBeGreaterThan(0);
    for (const f of fonts) {
      expect(f).not.toContain("var(");
      expect(f.startsWith("bold 18px ")).toBe(true);
    }
  });
});
