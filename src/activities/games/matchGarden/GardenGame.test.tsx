import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { loginAs } from "@/lib/auth";
import { getScores } from "@/lib/leaderboard";
import { onEvent } from "@/lib/progress/events";
import { _resetProgressForTests } from "@/lib/progress/store";
import type { Progress } from "@/lib/progress/types";
import { gardenKey, progressKey, readJSON, writeJSON } from "@/lib/storage";
import { stubCanvasAndFrames } from "../__tests__/canvasStub";
import { playActionCue } from "../actionAudio";
import GardenGame from "./GardenGame";
import { newGarden, type Garden } from "./garden";

vi.mock("@/lib/firebaseConfig", () => ({ isFirebaseConfigured: () => false }));
vi.mock("../actionAudio", () => ({ playActionCue: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  _resetProgressForTests();
});

it.each(["won", "lost"] as const)(
  "son %s hamlesini animasyondan önce yerelde bir kez kaydeder; dönüşte tekrar ödül vermez",
  async (expected) => {
    stubCanvasAndFrames();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    loginAs("dogukan");
    const game = newGarden();
    game.moves = 1;
    if (expected === "won") game.targets[0] = 1;
    const key = gardenKey("dogukan");
    writeJSON(key, game);
    const finish = vi.fn(),
      complete = vi.fn();
    const offEnd = onEvent("run_end", finish);
    const offLevel = onEvent("level_complete", complete);
    try {
      const screen = render(<GardenGame />);
      const board = screen.getByRole("application");
      // Select the red tile beneath the opening four and swap it upwards.
      for (const key of [
        "ArrowRight",
        "ArrowRight",
        "ArrowRight",
        "ArrowRight",
        "ArrowDown",
        "ArrowDown",
      ]) {
        fireEvent.keyDown(board, { key });
      }
      fireEvent.keyDown(board, { key: "ArrowUp", shiftKey: true });

      // No animation frame has elapsed and no timeout/pagehide has flushed the store.
      const saved = readJSON<Garden | null>(key, null)!;
      expect(saved.status).toBe(expected);
      expect(getScores("dogukan")["royal-match"]).toBe(saved.score);
      const stats = readJSON<Progress | null>(progressKey("dogukan"), null)
        ?.activities["royal-match"];
      expect(stats).toMatchObject({ best: saved.score, plays: 1 });
      if (expected === "won") expect(stats?.bestLevel).toBe(1);
      expect(playActionCue).not.toHaveBeenCalledWith("jackpot");
      screen.unmount();

      await act(async () => {
        render(<GardenGame />);
      });
      expect(finish).toHaveBeenCalledTimes(1);
      expect(complete).toHaveBeenCalledTimes(expected === "won" ? 1 : 0);
      expect(playActionCue).not.toHaveBeenCalledWith("jackpot");
    } finally {
      offEnd();
      offLevel();
    }
  },
);
