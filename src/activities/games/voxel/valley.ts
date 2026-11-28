export const SIZE = 7;
type Ground = "grass" | "sand" | "rock";
export type Blueprint = "block" | "bridge" | "stairs" | "workshop" | "crane";
export const plans = {
  block: { name: "Blok", cost: 1, hint: "Bir kareyi bir kat yükselt." },
  bridge: { name: "Köprü", cost: 1, hint: "Suya köprü kur, öteki kıyıya geç." },
  stairs: {
    name: "Merdiven",
    cost: 1,
    hint: "Yüksek kayanın yanına kur, üç kat tırman.",
  },
  workshop: {
    name: "Atölye",
    cost: 2,
    hint: "Yakınında kazdığın her kare ek blok verir.",
  },
  crane: {
    name: "Vinç",
    cost: 3,
    hint: "Koluyla iki kare uzağı kaz ya da inşa et.",
  },
} as const;
export type Cell = {
  h: number;
  cap: Ground | "ore" | "tree" | "quarry" | Exclude<Blueprint, "block">;
  under?: Ground;
};
export type Brick = { x: number; y: number; z: number };
export type TrailPose = {
  y?: number;
  x: number;
  z: number;
  yaw: number;
  pitch: number;
};
export const SUBDIVISIONS = 4;
export const BUILD_HEIGHT = 20;
export type Island = {
  bricks?: Brick[];
  explorer?: TrailPose;
  level: number;
  cells: Cell[];
  pilot: number;
  pack: number;
  crystals: number;
  moves: number;
  won: boolean;
  freeBuild?: boolean;
};
export type Valley = Island & { islands?: Record<string, Island> };

export function sail(world: Valley, level: number): Valley {
  const known = world.islands?.[level];
  if (
    !Number.isSafeInteger(level) ||
    level < 1 ||
    level === world.level ||
    (!known && (!world.won || level !== world.level + 1))
  )
    return world;
  const { islands: archived, ...here } = world;
  const islands: Record<string, Island> = {
    ...archived,
    [world.level]: here.won ? { ...here, freeBuild: true } : here,
  };
  delete islands[level];
  return { ...(known ?? valley(level)), islands };
}

export const shoreName = (level: number) =>
  ["Fener Koyu", "Bakır Kıyısı", "Sis Ormanı"][(level - 1) % 3];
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
  cells[8] = { h: 4, cap: "quarry" };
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

const caps = [
  "grass",
  "sand",
  "ore",
  "rock",
  "tree",
  "quarry",
  "bridge",
  "stairs",
  "workshop",
  "crane",
];
function installed(
  cap: Cell["cap"],
): cap is Exclude<Blueprint, "block" | "bridge"> {
  return cap === "stairs" || cap === "workshop" || cap === "crane";
}
function validIsland(value: unknown): value is Island {
  if (!value || typeof value !== "object") return false;
  const s = value as Valley;
  return (
    (s.bricks === undefined ||
      (Array.isArray(s.bricks) &&
        s.bricks.length <= SIZE * SIZE * SUBDIVISIONS ** 2 * BUILD_HEIGHT &&
        s.bricks.every(
          (b) =>
            b &&
            Number.isInteger(b.x) &&
            b.x >= 0 &&
            b.x < SIZE * SUBDIVISIONS &&
            Number.isInteger(b.z) &&
            b.z >= 0 &&
            b.z < SIZE * SUBDIVISIONS &&
            Number.isInteger(b.y) &&
            b.y >= 0 &&
            b.y < BUILD_HEIGHT,
        ))) &&
    (s.explorer === undefined ||
      (s.explorer &&
        (s.explorer.y === undefined || Number.isFinite(s.explorer.y)) &&
        [s.explorer.x, s.explorer.z, s.explorer.yaw, s.explorer.pitch].every(
          Number.isFinite,
        ))) &&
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
        caps.includes(c.cap) &&
        (!installed(c.cap) ||
          (c.h > 0 && ["grass", "sand", "rock"].includes(c.under ?? ""))),
    ) &&
    Number.isInteger(s.pilot) &&
    s.pilot >= 0 &&
    s.pilot < s.cells.length &&
    s.cells[s.pilot].h > 0 &&
    Number.isSafeInteger(s.pack) &&
    s.pack >= 0 &&
    Number.isInteger(s.crystals) &&
    s.crystals >= 0 &&
    s.crystals <= 2 &&
    Number.isSafeInteger(s.moves) &&
    s.moves >= 0 &&
    typeof s.won === "boolean" &&
    (s.freeBuild === undefined ||
      s.freeBuild === false ||
      (s.freeBuild === true && s.won))
  );
}
export function validSave(value: unknown): value is Valley {
  if (!validIsland(value)) return false;
  const islands = (value as Valley).islands;
  return (
    islands === undefined ||
    (!!islands &&
      typeof islands === "object" &&
      !Array.isArray(islands) &&
      Object.entries(islands).every(
        ([key, site]) =>
          validIsland(site) &&
          String(site.level) === key &&
          site.level !== value.level,
      ))
  );
}
const distance = (a: number, b: number) =>
  Math.abs((a % SIZE) - (b % SIZE)) +
  Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE));
