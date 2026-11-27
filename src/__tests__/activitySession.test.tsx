import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ActivityClient } from "@/app/aktivite/[slug]/ActivityClient";
import { loadCheckpoint, saveCheckpoint } from "@/activities/games/sky/checkpoint";
import { createWorld, STAGES } from "@/activities/games/sky/world";
import { getActivityLearning } from "@/lib/activityLearning";
import { loginAs, type PlayerId } from "@/lib/auth";
import { onEvent } from "@/lib/progress/events";
import { _resetProgressForTests } from "@/lib/progress/store";
import { _resetClockForTests, getWellbeingSnapshot, notifyNaturalPause } from "@/lib/sessionClock";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/activities/registry", async () => {
  const { SkyIslands } = await import("@/activities/games/sky/SkyIslands");
  return { ACTIVITY_MAP: { "gok-adalari": SkyIslands } };
});
vi.mock("@/activities/games/sky/render", () => ({
  createSkyRenderer: () => ({ draw() {}, dispose() {} }),
}));

const activity = <ActivityClient slug="gok-adalari" title="Gök Adaları" learning={getActivityLearning("gok-adalari")} />;

afterEach(() => {
  cleanup();
  _resetClockForTests();
  _resetProgressForTests();
  vi.useRealTimers();
});

it("sunucu çıktısında Gök Adaları'nın başlangıç kartı görünür", () => {
  const html = renderToString(activity);
  expect(html).toContain("gf-start-card");
  expect(html).toContain("Gök Adaları");
  expect(html).toContain("Başla");
});

it("gece açık oyunda babaya geçilince başlangıç kartı ve kayıt oyuncuyla birlikte değişir", () => {
  vi.useFakeTimers();
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.setSystemTime(new Date("2026-11-02T10:00:00+03:00"));
  const child = createWorld();
  child.collected[0] = true;
  saveCheckpoint("dogukan", child);
  saveCheckpoint("serkan", createWorld(1));
  loginAs("dogukan");
  const opens: PlayerId[] = [];
  const stop = onEvent("activity_open", (_, progress) => opens.push(progress.player));
  try {
    render(<StrictMode>{activity}</StrictMode>);
    expect(screen.queryByRole("button", { name: "Bölüm seç" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Başla" }));
    expect(screen.getByText("Çam Koyu")).toBeTruthy();
    expect(screen.getByLabelText("1 kristal")).toBeTruthy();
    act(() => {
      vi.setSystemTime(new Date("2026-11-02T22:00:00+03:00"));
      notifyNaturalPause("card_end");
    });
    expect(getWellbeingSnapshot().overlay).toBe("night");
    act(() => loginAs("serkan"));
    expect(getWellbeingSnapshot().arcadeOpen).toBe(true);
    expect(screen.queryByText("Çam Koyu")).toBeNull();
    expect(screen.getByRole("button", { name: "Bölüm seç" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Başla" }));
    expect(screen.getByText("Bakır Kanyon")).toBeTruthy();
    expect(screen.getByLabelText("0 kristal")).toBeTruthy();
    fireEvent.keyDown(window, { code: "ArrowUp" });
    act(() => vi.advanceTimersByTime(900));
    fireEvent.keyUp(window, { code: "ArrowUp" });
    expect(loadCheckpoint("serkan").collected[0]).toBe(true);
    expect(loadCheckpoint("dogukan").stageIndex).toBe(0);
    expect(loadCheckpoint("dogukan").collected).toEqual(child.collected);
    expect(opens).toEqual(["dogukan", "serkan"]);
  } finally {
    stop();
    vi.unstubAllGlobals();
  }
});

it("baba kaydını koruyarak her adayı açabilir ve duraklatınca aynı adayı yeniden seçebilir", async () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  loginAs("serkan");
  const saved = createWorld(1);
  saved.collected[0] = true;
  saveCheckpoint("serkan", saved);
  saveCheckpoint("dogukan", createWorld(2));
  const runStarted = vi.fn();
  const unsubscribe = onEvent("run_start", runStarted);
  try {
    render(activity);
    fireEvent.click(screen.getByRole("button", { name: "Bölüm seç" }));
    const picker = await screen.findByRole("dialog", { name: "Bölüm seç" });
    for (const { name } of STAGES) expect(within(picker).getByRole("button", { name })).toBeTruthy();
    vi.useFakeTimers();
    fireEvent.click(within(picker).getByRole("button", { name: "Yıldız Limanı" }));
    expect(screen.getByText("Yıldız Limanı")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Durdur" }));
    fireEvent.click(screen.getByRole("button", { name: "Bölüm seç" }));
    fireEvent.click(screen.getByRole("button", { name: "Çam Koyu" }));
    expect(screen.queryByRole("dialog", { name: "Oyun durdu" })).toBeNull();
    expect(screen.getByText("Çam Koyu")).toBeTruthy();
    fireEvent.keyDown(window, { code: "ArrowUp" });
    act(() => vi.advanceTimersByTime(900));
    fireEvent.keyUp(window, { code: "ArrowUp" });
    expect(screen.getByLabelText("1 kristal")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Durdur" }));
    fireEvent.click(screen.getByRole("button", { name: "Bölüm seç" }));
    fireEvent.click(screen.getByRole("button", { name: "Çam Koyu" }));
    expect(screen.getByLabelText("0 kristal")).toBeTruthy();
    expect(runStarted).not.toHaveBeenCalled();
    expect(loadCheckpoint("serkan")).toMatchObject({ stageIndex: 1, collected: saved.collected });
    expect(loadCheckpoint("dogukan").stageIndex).toBe(2);
  } finally {
    unsubscribe();
    vi.unstubAllGlobals();
  }
});
