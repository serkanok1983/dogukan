import { describe, expect, it } from "vitest";
import {
  gardenHint,
  gardenPlan,
  newGarden,
  nextGarden,
  playGarden,
  power,
  restoreGarden,
  SIDE,
  type Garden,
} from "./garden";

function playHints(game: Garden) {
  let state = game;
  while (state.status === "play") {
    const pair = gardenHint(state.board, state.targets, state.moss);
    expect(pair).toBeTruthy();
    state = playGarden(state, ...pair!).state;
  }
  return state;
}

describe("Saray Bahçesi", () => {
  it("dolu başlangıçta kaydırınca roket üretir; kale taşları ve hamle sayısı geri döner", () => {
    const first = newGarden();
    const wrong = playGarden(first, 0, 35);
    expect(wrong.state).toBe(first);
    const trial = playGarden(first, 0, 1);
    expect(trial.state).toBe(first);
    expect(trial.swapped[0]).toBe(first.board[1]);
    const turn = playGarden(first, 15, 9);
    expect(turn.state.moves).toBe(first.moves - 1);
    expect(turn.waves[0].made).toContain(9);
    expect(turn.state.board.some((t) => power(t) > 0)).toBe(true);
    expect(restoreGarden(turn.state)).toEqual(turn.state);
    expect(restoreGarden(first)).toEqual(first);
  });
  it("özel taş eşleşme olmadan komşusuyla tetiklenir, ikinci roketi patlatır ve puan getirir", () => {
    const state = newGarden(2);
    state.board[20] = 5 + state.board[20];
    state.board[22] = 10 + state.board[22];
    const turn = playGarden(state, 20, 21);
    expect(turn.waves[0].blasted).toEqual(expect.arrayContaining([21, 22]));
    expect(turn.waves[0].cleared).toEqual(
      expect.arrayContaining([18, 20, 21, 22, 23, 4, 34]),
    );
    expect(turn.state.moss).not.toContain(20);
    expect(turn.state.score).toBeGreaterThan(100);
  });
  it("beşli ile bir çiçek bombası yapar, adacıklar arasında taş düşürmez", () => {
    const state = newGarden(3);
    state.board[6] = state.board[7];
    const turn = playGarden(state, 15, 9);
    expect(turn.waves[0].made).toContain(9);
    expect(turn.waves[0].after.some((n) => power(n) === 3)).toBe(true);
    for (const wave of turn.waves)
      for (const h of gardenPlan(3).holes) expect(wave.after[h]).toBe(-1);
    expect(turn.state.moves).toBe(state.moves - 1);
  });
  it("dört farklı avlu görevini oynar, beşinci bölüme çıkar ve kayıt aynı yerden devam eder", () => {
    let game = newGarden();
    for (let level = 1; level <= 4; level++) {
      const won = playHints(game);
      expect(won.status, `bölüm ${level}`).toBe("won");
      expect(playGarden(won, 0, 1).state).toBe(won);
      const loaded = restoreGarden(JSON.parse(JSON.stringify(won)));
      expect(loaded).toEqual(won);
      game = nextGarden(loaded);
      expect(game.level).toBe(level + 1);
      expect(game.best).toBeGreaterThan(0);
    }
  });
  it("son hamlede önce hedefi denetler, kaybedilen bölüm yeni bir dizilişten tekrar oynanır", () => {
    const state = newGarden();
    state.moves = 1;
    state.targets = [100, 0, 0, 0, 0];
    const final = playGarden(state, 15, 9).state;
    expect(final.status).toBe("lost");
    expect(nextGarden(final).level).toBe(1);
    expect(nextGarden(final).board).not.toEqual(state.board);
    expect(nextGarden(final).best).toBe(final.best);
  });
  it("eski veya bozuk kayıtta geçerli bahçe seviyesini ve yüksek skoru koruyarak oynanabilir tahta açar", () => {
    const state = newGarden(3);
    state.board[0] = 99;
    state.best = 300;
    const fixed = restoreGarden(state);
    expect(fixed.level).toBe(3);
    expect(fixed.best).toBe(300);
    expect(fixed.board[0]).toBe(-1);
    expect(fixed.board).toHaveLength(SIDE * SIDE);
    expect(restoreGarden({ version: 2 })).toEqual(newGarden());
  });
});
