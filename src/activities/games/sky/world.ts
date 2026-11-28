import { advanceTargets, createTargets, enemyTouchesPlayer, performAttack, strike, updateFlight, type SkyAction, type SkyTarget } from "./moves";
import { advanceStory, type IslandStory } from "./story";
export { ACTION_DURATION, TARGET_TIMES, TARGET_HEALTH, SPRING_LUNGE, SPRING_REACH, GUARDIAN_RADIUS, type SkyAction, type SkyTarget } from "./moves";
export { isStoryMarkReady, requiresStoryPunch, routeActionAt, routePictureIndex, type IslandStory, type RouteAction, type StoryMark, type StoryRoute } from "./story";

export const MAX_HEALTH = 3;
export const STARTING_LIVES = 3;

export type Vec3 = { x: number; y: number; z: number };

/** x/z are the centre of the footprint. y is the walkable top. */
export type Platform = Vec3 & {
  w: number;
  d: number;
  h: number;
  kind: "island" | "rock" | "bridge";
};

export type Stage = {
  name: string;
  biome: "grove" | "canyon" | "frost" | "wind" | "echo" | "harbor" | "reef" | "basalt" | "aurora"
    | "delta" | "yard" | "dawn" | "glade" | "dew" | "orrery" | "tide" | "nacre" | "chime" | "meadow" | "terraces" | "post"
    | "kelp" | "falls" | "phosphor" | "vane";
  story?: IslandStory;
  platforms: Platform[];
  walls: Platform[];
  bridge: Platform[];
  crystals: Vec3[];
  heart: Vec3;
  spawn: Vec3;
  station: Vec3;
  beacon: Vec3;
};

function point(x: number, y: number, z: number): Vec3 {
  return { x, y, z };
}

function island(x: number, y: number, z: number, w: number, d: number, h = 4.5): Platform {
  return { x, y, z, w, d, h, kind: "island" };
}

function rock(x: number, y: number, z: number, w: number, d: number, h = 2.6): Platform {
  return { x, y, z, w, d, h, kind: "rock" };
}

/** The station is set back from the lip. Even the first two-span gap needs a bridge. */
function expedition(
  name: string, biome: Stage["biome"], platforms: Platform[],
  crystals: Vec3[], station: Vec3, spans: number, story?: IslandStory,
): Stage {
  const start = station.z + 1.3;
  const spanLength = 3.6;
  const farBank = start + spanLength * spans;
  const wallTop = biome === "frost" ? 4.2 : biome === "canyon" ? 3.9 : 3.4;
  const wallX = biome === "glade" ? -6.15 : biome === "frost" ? 3.7 : story ? -5 : -4.1;
  const wall = rock(wallX, wallTop, 2.15, 2.45, 1.85, wallTop);
  const bridge = Array.from({ length: spans }, (_, i): Platform => ({
    x: station.x, y: station.y, z: start + spanLength * (i + 0.5),
    w: 3.4, d: spanLength, h: 0.6, kind: "bridge",
  }));
  return {
    name, biome, crystals, bridge, station, story,
    heart: point(biome === "frost" ? -2.9 : 3.5, 0.9, 1.3),
    spawn: point(0, 0, 0),
    // Keep historic safe-island indices stable when loading an older checkpoint.
    platforms: [...platforms, island(station.x, station.y, farBank + 4, 9.6, 8), wall],
    walls: [wall],
    beacon: point(station.x, station.y, farBank + 4.6),
  };
}

