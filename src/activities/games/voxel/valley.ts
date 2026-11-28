export const SIZE = 7;
export type Cell = {
  h: number;
  cap: "grass" | "sand" | "ore" | "rock" | "tree" | "bridge";
};
export type Valley = {
  level: number;
  cells: Cell[];
  pilot: number;
  pack: number;
  crystals: number;
  moves: number;
  won: boolean;
};
export type Tool = "walk" | "dig" | "build";
export const portal = 12;
const home = 29;
export function valley(level: number): Valley {
  const cells: Cell[] = Array.from({ length: SIZE * SIZE }, (_, id) => {
    const x = id % SIZE,
      y = Math.floor(id / SIZE);
    if (x === 3 || (x === 0 && y < 2) || (x === 6 && y > 4))
      return { h: 0, cap: "sand" };
    const n = (id * 13 + level * 5) % 23;
    return {
      h: n < 5 ? 2 : 1,
      cap: n < 4 ? "tree" : n < 8 ? "rock" : y === 6 ? "sand" : "grass",
    };
  });
  cells[home] = { h: 1, cap: "grass" };
  cells[portal] = { h: 1, cap: "grass" };
  for (const id of [level % 2 ? 15 : 37, level % 2 ? 19 : 32])
    cells[id] = { h: 2, cap: "ore" };
  return {
    cells,
    level,
    pilot: home,
    pack: 0,
    crystals: 0,
    moves: 0,
    won: false,
  };
}
export function validSave(value: unknown): value is Valley {
  if (!value || typeof value !== "object") return false;
  const s = value as Valley;
  return (
    Number.isSafeInteger(s.level) &&
    s.level > 0 &&
    Array.isArray(s.cells) &&
    s.cells.length === SIZE * SIZE &&
    s.cells.every(
      (c) =>
        c &&
        Number.isInteger(c.h) &&
        c.h >= 0 &&
        c.h <= 4 &&
        ["grass", "sand", "ore", "rock", "tree", "bridge"].includes(c.cap),
    ) &&
    Number.isInteger(s.pilot) &&
    s.pilot >= 0 &&
    s.pilot < s.cells.length &&
    s.cells[s.pilot].h > 0 &&
    Number.isInteger(s.pack) &&
    s.pack >= 0 &&
    Number.isInteger(s.crystals) &&
    s.crystals >= 0 &&
    s.crystals <= 2 &&
    Number.isSafeInteger(s.moves) &&
    s.moves >= 0 &&
    typeof s.won === "boolean"
  );
}
function neighbors(i: number) {
  return [i - 1, i + 1, i - SIZE, i + SIZE].filter(
    (j) => j >= 0 && j < SIZE * SIZE && Math.abs((i % SIZE) - (j % SIZE)) <= 1,
  );
}
function reachable(s: Valley) {
  const seen = new Map([[s.pilot, s.pilot]]),
    queue = [s.pilot];
  for (let i = 0; i < queue.length; i++)
    for (const j of neighbors(queue[i])) {
      if (
        !seen.has(j) &&
        s.cells[j].h > 0 &&
        Math.abs(s.cells[j].h - s.cells[queue[i]].h) <= 1
      ) {
        seen.set(j, queue[i]);
        queue.push(j);
      }
    }
  return seen;
}
export function walkingRoute(world: Valley, destination: number): number[] {
  const parent = reachable(world);
  if (!parent.has(destination)) return [];
  const route = [destination];
  while (route[route.length - 1] !== world.pilot) {
    route.push(parent.get(route[route.length - 1])!);
  }
  return route.reverse();
}

export function act(
  s: Valley,
  tool: Tool,
  id: number,
): { world: Valley; say: string } {
  if (s.won || !Number.isInteger(id) || id < 0 || id >= s.cells.length)
    return { world: s, say: "" };
  const c = s.cells[id],
    seen = reachable(s);
  const same = (say: string) => ({ world: s, say });
  if (tool === "walk") {
    if (!seen.has(id))
      return same("Oraya yol yok. Kazdığın bloklarla suya köprü kur.");
    if (id === portal && s.crystals === 2)
      return {
        world: { ...s, pilot: id, moves: s.moves + 1, won: true },
        say: "İki kristal feneri yaktı. Yeni vadi açıldı.",
      };
    return {
      world: { ...s, pilot: id, moves: s.moves + 1 },
      say: id === portal ? "Fener iki kristal bekliyor." : "",
    };
  }
  // The flood fill visits closest working positions first.
  const adjacent = neighbors(id);
  const workFrom = Array.from(seen.keys()).find(
    (j) => adjacent.includes(j) && s.cells[j].h + 1 >= c.h,
  );
  if (workFrom === undefined) return same("Önce oraya bir yol aç.");
  if (id === portal) return same("Fener burada. Başka bir kare seç.");
  if (tool === "dig" && c.h === 0)
    return same("Suya blok koyarak bir köprü yapabilirsin.");
  if (tool === "build" && (c.h === 4 || c.cap === "ore"))
    return same(
      c.cap === "ore" ? "Önce mavi kristali kaz." : "Bu kule yeterince yüksek.",
    );
  if (tool === "build" && !s.pack)
    return same("Çantana blok almak için önce kaz.");
  const ore = tool === "dig" && c.cap === "ore",
    cells = s.cells.slice(),
    dig = tool === "dig";
  const harvest = c.cap === "tree" ? 2 : 1;
  const bridge = !dig && c.h === 0;
  cells[id] = { h: c.h + (dig ? -1 : 1), cap: bridge ? "bridge" : "rock" };
  return {
    world: {
      ...s,
      cells,
      pilot: workFrom,
      pack: s.pack + (dig ? harvest : -1),
      moves: s.moves + 1,
      crystals: s.crystals + Number(ore),
    },
    say: ore
      ? s.crystals === 1
        ? "İki kristal tamam. Yürü ile fenere dokun."
        : "Bir kristal daha bul."
      : bridge
        ? "Köprü ayağı hazır. Üstünden yürüyebilirsin."
        : dig && harvest === 2
          ? "Ağaçtan iki yapı bloğu aldın."
          : "",
  };
}
