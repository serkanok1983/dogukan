import { CABINETS } from "@/lib/arcade";
import { MENU } from "@/lib/menu";
import { getActivityInfo } from "@/lib/worlds";

export const GAME_FILTERS = [
  { id: "all", label: "Hepsi", icon: "✦" },
  { id: "cabinet", label: "Atari", icon: "🕹️" },
  { id: "classic", label: "Klasikler", icon: "👾" },
  { id: "learn", label: "Öğren", icon: "🧩" },
  { id: "family", label: "Baba ile", icon: "👨‍👦" },
] as const;

export type GameFilter = (typeof GAME_FILTERS)[number]["id"];

// These two registered activities display collections of illustrated fact cards.
const explorePanels = new Set(["gezegenler", "hayvanlar"]);
const cabinets = new Map(CABINETS.map((cabinet, index) => [cabinet.slug, { ...cabinet, index }]));

export function searchName(value: string) {
  return value.toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("ı", "i").trim();
}

const activities = MENU.flatMap(category =>
  category.items.flatMap(item => {
    const info = getActivityInfo(item.slug);
    if (!info) return [];
    const cabinet = cabinets.get(item.slug);
    const group = cabinet ? "cabinet" : explorePanels.has(item.slug) ? "explore" : info.kind === "arcade" ? "classic" : "learn";
    return [{
      ...item,
      group,
      info,
      cabinet,
      nameForSearch: searchName(item.label + " " + item.slug.replaceAll("-", " ")),
    }];
  }),
).sort((a, b) =>
  (a.cabinet?.index ?? CABINETS.length) - (b.cabinet?.index ?? CABINETS.length) ||
  a.label.localeCompare(b.label, "tr"),
);
export type CatalogGame = (typeof activities)[number];
export const games = activities.filter(game => game.group !== "explore");

export function visibleActivities(father: boolean, familyEnabled: boolean) {
  return activities.filter(game =>
    (father || !game.info.hidden) &&
    (game.info.world !== "baba" || father || familyEnabled),
  );
}

export function visibleGames(father: boolean, familyEnabled: boolean) {
  return visibleActivities(father, familyEnabled).filter(game => game.group !== "explore");
}

export function gameMatches(game: CatalogGame, filter: GameFilter, normalizedSearch: string) {
  return (filter === "all" || filter === game.group || (filter === "family" && game.info.world === "baba"))
    && game.nameForSearch.includes(normalizedSearch);
}