// Each route offers one spare crystal. Players can take the rocky shortcut
// or collect everything they need along the wider banks.
export const STAGES: readonly Stage[] = [
  expedition("Çam Koyu", "grove", [
    island(0, 0, 1.5, 12, 12),
    island(1, 0.6, 12.7, 9.6, 7.4),
    rock(-6.9, 0.85, 5.9, 2.8, 3.2),
    rock(-8.9, 1.7, 8.6, 2.8, 2.8),
  ], [
    point(0, 0.95, 3.5), point(1, 1.55, 12.5), point(-8.9, 2.65, 8.6),
  ], point(1, 0.6, 15.1), 2),
  expedition("Bakır Kanyon", "canyon", [
    island(0, 0, 1.5, 11, 12),
    island(3.6, 0.75, 11.5, 6.4, 6.0),
    island(-0.8, 1.45, 19.3, 9.2, 7),
    rock(-3.3, 0.8, 8.8, 2.4, 2.5),
    rock(-5.2, 1.65, 11.9, 2.4, 2.5),
    rock(-4.8, 1.8, 15.2, 2.6, 2.5),
  ], [
    point(0, 0.95, 4), point(3.6, 1.7, 11.5),
    point(-0.8, 2.4, 19.3), point(-5.2, 2.6, 11.9),
  ], point(-0.8, 1.45, 21.5), 3),
  expedition("Buz Sırtı", "frost", [
    island(0, 0, 1.5, 11.2, 12),
    island(-3.1, 0.75, 11, 6.4, 5.4),
    island(1.2, 1.45, 17.6, 7.5, 5.8),
    island(4, 2.1, 25.1, 8.2, 7),
    rock(3.5, 0.85, 8.9, 2.5, 2.7),
    rock(5.3, 1.75, 12.4, 2.5, 2.7),
    rock(4.8, 2.3, 15.5, 2.6, 2.5),
  ], [
    point(0, 0.95, 3.7), point(-3.1, 1.7, 11),
    point(1.2, 2.4, 17.6), point(4, 3.05, 25.1), point(5.3, 2.7, 12.4),
  ], point(4, 2.1, 27.3), 4),
  expedition("Yel Değirmenleri", "wind", [
    island(0, 0, 1.5, 13, 13),
    island(-1, 0.7, 13.1, 9, 8),
    rock(4.8, 0.8, 9.2, 3, 3),
    rock(6.8, 1.55, 12.1, 3.2, 3),
  ], [
    point(0, 0.95, 3.8), point(-1, 1.65, 13.1), point(6.8, 2.5, 12.1),
  ], point(-1, 0.7, 15.8), 2, {
    friend: "pera", friendAt: point(-2.2, 0, -0.25),
    marks: [{ x: -3, y: 0, z: 4.6, symbol: "left" }, { x: 3.2, y: 0, z: 4.8, symbol: "right" }],
  }),
  expedition("Yankı Mağarası", "echo", [
    island(0, 0, 1.5, 12.5, 13),
    island(-2, 0.65, 11.3, 6.6, 5.8),
    island(1, 1.35, 19.8, 8.6, 8),
    rock(3.4, 0.8, 9.3, 2.8, 2.8),
    rock(5, 1.65, 12.4, 2.8, 2.8),
  ], [
    point(0, 0.95, 3.8), point(-2, 1.6, 11.3), point(1, 2.3, 19.8), point(5, 2.6, 12.4),
  ], point(1, 1.35, 22.5), 3, {
    friend: "tikir", friendAt: point(-2.2, 0, -0.25),
    marks: [
      { x: -3, y: 0, z: 4.6, symbol: "bell" }, { x: 3.2, y: 0, z: 5, symbol: "bell" },
      { x: -3.85, y: 0.65, z: 12.3, symbol: "bell" },
    ],
  }),
  expedition("Yıldız Limanı", "harbor", [
    island(0, 0, 1.5, 14, 13),
    island(3, 0.5, 12.5, 7, 6),
    island(-1, 1, 20.1, 9.2, 7.5),
    rock(-3.4, 0.8, 9.4, 2.6, 2.8),
    rock(-5.2, 1.65, 12.5, 2.8, 2.8),
  ], [
    point(0, 0.95, 3.8), point(3, 1.45, 12.5), point(-1, 1.95, 20.1), point(-5.2, 2.6, 12.5),
  ], point(-1, 1, 22.55), 3, {
    friend: "kopuk", friendAt: point(-2.2, 0, -0.25),
    marks: [
      { x: -3, y: 0, z: 5.3, symbol: "moon" }, { x: 3, y: 0, z: 5.3, symbol: "sun" },
      { x: 1.15, y: 0, z: 7, symbol: "moon" },
    ],
  }),
  expedition("Mercan Geçidi", "reef", [
    island(0, 0, 1.5, 13.2, 13),
    island(1.6, 0.45, 11.7, 8.4, 6.2),
    island(-2.3, 0.95, 19.1, 7.4, 7),
    rock(-3.8, 0.7, 9.25, 2.9, 2.8),
    rock(-5.15, 1.4, 12.5, 3.2, 2.9),
  ], [
    point(0, 0.95, 3.8), point(1.6, 1.4, 11.7), point(-2.3, 1.9, 19.1), point(-5.15, 2.35, 12.5),
  ], point(-2.3, 0.95, 21.3), 3, {
    friend: "lila", friendAt: point(-2.2, 0, -0.25),
    marks: [
      { x: -3.2, y: 0, z: 5.2, symbol: "left" }, { x: 3, y: 0, z: 5.2, symbol: "right" },
      { x: -0.7, y: 0.45, z: 12.4, symbol: "left" },
    ],
  }),
  expedition("Davul Kayalıkları", "basalt", [
    island(0, 0, 1.5, 14, 13),
    island(-2.8, 0.85, 11.6, 6.9, 6),
    island(1.7, 1.65, 19.45, 8.6, 7.5),
    rock(4.15, 0.8, 9.25, 2.7, 2.8),
    rock(6.1, 1.6, 12.3, 3.1, 3),
  ], [
    point(0, 0.95, 3.8), point(-2.8, 1.8, 11.6), point(1.7, 2.6, 19.45), point(6.1, 2.55, 12.3),
  ], point(1.7, 1.65, 21.9), 3, {
    friend: "gumbur", friendAt: point(-2.2, 0, -0.25),
    marks: [
      { x: 1.2, y: 0, z: 6.3, symbol: "one" }, { x: -2.85, y: 0, z: 4.7, symbol: "two" },
      { x: 3.75, y: 0, z: 3.6, symbol: "three" },
    ],
  }),
  expedition("Kutup Feneri", "aurora", [
    island(0, 0, 1.5, 13, 13),
    island(-2.5, 0.5, 11.5, 7.4, 6.3),
    island(1.25, 1.05, 18.6, 8.3, 6.1),
    island(-1.5, 1.6, 25.5, 8.8, 7),
    rock(4.1, 0.75, 9.1, 2.7, 2.6),
    rock(5.65, 1.55, 12.45, 3, 3),
  ], [
    point(0, 0.95, 3.8), point(-2.5, 1.45, 11.5), point(1.25, 2, 18.6),
    point(-1.5, 2.55, 25.5), point(5.65, 2.5, 12.45),
  ], point(-1.5, 1.6, 27.7), 4, {
    friend: "poyraz", friendAt: point(-2.2, 0, -0.25),
    marks: [
      { x: -3, y: 0, z: 4.9, symbol: "moon" }, { x: -4.6, y: 0.5, z: 12, symbol: "sun" },
      { x: -1.05, y: 1.05, z: 19.1, symbol: "star" },
    ],
  }),
  expedition("Sazlık Deltası", "delta", [
    island(0, 0, 1.5, 14, 13),
    island(0.35, 0.4, 12, 8.8, 6.6),
    island(-2.75, 0.8, 20.35, 8.7, 7.6),
    rock(5.7, 0.7, 9.4, 3, 2.9),
    rock(7.65, 1.4, 12.3, 3.2, 3.1),
  ], [
    point(0, 0.95, 3.8), point(0.35, 1.35, 12), point(-2.75, 1.75, 20.35), point(7.65, 2.35, 12.3),
  ], point(-2.75, 0.8, 22.85), 3, {
    friend: "mavi", friendAt: point(-2.2, 0, -0.25),
    marks: [
      { x: -3.4, y: 0, z: 4.9, symbol: "left", route: { count: 1, action: "punch" } },
      { x: 3.55, y: 0, z: 5.15, symbol: "right", route: { count: 2, action: "punch" } },
      { x: -2.35, y: 0.4, z: 13.1, symbol: "left", route: { count: 3, action: "punch" } },
    ],
  }),
  expedition("Bulut Tersanesi", "yard", [
    island(0, 0, 1.5, 14, 13),
    island(2.9, 0.7, 11.8, 7.1, 6.2),
    island(-0.7, 1.3, 18.8, 8.1, 6.3),
    island(2.7, 1.85, 26.25, 8.4, 7.5),
    rock(-3.75, 0.85, 9.2, 2.7, 2.8),
    rock(-5.6, 1.6, 12.4, 3, 2.8),
  ], [
    point(0, 0.95, 3.8), point(2.9, 1.65, 11.8), point(-0.7, 2.25, 18.8),
    point(2.7, 2.8, 26.25), point(-5.6, 2.55, 12.4),
  ], point(2.7, 1.85, 28.7), 4, {
    friend: "talas", friendAt: point(-2.2, 0, -0.25),
    marks: [
      { x: 3.4, y: 0, z: 4.7, symbol: "right", route: { count: 2, action: "punch" } },
      { x: -3.25, y: 0, z: 5.7, symbol: "left", route: { count: 1, action: "punch" } },
      { x: 5.15, y: 0.7, z: 12.5, symbol: "right", route: { count: 3, action: "punch" } },
    ],
  }),
  expedition("Şafak Bahçesi", "dawn", [
    island(0, 0, 1.5, 13.5, 13),
    island(-2.7, 0.65, 11.8, 7.3, 6.4),
    island(1.65, 1.2, 19.8, 8.6, 7.4),
    rock(3.65, 0.8, 9.2, 2.8, 2.8),
    rock(5.45, 1.55, 12.45, 3, 3),
  ], [
    point(0, 0.95, 3.8), point(-2.7, 1.6, 11.8), point(1.65, 2.15, 19.8), point(5.45, 2.5, 12.45),
  ], point(1.65, 1.2, 22.2), 3, {
    friend: "polen", friendAt: point(-2.2, 0, -0.25),
    marks: [
      { x: -3, y: 0, z: 4.8, symbol: "left", route: { count: 3, action: "step" } },
      { x: 3.2, y: 0, z: 5.05, symbol: "right", route: { count: 1, action: "punch" } },
      { x: -0.8, y: 1.2, z: 20.1, symbol: "left", route: { count: 2, action: "step" } },
    ],
  }),
  expedition("Ateş Böceği Korusu", "glade", [
    island(0, 0, 1.75, 14, 13.5),
    island(2.8, 0.5, 11.9, 8.2, 6),
    island(-1.4, 0.95, 19.75, 8.8, 7.7),
    rock(-3.1, 0.8, 9.6, 2.8, 2.8),
    rock(-5, 1.5, 12.7, 3, 3),
  ], [
    point(0, 0.95, 3.8), point(2.8, 1.45, 11.9), point(-1.4, 1.9, 19.75), point(-5, 2.45, 12.7),
  ], point(-1.4, 0.95, 22.3), 3, {
    friend: "kivil", friendAt: point(-2.2, 0, -0.25), actionHints: true,
    marks: [
      { x: -4.3, y: 0, z: 5, symbol: "left", route: { count: 2, action: "punch" } },
      { x: -2, y: 0, z: 7.5, symbol: "left", route: { count: 3, action: "step" } },
      { x: 5.1, y: 0.5, z: 12.2, symbol: "right", route: { count: 2, action: "punch" } },
    ],
  }),
  expedition("Çiy Kemerleri", "dew", [
    island(0, 0, 1.5, 13.4, 13),
    island(-2.15, 0.7, 11.9, 7.1, 6.7),
    island(2.15, 1.35, 20.1, 8.4, 7.6),
    rock(3.85, 0.75, 9.4, 3, 3),
    rock(5.9, 1.5, 12.4, 3, 3),
  ], [
    point(0, 0.95, 3.8), point(-2.15, 1.65, 11.9), point(2.15, 2.3, 20.1), point(5.9, 2.45, 12.4),
  ], point(2.15, 1.35, 22.6), 3, {
    friend: "damla", friendAt: point(-2.2, 0, -0.25), actionHints: true,
    marks: [
      { x: 3.2, y: 0, z: 4.75, symbol: "right", route: { count: 3, action: "punch" } },
      { x: -3.3, y: 0, z: 5.6, symbol: "left", route: { count: 2, action: "step", pattern: ["step", "punch"] } },
      { x: 0.4, y: 0.7, z: 12.65, symbol: "right", route: { count: 4, action: "step" } },
    ],
  }),
  expedition("Ay Gözlemevi", "orrery", [
    island(0, 0, 1.5, 14, 13),
    island(1.25, 0.65, 12.2, 10.5, 7.8),
    island(-2.15, 1.25, 20.4, 7.8, 6.6),
    island(1.4, 1.85, 28.05, 9.2, 7),
    rock(-5.55, 0.85, 9.5, 2.8, 2.8),
    rock(-7.5, 1.55, 12.5, 3.1, 3),
  ], [
    point(0, 0.95, 3.8), point(1.25, 1.6, 12.2), point(-2.15, 2.2, 20.4),
    point(1.4, 2.8, 28.05), point(-7.5, 2.5, 12.5),
  ], point(1.4, 1.85, 30.25), 4, {
    friend: "hilal", friendAt: point(-2.2, 0, -0.25), actionHints: true,
    marks: [
      { x: -3.3, y: 0, z: 4.9, symbol: "left", route: { count: 2, action: "punch", pattern: ["punch", "step"] } },
      { x: 2.7, y: 0.65, z: 10, symbol: "right", route: { count: 3, action: "step", pattern: ["step", "punch", "step"] } },
      { x: 5.15, y: 0.65, z: 13.5, symbol: "right", route: { count: 2, action: "punch" } },
      { x: -4.9, y: 1.25, z: 20.8, symbol: "left", route: { count: 4, action: "step", pattern: ["step", "step", "punch", "punch"] } },
    ],
  }),
  expedition("Gelgit İskelesi", "tide", [
    island(0, 0, 2.1, 15, 14.4),
    island(-1.55, 0.45, 13.1, 8.6, 6.3),
    island(2.2, 0.95, 21.5, 7.8, 7.5),
    rock(5.1, 0.8, 9.6, 2.7, 2.8),
    rock(6.8, 1.55, 12.8, 3, 3),
  ], [
    point(0, 0.95, 3.8), point(-1.55, 1.4, 13.1), point(2.2, 1.9, 21.5), point(6.8, 2.5, 12.8),
  ], point(2.2, 0.95, 23.95), 3, {
    friend: "kiskac", friendAt: point(-2.2, 0, -0.25), actionHints: true,
    marks: [
      { x: -2.85, y: 0, z: 6.5, symbol: "forward", route: { count: 2, action: "punch", pattern: ["punch", "step"] } },
      { x: 3.3, y: 0, z: 6, symbol: "forward", route: { count: 3, action: "step", pattern: ["step", "punch", "step"] } },
      { x: 1.3, y: 0.45, z: 13.5, symbol: "right", route: { count: 3, action: "punch", pattern: ["punch", "punch", "step"] } },
    ],
  }),
  expedition("Sedef Mağarası", "nacre", [
    island(0, 0, 1.5, 14, 13),
    island(2.4, 0.7, 12, 10.4, 7.2),
    island(-2, 1.4, 20.75, 8.4, 7.8),
    rock(-4.9, 0.8, 9.3, 2.8, 2.8),
    rock(-6.65, 1.55, 12.5, 3, 3),
  ], [
    point(0, 0.95, 3.8), point(2.4, 1.65, 12), point(-2, 2.35, 20.75), point(-6.65, 2.5, 12.5),
  ], point(-2, 1.4, 23.35), 3, {
    friend: "inci", friendAt: point(-2.2, 0, -0.25), actionHints: true,
    marks: [
      { x: 2.85, y: 0, z: 3.1, symbol: "back", route: { count: 3, action: "step", pattern: ["step", "punch", "step"] } },
      { x: 0.05, y: 0.7, z: 13.65, symbol: "left", route: { count: 4, action: "punch", pattern: ["punch", "step", "step", "punch"] } },
      { x: -3.2, y: 0, z: 5.75, symbol: "back", route: { count: 4, action: "step", pattern: ["step", "step", "punch", "punch"] } },
      { x: 4.95, y: 0.7, z: 13.8, symbol: "forward", route: { count: 3, action: "punch", pattern: ["punch", "step", "punch"] } },
    ],
  }),
  expedition("Çan Kayalığı", "chime", [
    island(0, 0, 1.8, 14, 13.6),
    island(-2.55, 0.55, 12.3, 8.4, 6.4),
    island(1.6, 1.1, 20, 9.2, 6.8),
    island(-1.25, 1.75, 27.5, 8.8, 7.2),
    rock(4.55, 0.85, 9.65, 2.8, 2.7),
    rock(6.55, 1.6, 12.6, 3, 3),
  ], [
    point(0, 0.95, 3.8), point(-2.55, 1.5, 12.3), point(1.6, 2.05, 20),
    point(-1.25, 2.7, 27.5), point(6.55, 2.55, 12.6),
  ], point(-1.25, 1.75, 29.8), 4, {
    friend: "yel", friendAt: point(-2.2, 0, -0.25), actionHints: true,
    marks: [
      { x: 3.25, y: 0, z: 4.65, symbol: "right", route: { count: 3, action: "step", pattern: ["step", "punch", "step"] } },
      { x: -1.25, y: 0.55, z: 14.35, symbol: "forward", route: { count: 4, action: "punch", pattern: ["punch", "step", "punch", "step"] } },
      { x: -4.95, y: 0.55, z: 10.65, symbol: "back", route: { count: 4, action: "step", pattern: ["step", "punch", "punch", "step"] } },
      { x: -0.9, y: 1.1, z: 20.5, symbol: "left", route: { count: 5, action: "step", pattern: ["step", "punch", "step", "punch", "step"] } },
    ],
  }),
  expedition("Uçurtma Çayırı", "meadow", [
    island(0, 0, 1.9, 14.4, 13.8),
    island(-1.45, 0.55, 12.4, 8.8, 6.5),
    island(2.8, 1.15, 20.6, 8.6, 7.3),
    rock(5.1, 0.85, 9.45, 2.8, 2.7),
    rock(6.95, 1.55, 12.6, 3.1, 2.9),
  ], [
    point(0, 0.95, 3.8), point(-1.45, 1.5, 12.4), point(2.8, 2.1, 20.6), point(6.95, 2.5, 12.6),
  ], point(2.8, 1.15, 22.95), 3, {
    friend: "puskul", friendAt: point(-2.2, 0, -0.25), actionHints: true,
    marks: [
      { x: -2.6, y: 0, z: 5.75, symbol: "right", route: { count: 3, action: "punch", pattern: ["punch", "step", "punch"] } },
      { x: 3.3, y: 0, z: 5.75, symbol: "right", route: { count: 3, action: "step", pattern: ["step", "punch", "step"] } },
      { x: 1.05, y: 0.55, z: 13.85, symbol: "forward", route: { count: 4, action: "step", pattern: ["step", "step", "punch", "punch"] } },
    ],
  }),
  expedition("Rüzgâr Terasları", "terraces", [
    island(0, 0, 1.5, 14, 13),
    island(2.25, 0.8, 12.1, 9.2, 6.8),
    island(-1.5, 1.5, 20.8, 9.2, 7.5),
    rock(-4.4, 0.8, 9.35, 2.8, 2.9),
    rock(-6.3, 1.6, 12.4, 3, 3.1),
  ], [
    point(0, 0.95, 3.8), point(2.25, 1.75, 12.1), point(-1.5, 2.45, 20.8), point(-6.3, 2.55, 12.4),
  ], point(-1.5, 1.5, 23.25), 3, {
    friend: "seksek", friendAt: point(-2.2, 0, -0.25), actionHints: true,
    marks: [
      { x: -2.7, y: 0, z: 5.85, symbol: "back", route: { count: 4, action: "step", pattern: ["step", "punch", "step", "step"] } },
      { x: -0.4, y: 0.8, z: 13.2, symbol: "left", route: { count: 5, action: "punch", pattern: ["punch", "step", "punch", "punch", "step"] } },
      { x: 3.25, y: 0, z: 5.5, symbol: "back", route: { count: 4, action: "step", pattern: ["step", "step", "punch", "step"] } },
      { x: 1.25, y: 1.5, z: 21.15, symbol: "forward", route: { count: 4, action: "punch", pattern: ["punch", "step", "punch", "step"] } },
    ],
  }),
  expedition("Bulut Postanesi", "post", [
    island(0, 0, 1.6, 14.4, 13.6),
    island(-1.1, 0.55, 12.4, 10.2, 7.5),
    island(2.15, 1.2, 20.75, 9.5, 7.4),
    island(-1.4, 1.85, 28.4, 9.2, 7.6),
    rock(5.7, 0.75, 9.3, 3, 2.8),
    rock(7.45, 1.55, 12.45, 3, 3),
  ], [
    point(0, 0.95, 3.8), point(-1.1, 1.5, 12.4), point(2.15, 2.15, 20.75),
    point(-1.4, 2.8, 28.4), point(7.45, 2.5, 12.45),
  ], point(-1.4, 1.85, 30.9), 4, {
    friend: "zarf", friendAt: point(-2.2, 0, -0.25), actionHints: true,
    marks: [
      { x: -2.65, y: 0, z: 5.1, symbol: "forward", route: { count: 3, action: "step", pattern: ["step", "step", "punch"] } },
      { x: -3.55, y: 0.55, z: 13.2, symbol: "left", route: { count: 4, action: "step", pattern: ["step", "punch", "punch", "step"] } },
      { x: 2.15, y: 0.55, z: 14, symbol: "left", route: { count: 4, action: "step", pattern: ["step", "punch", "step", "punch"] } },
      { x: -0.5, y: 1.2, z: 21.4, symbol: "right", route: { count: 6, action: "step", pattern: ["step", "punch", "punch", "step", "punch", "punch"] } },
    ],
  }),
  expedition("Yosun Koyu", "kelp", [
    island(0, 0, 1.85, 14.4, 13.4),
    island(2.2, 0.55, 12.1, 8.6, 6.6),
    island(-1.65, 1.05, 20.5, 8.9, 7.4),
    rock(-4.45, 0.8, 9.4, 2.8, 2.8),
    rock(-6.1, 1.55, 12.65, 3.1, 2.9),
  ], [
    point(0, 0.95, 3.8), point(2.2, 1.5, 12.1), point(-1.65, 2, 20.5), point(-6.1, 2.5, 12.65),
  ], point(-1.65, 1.05, 22.9), 3, {
    friend: "ipek", friendAt: point(-2.2, 0, -0.25), actionHints: true,
    marks: [
      { x: -2.75, y: 0, z: 6.05, symbol: "right", route: { count: 3, action: "step", readFrom: "start", pattern: ["step", "step", "punch"] } },
      { x: 3.05, y: 0, z: 5.85, symbol: "right", route: { count: 3, action: "punch", readFrom: "end", pattern: ["step", "step", "punch"] } },
      { x: -0.4, y: 0.55, z: 13.65, symbol: "forward", route: { count: 4, action: "step", readFrom: "start", pattern: ["step", "punch", "punch", "step"] } },
    ],
  }),
  expedition("Kristal Çağlayan", "falls", [
    island(0, 0, 1.5, 14.4, 13),
    island(1.55, 0.8, 12.35, 9.8, 7.4),
    island(-2.3, 1.5, 21.2, 9.5, 7.7),
    rock(-5.1, 0.85, 9.1, 2.9, 2.7),
    rock(-6.9, 1.65, 12.5, 3.1, 3),
  ], [
    point(0, 0.95, 3.8), point(1.55, 1.75, 12.35), point(-2.3, 2.45, 21.2), point(-6.9, 2.6, 12.5),
  ], point(-2.3, 1.5, 23.75), 3, {
    friend: "cise", friendAt: point(-2.2, 0, -0.25), actionHints: true,
    marks: [
      { x: 3.05, y: 0, z: 5.4, symbol: "back", route: { count: 4, action: "punch", readFrom: "end", pattern: ["step", "step", "punch", "punch"] } },
      { x: -1.6, y: 0.8, z: 13.3, symbol: "left", route: { count: 5, action: "punch", readFrom: "start", pattern: ["punch", "step", "punch", "step", "step"] } },
      { x: -2.8, y: 0, z: 5.6, symbol: "back", route: { count: 4, action: "step", readFrom: "start", pattern: ["step", "step", "punch", "punch"] } },
      { x: 0.3, y: 1.5, z: 22, symbol: "forward", route: { count: 4, action: "step", readFrom: "end", pattern: ["punch", "step", "punch", "step"] } },
    ],
  }),
  expedition("Yakamoz Kulesi", "phosphor", [
    island(0, 0, 1.65, 14.4, 13.3),
    island(-1.25, 0.6, 12.1, 10.5, 7.3),
    island(1.9, 1.25, 20.75, 9.6, 7),
    island(-1.55, 1.85, 28.45, 9.2, 7.5),
    rock(5.35, 0.8, 9.45, 2.8, 2.8),
    rock(7.15, 1.6, 12.55, 3, 3),
  ], [
    point(0, 0.95, 3.8), point(-1.25, 1.55, 12.1), point(1.9, 2.2, 20.75),
    point(-1.55, 2.8, 28.45), point(7.15, 2.55, 12.55),
  ], point(-1.55, 1.85, 30.9), 4, {
    friend: "cakil", friendAt: point(-2.2, 0, -0.25), actionHints: true,
    marks: [
      { x: 2.9, y: 0, z: 5.85, symbol: "forward", route: { count: 3, action: "step", readFrom: "end", pattern: ["punch", "step", "step"] } },
      { x: -3.9, y: 0.6, z: 13.2, symbol: "left", route: { count: 5, action: "punch", readFrom: "end", pattern: ["step", "step", "punch", "step", "punch"] } },
      { x: 1.9, y: 0.6, z: 13.8, symbol: "left", route: { count: 5, action: "step", readFrom: "end", pattern: ["step", "step", "punch", "punch", "step"] } },
      { x: -0.65, y: 1.25, z: 21, symbol: "right", route: { count: 6, action: "step", readFrom: "end", pattern: ["step", "punch", "punch", "step", "punch", "step"] } },
    ],
  }),
  expedition("İmbat İstasyonu", "vane", [
    island(0, 0, 1.85, 14.4, 13.4), island(-2, 0.65, 12.05, 9.3, 7.05), island(1.45, 1.25, 20.4, 10, 7.4),
    rock(4.7, 0.8, 9.45, 2.85, 2.85), rock(6.65, 1.55, 12.45, 3.1, 2.9),
  ], [point(0, 0.95, 3.8), point(-2, 1.6, 12.05), point(1.45, 2.2, 20.4), point(6.65, 2.5, 12.45)], point(1.45, 1.25, 22.9), 3, {
    friend: "pupa", friendAt: point(-2.35, 0, -.15), actionHints: true,
    marks: [
      { x: -2.9, y: 0, z: 5.7, symbol: "right", route: { count: 3, action: "step", readFrom: "start", pattern: ["step", "punch", "punch"] } },
      { x: -3.95, y: .65, z: 13, symbol: "forward", route: { count: 4, action: "punch", readFrom: "end", pattern: ["step", "punch", "step", "punch"] } },
      { x: .25, y: .65, z: 13.8, symbol: "forward", route: { count: 4, action: "step", readFrom: "start", pattern: ["step", "punch", "step", "punch"] } },
      { x: 3.8, y: 1.25, z: 21.3, symbol: "left", route: { count: 5, action: "punch", readFrom: "end", pattern: ["step", "step", "punch", "step", "punch"] } },
    ],
  }),
];

