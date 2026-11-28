import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GameTouchBar,
  TOUCH_LAYOUT_IDS,
  touchLayoutZones,
} from "@/components/GameTouchBar";

describe("GameTouchBar", () => {
  afterEach(cleanup);
  it("eski düzen anahtarları korunur", () => {
    expect([...TOUCH_LAYOUT_IDS].sort()).toEqual(
      [
        "asteroids",
        "breakout",
        "dovus-arenasi",
        "flappy-bird",
        "pinball",
        "klasik-yon",
        "klasik-atis",
        "pong",
        "snake",
        "super-ayi",
        "kosu-macera",
        "tetris",
      ].sort(),
    );
  });

  it("her düzen en fazla iki başparmak kümesi kullanır", () => {
    for (const id of TOUCH_LAYOUT_IDS) {
      const zones = touchLayoutZones(id);
      expect(zones.length).toBeGreaterThan(0);
      expect(zones.length).toBeLessThanOrEqual(2);
      if (zones.includes("full")) expect(zones).toEqual(["full"]);
    }
  });

  it("korunan sınıfları taşır ve basılınca tuş olayı üretir", () => {
    const { container } = render(<GameTouchBar gameId="super-ayi" />);
    const bar = container.querySelector(".game-touch-bar.is-visible");
    expect(bar).not.toBeNull();
    expect(container.querySelector(".gf-zone-left")?.children.length).toBe(2);
    expect(container.querySelector(".gf-zone-right")?.children.length).toBe(2);
    expect(container.querySelector("button.touch-fire")).not.toBeNull();

    const seen: string[] = [];
    const onKey = (e: KeyboardEvent) => seen.push(`${e.type}:${e.code}`);
    document.addEventListener("keydown", onKey);
    document.addEventListener("keyup", onKey);
    const jump = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Zıpla"]',
    )!;
    jump.setPointerCapture = vi.fn();
    fireEvent.pointerDown(jump, { pointerId: 1 });
    fireEvent.pointerUp(jump, { pointerId: 1 });
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("keyup", onKey);
    expect(seen).toEqual(["keydown:ArrowUp", "keyup:ArrowUp"]);
  });

  it("bilinmeyen oyun için hiçbir şey çizmez", () => {
    const { container } = render(<GameTouchBar gameId="yok" />);
    expect(container.innerHTML).toBe("");
  });

  it("yön parmağı kayarken ikinci parmağın yumruğu basılı kalır, son temas bitince tuş tek kez bırakılır", () => {
    const view = render(<GameTouchBar gameId="super-ayi" />);
    const left = view.getByRole("button", { name: "Sola git" });
    const right = view.getByRole("button", { name: "Sağa git" });
    const punch = view.getByRole("button", { name: "Yumruk" });
    const events: string[] = [];
    const listener = (e: KeyboardEvent) => events.push(e.type + ":" + e.code);
    const target = Object.getOwnPropertyDescriptor(
      document,
      "elementFromPoint",
    );
    Object.defineProperty(document, "elementFromPoint", {
      configurable: true,
      value: () => right.firstChild,
    });
    document.addEventListener("keydown", listener);
    document.addEventListener("keyup", listener);
    try {
      fireEvent.pointerDown(left, { pointerId: 41 });
      fireEvent.pointerDown(punch, { pointerId: 42 });
      fireEvent.pointerMove(left, { pointerId: 41 });
      expect(left.hasAttribute("data-held")).toBe(false);
      expect(punch.hasAttribute("data-held")).toBe(true);
      expect(right.hasAttribute("data-held")).toBe(true);
      fireEvent.pointerDown(right, { pointerId: 43 });
      fireEvent.pointerCancel(left, { pointerId: 41 });
      fireEvent.lostPointerCapture(left, { pointerId: 41 });
      expect(right.hasAttribute("data-held")).toBe(true);
      fireEvent.pointerUp(right, { pointerId: 43 });
      view.unmount();
      expect(events).toEqual([
        "keydown:ArrowLeft",
        "keydown:Shift",
        "keyup:ArrowLeft",
        "keydown:ArrowRight",
        "keyup:ArrowRight",
        "keyup:Shift",
      ]);
    } finally {
      document.removeEventListener("keydown", listener);
      document.removeEventListener("keyup", listener);
      if (target) Object.defineProperty(document, "elementFromPoint", target);
      else Reflect.deleteProperty(document, "elementFromPoint");
    }
  });

  it("Tetris yön tuşu basılı tutulduğunda tekrarlar, odak kaybı tekrarı durdurur", () => {
    vi.useFakeTimers();
    const view = render(<GameTouchBar gameId="tetris" />);
    const left = view.getByRole("button", { name: "Sola kaydır" });
    const events: string[] = [];
    const listener = (e: KeyboardEvent) => events.push(e.type + ":" + e.code);
    document.addEventListener("keydown", listener);
    document.addEventListener("keyup", listener);
    try {
      fireEvent.pointerDown(left, { pointerId: 7 });
      vi.advanceTimersByTime(390);
      fireEvent.blur(window);
      vi.advanceTimersByTime(1000);
      expect(events).toEqual([
        "keydown:ArrowLeft",
        "keydown:ArrowLeft",
        "keydown:ArrowLeft",
        "keyup:ArrowLeft",
      ]);
      fireEvent.keyDown(left, { key: "Enter" });
      fireEvent.keyUp(left, { key: "Enter" });
      expect(events.slice(-2)).toEqual([
        "keydown:ArrowLeft",
        "keyup:ArrowLeft",
      ]);
    } finally {
      document.removeEventListener("keydown", listener);
      document.removeEventListener("keyup", listener);
      vi.useRealTimers();
    }
  });
});
