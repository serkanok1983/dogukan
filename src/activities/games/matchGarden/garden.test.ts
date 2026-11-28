import { describe, expect, it } from "vitest";
import {
  LANTERN,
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
    const pair = gardenHint(state.board, state.targets, state.moss, state.ice);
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
  it("feneri kaydırmak hamle harcamaz, bitişik eşleşme ışığını yakıp boşalan kareyi doldurur", () => {
    const state = newGarden(5);
    expect(playGarden(state, 14, 15).state).toBe(state);
    const turn = playGarden(state, 15, 9);
    const first = turn.waves[0];
    expect(first.lit).toContain(14);
    expect(first.cleared).not.toContain(14);
    expect(first.after[14]).toBeGreaterThanOrEqual(0);
    expect(first.after[26]).toBe(LANTERN);
    expect(state.board[14]).toBe(LANTERN);
    expect(restoreGarden(turn.state)).toEqual(turn.state);
  });
  it("buzlu taş sabit durur, kendi eşleşmesi buzu eritir ve diğer buzun altına taş yağar", () => {
    const state = newGarden(6);
    expect(playGarden(state, 8, 9).state).toBe(state);
    const first = playGarden(state, 15, 9).waves[0];
    expect(first.melted.sort()).toEqual([10, 8].sort());
    for (const i of [19, 22]) {
      expect(first.iceAfter).toContain(i);
      expect(first.after[i]).toBe(state.board[i]);
      expect(first.fall[i]).toBe(0);
    }
    // A rocket aimed below the frozen stones must refill from this segment.
    state.board[25] += 5;
    const across = playGarden(state, 25, 26).waves[0];
    expect(across.after[19]).toBe(state.board[19]);
    expect(across.fall[25]).toBe(1);
    expect(across.iceAfter).toContain(19);
    state.board[24] += 5;
    const thaw = playGarden(state, 24, 18).waves[0];
    expect(thaw.melted).toEqual(expect.arrayContaining([19, 22]));
  });
  it("roket kapalı fenerlerin üzerinden geçer ve bir fener zincirde yalnız bir kez puan getirir", () => {
    const state = newGarden(5);
    for (const i of [13, 14, 15]) state.board[i] = LANTERN;
    state.board[6] += 5;
    const turn = playGarden(state, 6, 12);
    expect(turn.waves[0].lit).toEqual(expect.arrayContaining([13, 14, 15]));
    const lit = turn.waves.flatMap((wave) => wave.lit);
    expect(new Set(lit).size).toBe(lit.length);
    const waveScore = turn.waves.reduce(
      (sum, w, index) =>
        sum +
        (index + 1) * 10 * w.cleared.length +
        25 * w.blasted.length +
        35 * w.lit.length,
      0,
    );
    expect(turn.state.score).toBe(
      waveScore + (turn.state.status === "won" ? turn.state.moves * 15 : 0),
    );
  });
  it("son hamlede taş hedefleri tamamlansa bile kalan engel hedefi oyunu belirler", () => {
    const state = newGarden(6);
    state.moves = 1;
    state.targets.fill(0);
    const end = playGarden(state, 15, 9).state;
    expect(end.ice.length).toBeGreaterThan(0);
    expect(end.status).toBe("lost");
    expect(restoreGarden(end)).toEqual(end);
    expect(nextGarden(end).ice).toEqual(gardenPlan(6).ice);
  });
  it("eski onuncu bölümdeki tüm taşları ve sayacı sürdürür, onarım sonrası ilk gece bahçesini açar", () => {
    const old = {
      version: 1,
      level: 10,
      best: 560,
      score: 40,
      moves: 16,
      board: [
        -1, 0, 2, 0, 0, -1, 4, 3, 2, 6, 4, 4, 4, 2, 0, 2, 1, 2, 2, 0, 1, 3, 3,
        1, 0, 1, 3, 3, 1, 1, -1, 4, 0, 1, 2, -1,
      ],
      targets: [0, 0, 0, 8, 0],
      moss: [20, 21, 26],
      rng: 413042024,
      status: "play",
    };
    const migrated = restoreGarden(old);
    expect(migrated).toEqual({
      ...old,
      version: 2,
      expansionStart: 11,
      ice: [],
    });
    expect(restoreGarden(migrated)).toEqual(migrated);
    expect(gardenPlan(migrated.level, migrated.expansionStart).repair).toBe(
      "Gül kemeri",
    );
    const next = nextGarden(playHints(migrated));
    expect(next.level).toBe(11);
    expect(gardenPlan(next.level, next.expansionStart).repair).toBe(
      "Fener yolu",
    );
    expect(next.board).toContain(LANTERN);
  });
  it.each([42, 0xa32e2, 0x76f98342])(
    "Ay Işığı Avlusu'nun dört yapısını sırayla onarır (tohum %s)",
    (seed) => {
      let game = newGarden(5, seed);
      for (const title of [
        "Fener yolu",
        "Buzlu şadırvan",
        "Nilüfer köprüsü",
        "Yıldız kulesi",
      ]) {
        expect(gardenPlan(game.level, game.expansionStart).repair).toBe(title);
        const won = playHints(game);
        expect(won.status).toBe("won");
        expect(won.ice).toHaveLength(0);
        expect(won.board).not.toContain(LANTERN);
        game = nextGarden(restoreGarden(won));
      }
      expect(game.level).toBe(9);
    },
  );
});