type Explorer = Vec3 & {
  vx: number;
  vy: number;
  vz: number;
  grounded: boolean;
  gliding: boolean;
  flying: boolean;
  fuel: number;
  climbing: boolean;
  action: SkyAction;
  actionTime: number;
  slamTime: number;
  heading: number;
};

export type SkyWorld = {
  stageIndex: number;
  stage: Stage;
  player: Explorer;
  inventory: number;
  collected: boolean[];
  storyDone: boolean[];
  routeCount: number;
  storyContact: number;
  storyFootContact: number;
  storyLastStrike: number;
  beaconCollected: boolean;
  built: number;
  won: boolean;
  nearBuild: boolean;
  iceUnderfoot: boolean;
  checkpoint: Vec3;
  coyoteTime: number;
  jumpBuffer: number;
  targets: SkyTarget[];
  health: number;
  lives: number;
  invulnerableTime: number;
  heartTaken: boolean;
  gameOver: boolean;
  attackId: number;
  clock: number;
  combo: number;
  comboTime: number;
  uppercutTime: number;
  holdTime: number;
  wallCooldown: number;
};

export type SkyInput = { right: number; forward: number; yaw: number; jump: boolean; build: boolean; punch?: boolean; jumpHeld?: boolean };
export type SkyEvent = "jump" | "glide" | "collect" | "beaconCollect" | "build" | "respawn" | "win" | "punch" | "dash" | "uppercut" | "dive" | "slam" | "land" | "climb" | "wallJump" | "fly" | "hit" | "stoneHit" | "release" | "defeat" | "hurt" | "heal" | "lifeLost" | "gameOver" | "storyStep" | "storyMiss" | "routeBeat";

