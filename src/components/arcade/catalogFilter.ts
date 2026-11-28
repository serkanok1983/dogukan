import { KEYS, readRaw, writeRaw } from "@/lib/storage";
import { GAME_FILTERS, type GameFilter } from "./gameCatalog";

const listeners = new Set<() => void>();
let selection: GameFilter | undefined;

export function readFilter(): GameFilter {
  if (!selection) {
    const saved = readRaw(KEYS.arcadeFilter, "session");
    selection = GAME_FILTERS.find(item => item.id === saved)?.id ?? "all";
  }
  return selection;
}

export function subscribeFilter(notify: () => void) {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

export function setFilter(filter: GameFilter) {
  selection = filter;
  writeRaw(KEYS.arcadeFilter, filter, "session");
  listeners.forEach(notify => notify());
}