function neighbors(i: number) {
  return [i - 1, i + 1, i - SIZE, i + SIZE].filter(
    (j) => j >= 0 && j < SIZE * SIZE && distance(i, j) === 1,
  );
}
function reachable(s: Valley) {
  const seen = new Map([[s.pilot, s.pilot]]),
    queue = [s.pilot];
  for (let i = 0; i < queue.length; i++) {
    const from = s.cells[queue[i]];
    for (const j of neighbors(queue[i])) {
      const to = s.cells[j];
      if (seen.has(j) || to.h === 0) continue;
      const lower = from.h <= to.h ? from : to;
      if (Math.abs(to.h - from.h) > (lower.cap === "stairs" ? 3 : 1)) continue;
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
  while (route[route.length - 1] !== world.pilot)
    route.push(parent.get(route[route.length - 1])!);
  return route.reverse();
}

function workPosition(s: Valley, seen: Map<number, number>, id: number) {
  for (const j of seen.keys()) {
    if (j === id) continue;
    const worker = s.cells[j];
    if (
      distance(j, id) <= (worker.cap === "crane" ? 2 : 1) &&
      worker.h + (worker.cap === "stairs" || worker.cap === "crane" ? 3 : 1) >=
        s.cells[id].h
    )
      return j;
  }
  return undefined;
}
function siteProblem(s: Valley, id: number, plan: Blueprint): string {
  const c = s.cells[id];
  if (
    s.bricks?.some(
      (b) =>
        Math.floor(b.x / SUBDIVISIONS) +
          SIZE * Math.floor(b.z / SUBDIVISIONS) ===
          id &&
        (plan !== "block" || b.y <= c.h),
    )
  )
    return "Önce buradaki yapı bloklarını sök.";
  if (id === portal) return "Fener burada. Başka bir kare seç.";
  if (c.cap === "ore") return "Önce mavi kristali kaz.";
  if (installed(c.cap)) return "Burada bir yapı var. Kaz ile sökebilirsin.";
  if (plan === "bridge") return c.h === 0 ? "" : "Köprü için su seç.";
  if (c.h === 0) return "Suya köprü kurabilirsin.";
  if (c.cap === "quarry" || c.cap === "tree")
    return "Önce buradaki malzemeyi kaz.";
  if (c.cap === "bridge" && plan !== "block")
    return "Bu yapı için kuru bir kare seç.";
  return plan === "block" && c.h >= 4 ? "Bu blok en yüksek katta." : "";
}
export function buildSites(s: Valley, plan: Blueprint): Set<number> {
  const seen = reachable(s);
  return new Set(
    s.cells.flatMap((_, id) =>
      !siteProblem(s, id, plan) && workPosition(s, seen, id) !== undefined
        ? [id]
        : [],
    ),
  );
}
export function act(
  s: Valley,
  tool: Tool,
  id: number,
  chosen?: Blueprint,
  onFoot = false,
): { world: Valley; say: string } {
  if (
    (s.won && !s.freeBuild) ||
    !Number.isInteger(id) ||
    id < 0 ||
    id >= s.cells.length
  )
    return { world: s, say: "" };
  const c = s.cells[id],
    seen = reachable(s);
  const same = (say: string) => ({ world: s, say });
  if (tool === "walk") {
    if (!seen.has(id))
      return same("Yol yok. Suya köprü, yüksek kayanın yanına merdiven kur.");
    const won = id === portal && s.crystals === 2 && !s.won;
    return {
      world: { ...s, pilot: id, moves: s.moves + 1, won: s.won || won },
      say: won
        ? "İki kristal feneri yaktı. Yeni vadi açıldı."
        : id === portal && !s.won
          ? "Fener iki kristal bekliyor."
          : "",
    };
  }
  if (id === portal) return same("Fener burada. Başka bir kare seç.");
  const plan = chosen ?? (c.h === 0 ? "bridge" : "block");
  if (tool === "build") {
    const problem = siteProblem(s, id, plan);
    if (problem) return same(problem);
    if (!s.freeBuild && s.pack < plans[plan].cost)
      return same(
        `${plans[plan].name} için ${plans[plan].cost} blok gerek. Önce kaz.`,
      );
  } else if (c.h === 0) return same("Suya köprü kurabilirsin.");
  const here = s.cells[s.pilot];
  const workFrom = onFoot
    ? distance(id, s.pilot) <= (here.cap === "crane" ? 4 : 3) &&
      c.h <= here.h + (here.cap === "stairs" || here.cap === "crane" ? 4 : 2)
      ? s.pilot
      : undefined
    : workPosition(s, seen, id);
  if (
    onFoot &&
    id === s.pilot &&
    tool === "dig" &&
    c.h === 1 &&
    !installed(c.cap)
  )
    return same("Bir adım geri çekil, sonra kaz.");
  if (workFrom === undefined)
    return same("Oraya yol aç. Yükseğe merdivenle, uzağa vinçle ulaş.");
  const cells = s.cells.slice();
  const next = { ...s, cells, pilot: workFrom, moves: s.moves + 1 };
  if (tool === "build") {
    if (plan === "block" || plan === "bridge") {
      cells[id] = { h: c.h + 1, cap: plan === "bridge" ? "bridge" : "rock" };
    } else {
      const under =
        c.cap === "sand" ? "sand" : c.cap === "grass" ? "grass" : "rock";
      cells[id] = { h: c.h, cap: plan, under };
    }
    if (!s.freeBuild) next.pack -= plans[plan].cost;
    return {
      world: next,
      say: `${plans[plan].name} hazır. ${plans[plan].hint}`,
    };
  }
  if (installed(c.cap)) {
    cells[id] = { h: c.h, cap: c.under ?? "rock" };
    if (!s.freeBuild) next.pack += plans[c.cap].cost;
    return { world: next, say: `${plans[c.cap].name} söküldü.` };
  }
  const hasWorkshop = Array.from(seen.keys()).some(
    (j) => s.cells[j].cap === "workshop" && distance(j, id) <= 2,
  );
  const bonus = hasWorkshop && c.cap !== "bridge" && c.cap !== "ore";
  const harvest =
    (c.cap === "quarry" ? 4 : c.cap === "tree" ? 2 : 1) + Number(bonus);
  cells[id] = { h: c.h - 1, cap: c.h === 1 ? "sand" : "rock" };
  if (!s.freeBuild) next.pack += harvest;
  if (c.cap === "ore") {
    next.crystals++;
    return {
      world: next,
      say:
        next.crystals === 2
          ? "İki kristal tamam. Yürü ile fenere dokun."
          : "Bir kristal daha bul.",
    };
  }
  return {
    world: next,
    say: bonus ? `Atölyeyle ${harvest} blok çıktı.` : `${harvest} blok çıktı.`,
  };
}