const RADIUS = 0.34;
const HEIGHT = 1.45;
const SPEED = 6.5;
const GRAVITY = 21;
const JUMP = 7.8;
const GLIDE_SPEED = 7.3;
const GLIDE_SINK = 2.1;
const EPS = 0.001;

function newExplorer(at: Vec3): Explorer {
  return {
    x: at.x, y: at.y, z: at.z, vx: 0, vy: 0, vz: 0, grounded: true,
    gliding: false, climbing: false, flying: false, fuel: 1, action: "idle", actionTime: 0,
    slamTime: 0, heading: 0,
  };
}

export function createWorld(stageIndex = 0, lives = STARTING_LIVES): SkyWorld {
  const index = Number.isInteger(stageIndex) && STAGES[stageIndex] ? stageIndex : 0;
  const stage = STAGES[index];
  return {
    stageIndex: index, stage, player: newExplorer(stage.spawn),
    inventory: 0, collected: stage.crystals.map(() => false), beaconCollected: false, built: 0,
    storyDone: stage.story?.marks.map(() => false) ?? [], routeCount: 0, storyContact: -1, storyFootContact: -1, storyLastStrike: -1,
    nearBuild: false, iceUnderfoot: stage.biome === "frost",
    won: false, checkpoint: stage.spawn, coyoteTime: 0, jumpBuffer: 0,
    targets: createTargets(stage), attackId: 0, clock: 0, combo: 0, comboTime: 0, uppercutTime: 0,
    holdTime: 0, wallCooldown: 0,
    health: MAX_HEALTH, lives: Number.isInteger(lives) && lives >= 1 && lives <= STARTING_LIVES ? lives : STARTING_LIVES,
    invulnerableTime: 1.5, heartTaken: false, gameOver: false,
  };
}

