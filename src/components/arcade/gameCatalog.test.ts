import { describe, expect, it } from "vitest";
import { isValidElement } from "react";
import { ACTIVITY_MAP } from "@/activities/registry";
import { ExplorePanel } from "@/activities/shared/ExplorePanel";
import { CABINETS } from "@/lib/arcade";
import { gameMatches, searchName, visibleGames } from "./gameCatalog";

describe("tüm oyunlar", () => {
  it("çalışan tüm oyunları birer kez listeler ve kabin sırasını korur", () => {
    const playable = Object.entries(ACTIVITY_MAP).filter(([, create]) => {
      const element = create();
      return isValidElement(element) && element.type !== ExplorePanel;
    }).map(([slug]) => slug);
    const all = visibleGames(true, false);
    expect(all.map(game => game.slug).sort()).toEqual(playable.sort());
    expect(all.filter(game => game.cabinet).map(game => game.slug)).toEqual(CABINETS.map(game => game.slug));
  });

  it("çocuk haritasının görünürlük ve baba ile ayarlarını uygular", () => {
    expect(visibleGames(false, false).some(game => game.info.world === "baba" || game.info.hidden)).toBe(false);
    expect(visibleGames(false, true).some(game => game.info.world === "baba")).toBe(true);
    expect(visibleGames(false, true).some(game => game.info.hidden)).toBe(false);
  });

  it("Türkçe ve aksansız yazımları aynı başlıkta bulur", () => {
    const all = visibleGames(true, false);
    const find = (value: string) => all.filter(game => gameMatches(game, "all", searchName(value))).map(game => game.slug);
    expect(find("  GÖK ADALARI ")).toEqual(["gok-adalari"]);
    expect(find("gok adalari")).toEqual(["gok-adalari"]);
    expect(find(" SERIT YARISI ")).toEqual(["serit-yarisi"]);
    expect(all.filter(game => gameMatches(game, "classic", "tetris")).map(game => game.slug)).toEqual(["tetris"]);
    expect(all.filter(game => gameMatches(game, "learn", "tetris"))).toHaveLength(0);
    expect(all.filter(game => gameMatches(game, "learn", "sayma oyunu")).map(game => game.slug)).toEqual(["sayma-oyunu"]);
  });
});
