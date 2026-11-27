import { cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { freshControls, readSkyInput, SkyActionPad, useSkyKeyboard } from "../controls";

afterEach(cleanup);

const step = 1 / 60;

describe("Gök Adaları kumandası", () => {
  it("iki kare arasındaki Be → A sırasını korur; tuş tekrarı ikinci vuruş sayılmaz", () => {
    const input = { current: freshControls() };
    const { rerender } = renderHook(({ active }) => useSkyKeyboard(input, active), {
      initialProps: { active: true },
    });
    fireEvent.keyDown(window, { code: "KeyB" });
    fireEvent.keyDown(window, { code: "KeyB", repeat: true });
    fireEvent.keyDown(window, { code: "KeyA" });
    fireEvent.keyDown(window, { code: "ArrowUp" });
    expect(readSkyInput(input.current, step)).toMatchObject({ punch: true, jump: false, forward: 1 });
    expect(readSkyInput(input.current, step)).toMatchObject({ punch: false, jump: true, jumpHeld: true, right: 0 });
    fireEvent.keyDown(window, { code: "Space" });
    fireEvent.keyUp(window, { code: "KeyA" });
    expect(readSkyInput(input.current, step).jumpHeld).toBe(true);
    rerender({ active: false });
    fireEvent.keyDown(window, { code: "KeyA" });
    expect(readSkyInput(input.current, step)).toMatchObject({ jumpHeld: false, jump: false, forward: 0 });
  });

  it("iki parmakla A basılıyken Be'yi okur; iptal, odak kaybı ve yeni bölüm eski basışları bırakır", () => {
    const input = { current: freshControls() };
    renderHook(() => useSkyKeyboard(input, true));
    render(<SkyActionPad input={input} canBuild />);
    const jump = screen.getByRole("button", { name: "Zıpla" });
    const punch = screen.getByRole("button", { name: "Vur" });
    const pad = jump.parentElement!;
    pad.setPointerCapture = vi.fn();
    fireEvent.pointerDown(jump, { pointerId: 1, button: 0 });
    fireEvent.pointerDown(punch, { pointerId: 2, button: 0 });
    fireEvent.pointerUp(pad, { pointerId: 2 });
    expect(readSkyInput(input.current, step)).toMatchObject({ jump: true, jumpHeld: true });
    expect(readSkyInput(input.current, step)).toMatchObject({ punch: true, jumpHeld: true });
    fireEvent.lostPointerCapture(pad, { pointerId: 1 });
    expect(readSkyInput(input.current, step).jumpHeld).toBe(false);
    fireEvent.pointerDown(jump, { pointerId: 3, button: 0 });
    fireEvent.blur(window);
    expect(readSkyInput(input.current, step)).toMatchObject({ jump: false, jumpHeld: false });
    expect(jump.dataset.pressed).toBeUndefined();
    fireEvent.focus(window);
    input.current = freshControls();
    fireEvent.keyDown(window, { code: "KeyB" });
    expect(readSkyInput(input.current, step).punch).toBe(true);
  });

  it("standart oyun kolunda iki çubuğu, tutuşu ve tek dokunmalık A, Be, kur hareketlerini ayırır", () => {
    const pad = { connected: true, mapping: "standard", index: 0, axes: [1, -1, 0.68],
      buttons: [{ pressed: false }, { pressed: false }, { pressed: false }] };
    const previous = Object.getOwnPropertyDescriptor(navigator, "getGamepads");
    Object.defineProperty(navigator, "getGamepads", { configurable: true, value: () => [pad] });
    try {
      const c = freshControls();
      expect(readSkyInput(c, step)).toMatchObject({ right: 1, forward: 1, jump: false });
      expect(c.yaw).toBeGreaterThan(0);
      pad.buttons[0].pressed = true;
      expect(readSkyInput(c, step)).toMatchObject({ jump: true, jumpHeld: true });
      expect(readSkyInput(c, step)).toMatchObject({ jump: false, jumpHeld: true });
      pad.buttons[1].pressed = pad.buttons[2].pressed = true;
      expect(readSkyInput(c, step).punch).toBe(true);
      expect(readSkyInput(c, step).build).toBe(true);
      pad.connected = false;
      expect(readSkyInput(c, step)).toMatchObject({ jumpHeld: false, forward: 0 });
      pad.connected = true;
      expect(readSkyInput(c, step)).toMatchObject({ jumpHeld: false, jump: false, punch: false, build: false });
    } finally {
      if (previous) Object.defineProperty(navigator, "getGamepads", previous);
      else Reflect.deleteProperty(navigator, "getGamepads");
    }
  });
});