function overlapsFootprint(p: Vec3, box: Platform, radius = RADIUS): boolean {
  return Math.abs(p.x - box.x) < box.w / 2 + radius
    && Math.abs(p.z - box.z) < box.d / 2 + radius;
}

function slide(p: Explorer, axis: "x" | "z", amount: number, solids: Platform[]) {
  const other = axis === "x" ? "z" : "x";
  let next = p[axis] + amount;
  for (const box of solids) {
    const half = (axis === "x" ? box.w : box.d) / 2 + RADIUS;
    const otherHalf = (axis === "x" ? box.d : box.w) / 2 + RADIUS;
    if (p.y >= box.y - EPS || p.y + HEIGHT <= box.y - box.h + EPS
      || Math.abs(p[other] - box[other]) >= otherHalf) continue;
    if (amount > 0 && p[axis] <= box[axis] - half + EPS) {
      next = Math.min(next, box[axis] - half);
    } else if (amount < 0 && p[axis] >= box[axis] + half - EPS) {
      next = Math.max(next, box[axis] + half);
    }
  }
  p[axis] = next;
}

function moveVertically(p: Explorer, dt: number, solids: Platform[]): Platform | undefined {
  p.vy -= GRAVITY * dt;
  if (p.gliding) p.vy = Math.max(p.vy, -GLIDE_SINK);
  let next = p.y + p.vy * dt;
  let floor: Platform | undefined;
  for (const box of solids) {
    if (!overlapsFootprint(p, box)) continue;
    if (p.vy <= 0 && p.y >= box.y - EPS && next <= box.y) {
      floor = box;
      next = box.y;
    } else if (p.vy > 0 && p.y + HEIGHT <= box.y - box.h + EPS) {
      const ceiling = box.y - box.h - HEIGHT;
      if (next >= ceiling) {
        next = ceiling;
        p.vy = 0;
      }
    }
  }
  p.y = next;
  p.grounded = Boolean(floor);
  if (floor) {
    p.vy = 0;
    p.gliding = false;
    if (p.flying) {
      p.flying = false;
      p.action = "idle";
      p.actionTime = 0;
    }
    p.fuel = 1;
  }
  return floor;
}

function approach(value: number, target: number, change: number): number {
  return value + Math.min(change, Math.max(-change, target - value));
}

function distanceXZ(a: Vec3, b: Vec3) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

function reachesBeacon(player: Explorer, beacon: Vec3) {
  // The pedestal has radius 1.13. Let the bear reach it from any side,
  // including in mid-air, while keeping the space above and below separate.
  const bodyY = player.y + HEIGHT / 2 - beacon.y;
  return distanceXZ(player, beacon) < 1.13 + RADIUS && bodyY > 0 && bodyY < 2.72;
}

function placeSpan(world: SkyWorld, events: SkyEvent[]) {
  world.inventory--;
  world.built++;
  events.push("build");
}

export function isCrystalAvailable(world: SkyWorld, index: number): boolean {
  if (world.collected[index] !== false) return false;
  return index !== world.stage.crystals.length - 1 || !world.targets.some(t => t.kind === "crate" && t.alive);
}

function canReachBridge(world: SkyWorld) {
  const { player, stage, built } = world;
  if (built >= stage.bridge.length || !player.grounded || Math.abs(player.y - stage.station.y) > 0.2) return false;
  const end = built ? stage.bridge[built - 1] : null;
  return Math.abs(player.x - stage.station.x) <= 2.1
    && player.z >= stage.station.z - 2
    && player.z <= (end ? end.z + end.d / 2 : stage.station.z + 1.8);
}

function takeDamage(world: SkyWorld, fell: boolean, events: SkyEvent[]) {
  world.health--;
  world.invulnerableTime = 1.8;
  events.push("hurt");
  const lostLife = world.health === 0;
  if (lostLife) {
    world.lives--;
    events.push("lifeLost");
    if (world.lives === 0) {
      world.gameOver = true;
      events.push("gameOver");
      return;
    }
    world.health = MAX_HEALTH;
  }
  if (fell || lostLife) {
    world.player = newExplorer(world.checkpoint);
    world.iceUnderfoot = world.stage.biome === "frost";
    world.nearBuild = canReachBridge(world);
    world.jumpBuffer = world.coyoteTime = 0;
    world.comboTime = world.uppercutTime = world.holdTime = world.wallCooldown = 0;
    events.push("respawn");
  }
}

function climbWall(world: SkyWorld, dz: number, dt: number, events: SkyEvent[]) {
  const p = world.player;
  const wall = world.wallCooldown <= 0 && p.action !== "dive" && p.action !== "uppercut"
    && (p.climbing ? dz >= -0.2 : dz > 0.28)
    && world.stage.walls.find(w => {
      const face = w.z - w.d / 2 - RADIUS;
      return Math.abs(p.x - w.x) < w.w / 2 && Math.abs(p.z - face) < 0.23
        && p.y >= w.y - w.h - 0.12 && p.y < w.y;
    });
  if (!wall) {
    if (p.climbing) {
      p.climbing = false;
      p.action = "idle";
    }
    return false;
  }
  if (!p.climbing) events.push("climb");
  p.climbing = true;
  p.action = "climb";
  p.actionTime = 0;
  p.gliding = p.flying = p.grounded = false;
  p.vy = p.vz = 0;
  p.z = wall.z - wall.d / 2 - RADIUS;
  p.y += Math.max(0, dz) * 3.8 * dt;
  p.heading = 0;
  world.coyoteTime = world.jumpBuffer = 0;
  if (p.y >= wall.y) {
    p.y = wall.y;
    p.z += RADIUS + 0.32;
    p.climbing = false;
    p.grounded = true;
    p.action = "idle";
    p.fuel = 1;
  }
  return true;
}

function advance(world: SkyWorld, dx: number, dz: number, held: boolean, dt: number, solids: Platform[], events: SkyEvent[]) {
  const p = world.player;
  world.invulnerableTime = Math.max(0, world.invulnerableTime - dt);
  advanceTargets(world, dt);
  world.comboTime = Math.max(0, world.comboTime - dt);
  world.uppercutTime = Math.max(0, world.uppercutTime - dt);
  world.wallCooldown = Math.max(0, world.wallCooldown - dt);
  p.slamTime = Math.max(0, p.slamTime - dt);
  p.actionTime = Math.max(0, p.actionTime - dt);
  if (p.actionTime === 0 && p.action !== "dive" && !p.climbing) p.action = "idle";
  const coasting = world.iceUnderfoot && dx === 0 && dz === 0;
  const push = (coasting ? 19 : p.grounded ? 44 : 26) * dt;
  const speed = p.gliding ? GLIDE_SPEED : SPEED;
  if (p.action === "dash") {
    p.vx = Math.sin(p.heading) * 11.2;
    p.vz = Math.cos(p.heading) * 11.2;
  } else {
    const steer = p.action === "dive" ? 0.2 : 1;
    p.vx = approach(p.vx, dx * speed * steer, push);
    p.vz = approach(p.vz, dz * speed * steer, push);
    if (Math.hypot(p.vx, p.vz) > 0.25) p.heading = Math.atan2(p.vx, p.vz);
  }

  if (p.grounded) world.coyoteTime = 0.12;
  if (world.jumpBuffer > 0 && world.coyoteTime > 0) {
    p.vy = JUMP;
    p.grounded = false;
    world.jumpBuffer = 0;
    world.coyoteTime = 0;
    events.push("jump");
  }
  world.coyoteTime = Math.max(0, world.coyoteTime - dt);
  world.jumpBuffer = Math.max(0, world.jumpBuffer - dt);
  updateFlight(world, held, dt, events);
  slide(p, "x", p.vx * dt, solids);
  slide(p, "z", p.vz * dt, solids);
  const landing = !p.grounded && p.vy < -3.4 && p.action !== "dive";
  const floor = climbWall(world, dz, dt, events) ? undefined : moveVertically(p, dt, solids);
  if (landing && floor) events.push("land");
  if (p.action === "dive" && floor) {
    p.slamTime = 0.36;
    p.action = "idle";
    p.actionTime = 0;
    events.push("slam");
    strike(world, "slam", events);
  } else if (p.action !== "idle" && p.action !== "fly" && p.action !== "climb") {
    strike(world, p.action, events);
  }
  world.iceUnderfoot = world.stage.biome === "frost" && !!floor && floor.kind !== "bridge";
  // Save broad, stable landings. Falling from a stepping stone never strands
  // a child on the edge, and all collected crystals and planks survive a fall.
  // Wings can reach the far bank early. Keep the last build-side checkpoint
  // accessible until there is a continuous route back to the supplies.
  if (floor?.kind === "island" && overlapsFootprint(p, floor, -0.7)
    && (world.built === world.stage.bridge.length || !overlapsFootprint(world.stage.beacon, floor, 0))) {
    world.checkpoint = floor;
  }
  if (p.y < -5.5) {
    takeDamage(world, true, events);
    return;
  }
  const { stage } = world;
  const index = stage.crystals.findIndex((crystal, i) =>
    isCrystalAvailable(world, i) && distanceXZ(p, crystal) < 1.05 && Math.abs(p.y + 0.9 - crystal.y) < 1.25,
  );
  if (index >= 0) {
    world.collected[index] = true;
    world.inventory++;
    events.push("collect");
  }
  if (reachesBeacon(p, stage.beacon)) {
    if (!world.beaconCollected) {
      world.beaconCollected = true;
      events.push("beaconCollect");
    }
    const remaining = stage.bridge.length - world.built;
    if (world.inventory >= remaining) {
      for (let i = 0; i < remaining; i++) placeSpan(world, events);
    }
  }
  world.nearBuild = canReachBridge(world);
  advanceStory(world, events);
  if (world.beaconCollected && world.built === stage.bridge.length && world.storyDone.every(Boolean)) {
    world.won = true;
    events.push("win");
    return;
  }
  if (world.health < MAX_HEALTH && !world.heartTaken && distanceXZ(p, stage.heart) < 1.0
    && Math.abs(p.y + 0.9 - stage.heart.y) < 1.2) {
    world.health++;
    world.heartTaken = true;
    events.push("heal");
  }
  if (world.invulnerableTime === 0 && enemyTouchesPlayer(world)) takeDamage(world, false, events);
}

/** Camera-relative sticks, one press per edge, plus a separate A-button hold. */
export function stepWorld(world: SkyWorld, input: SkyInput, seconds: number): SkyEvent[] {
  const events: SkyEvent[] = [];
  if (world.won || world.gameOver || !Number.isFinite(seconds) || seconds <= 0) return events;
  const p = world.player;
  if (input.punch && !p.climbing && p.action !== "dive") {
    if (!p.grounded) {
      performAttack(world, "dive", events);
    } else if (Math.hypot(p.vx, p.vz) > 3.6 && Math.hypot(input.right, input.forward) > 0.35) {
      performAttack(world, "dash", events);
      world.uppercutTime = 0.34;
    } else {
      world.combo = world.comboTime > 0 ? world.combo % 3 + 1 : 1;
      world.comboTime = 0.64;
      const moves = ["punch1", "punch2", "punch3"] as const;
      performAttack(world, moves[world.combo - 1], events);
    }
  }
  if (input.jump) {
    if (p.climbing) {
      p.climbing = false;
      p.action = "idle";
      p.z -= 0.09;
      p.vz = -6;
      p.vy = JUMP;
      world.wallCooldown = 0.45;
      events.push("wallJump");
    } else if (world.uppercutTime > 0 && p.grounded) {
      performAttack(world, "uppercut", events);
    } else if (world.stageIndex >= 1 && !p.grounded && world.coyoteTime <= 0) {
      if (!p.gliding && p.action !== "dive" && p.action !== "uppercut") {
        p.gliding = true;
        events.push("glide");
      }
    } else {
      world.jumpBuffer = 0.13;
    }
  }
  if (input.build && world.inventory > 0 && world.built < world.stage.bridge.length && canReachBridge(world)) {
    placeSpan(world, events);
  }
  const length = Math.max(1, Math.hypot(input.right, input.forward));
  const cos = Math.cos(input.yaw);
  const sin = Math.sin(input.yaw);
  const dx = (input.right * cos + input.forward * sin) / length;
  const dz = (input.forward * cos - input.right * sin) / length;
  const solids = world.built
    ? [...world.stage.platforms, ...world.stage.bridge.slice(0, world.built)]
    : world.stage.platforms;
  const time = Math.min(seconds, 0.1);
  const count = Math.ceil(time * 120);
  for (let i = 0; i < count && !world.won && !world.gameOver; i++) {
    advance(world, dx, dz, !!input.jumpHeld, time / count, solids, events);
  }
  return events;
}
