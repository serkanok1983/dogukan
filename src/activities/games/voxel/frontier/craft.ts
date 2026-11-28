import {
  canBuildAt,
  RESOURCE_NODES,
  type Part,
  type PartKind,
  type ResourceKind,
  type ResourceNode,
} from "./terrain";

export type Material = "wood" | "stone" | "copper" | "iron";
export type ToolId = "axe" | "pick" | "copperPick" | "ironAxe";
export type Inventory = Record<Material, number>;
export type Cost = Partial<Inventory>;

type Recipe = { name: string; icon: string; hint: string; cost: Cost };

export const MATERIALS: Record<Material, { name: string; icon: string }> = {
  wood: { name: "Odun", icon: "🪵" },
  stone: { name: "Taş", icon: "🪨" },
  copper: { name: "Bakır", icon: "🟠" },
  iron: { name: "Demir", icon: "🔩" },
};

export const TOOLS: Record<ToolId, Recipe> = {
  axe: {
    name: "Taş balta",
    icon: "🪓",
    hint: "Ağacı tek vuruşta kes.",
    cost: { wood: 2, stone: 1 },
  },
  pick: {
    name: "Taş kazma",
    icon: "⛏️",
    hint: "Bakır damarlarını kaz.",
    cost: { wood: 2, stone: 2 },
  },
  copperPick: {
    name: "Bakır kazma",
    icon: "⛏️",
    hint: "Demiri çıkar, bakırı tek vuruşta topla.",
    cost: { wood: 2, copper: 2 },
  },
  ironAxe: {
    name: "Demir balta",
    icon: "🪓",
    hint: "Bir ağaçtan on iki odun çıkar.",
    cost: { wood: 2, iron: 2 },
  },
};

export const PARTS: Record<PartKind, Recipe> = {
  floor: {
    name: "Zemin",
    icon: "🟫",
    hint: "Evinin taş temelini arsaya koy.",
    cost: { wood: 1, stone: 1 },
  },
  wall: {
    name: "Duvar",
    icon: "🧱",
    hint: "Zeminin bir kenarını kapat.",
    cost: { wood: 1 },
  },
  window: {
    name: "Pencere",
    icon: "🪟",
    hint: "Ormana bakan bir pencere aç.",
    cost: { wood: 1 },
  },
  door: {
    name: "Kapı",
    icon: "🚪",
    hint: "Bakır menteşeli bir kapı tak.",
    cost: { wood: 1, copper: 1 },
  },
  roof: {
    name: "Çatı",
    icon: "🏠",
    hint: "Evinin üstünü ört.",
    cost: { wood: 2 },
  },
};

export type FrontierState = {
  version: 1;
  bag: Inventory;
  tools: ToolId[];
  parts: Part[];
  depleted: string[];
  work: { nodeId: string; hits: number } | null;
};

type Event =
  "blocked" | "strike" | "harvest" | "craft" | "place" | "remove" | "door";
export type CraftResult = {
  state: FrontierState;
  event: Event;
  ok: boolean;
  message: string;
};
const result = (
  state: FrontierState,
  event: Event,
  message: string,
): CraftResult => ({ state, event, ok: event !== "blocked", message });

const materials = Object.keys(MATERIALS) as Material[];
const nodes = new Map(RESOURCE_NODES.map((node) => [node.id, node]));
const STOCK_LIMIT = 9999;
const PART_LIMIT = 768;

export function freshFrontier(): FrontierState {
  return {
    version: 1,
    bag: { wood: 0, stone: 0, copper: 0, iron: 0 },
    tools: [],
    parts: [],
    depleted: [],
    work: null,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function canAfford(bag: Inventory, cost: Cost) {
  return materials.every((id) => bag[id] >= (cost[id] ?? 0));
}

function changeBag(bag: Inventory, cost: Cost, sign: number): Inventory {
  const next = { ...bag };
  for (const id of materials) next[id] += (cost[id] ?? 0) * sign;
  return next;
}

function missing(bag: Inventory, cost: Cost) {
  const items = materials
    .filter((id) => bag[id] < (cost[id] ?? 0))
    .map(
      (id) =>
        `${cost[id]! - bag[id]} ${MATERIALS[id].name.toLocaleLowerCase("tr")}`,
    );
  return `${items.join(" ve ")} daha topla.`;
}

type HarvestInfo = {
  material: Material;
  totalHits: number;
  hits: number;
  required: ToolId | null;
  yield: number;
};

function technique(
  tools: ToolId[],
  kind: ResourceKind,
): Omit<HarvestInfo, "hits"> {
  const has = (id: ToolId) => tools.includes(id);
  if (kind === "tree") {
    const axe = has("axe") || has("ironAxe");
    return {
      material: "wood",
      totalHits: axe ? 1 : 3,
      yield: has("ironAxe") ? 12 : axe ? 9 : 6,
      required: null,
    };
  }
  const copperPick = has("copperPick");
  const pick = has("pick") || copperPick;
  if (kind === "stone")
    return {
      material: kind,
      totalHits: pick ? 1 : 2,
      yield: pick ? 6 : 4,
      required: null,
    };
  if (kind === "copper")
    return {
      material: kind,
      totalHits: copperPick ? 1 : 2,
      yield: 3,
      required: pick ? null : "pick",
    };
  return {
    material: kind,
    totalHits: 2,
    yield: 3,
    required: copperPick ? null : "copperPick",
  };
}

export function harvestInfo(
  state: FrontierState,
  nodeId: string,
): HarvestInfo | null {
  const node = nodes.get(nodeId);
  if (!node || state.depleted.includes(nodeId)) return null;
  return {
    ...technique(state.tools, node.kind),
    hits: state.work?.nodeId === nodeId ? state.work.hits : 0,
  };
}

// Remember the order in which sites were worked. When a whole seam or forest
// has been explored its oldest site renews, even across saved sessions.
function exhaust(depleted: string[], node: ResourceNode) {
  const next = [...depleted, node.id];
  const exhausted = new Set(next);
  if (
    RESOURCE_NODES.some(
      (other) => other.kind === node.kind && !exhausted.has(other.id),
    )
  )
    return next;
  const first = next.find((id) => nodes.get(id)?.kind === node.kind);
  return next.filter((id) => id !== first);
}

export function harvest(state: FrontierState, nodeId: string): CraftResult {
  const info = harvestInfo(state, nodeId);
  if (!info) return result(state, "blocked", "Bir ağaca veya kayaya yaklaş.");
  if (info.required)
    return result(
      state,
      "blocked",
      `Önce ${TOOLS[info.required].name.toLocaleLowerCase("tr")} yap.`,
    );
  const amount = Math.min(info.yield, STOCK_LIMIT - state.bag[info.material]);
  if (!amount) return result(state, "blocked", "Çantanda yer aç.");
  const hits = info.hits + 1;
  if (hits < info.totalHits) {
    const after = { ...state, work: { nodeId, hits } };
    return result(after, "strike", `${info.totalHits - hits} vuruş kaldı.`);
  }
  const bag = {
    ...state.bag,
    [info.material]: state.bag[info.material] + amount,
  };
  const depleted = exhaust(state.depleted, nodes.get(nodeId)!);
  return result(
    { ...state, bag, depleted, work: null },
    "harvest",
    `+${amount} ${MATERIALS[info.material].name.toLocaleLowerCase("tr")}`,
  );
}

export function makeTool(state: FrontierState, id: ToolId): CraftResult {
  const recipe = TOOLS[id];
  if (state.tools.includes(id))
    return result(state, "blocked", "Bu alet çantanda.");
  if (!canAfford(state.bag, recipe.cost))
    return result(state, "blocked", missing(state.bag, recipe.cost));
  const next = {
    ...state,
    bag: changeBag(state.bag, recipe.cost, -1),
    tools: [...state.tools, id],
    work: null,
  };
  return result(next, "craft", `${recipe.name} hazır.`);
}

// Opposite faces of neighbouring squares address one physical wall.
function slot(part: Part): string {
  const { kind, gx, gz, rotation } = part;
  if (kind === "floor" || kind === "roof") return `${kind}/${gx}/${gz}`;
  if (rotation === 0 || rotation === 2)
    return `z/${gx}/${gz + (rotation === 0 ? 1 : 0)}`;
  return `x/${gx + (rotation === 1 ? 1 : 0)}/${gz}`;
}

function decodePart(value: unknown): Part | null {
  if (!isRecord(value)) return null;
  const { kind, gx, gz, rotation } = value;
  if (
    typeof kind !== "string" ||
    !Object.hasOwn(PARTS, kind) ||
    typeof gx !== "number" ||
    !Number.isSafeInteger(gx) ||
    typeof gz !== "number" ||
    !Number.isSafeInteger(gz) ||
    !canBuildAt(gx, gz) ||
    (rotation !== 0 && rotation !== 1 && rotation !== 2 && rotation !== 3)
  )
    return null;
  const part: Part = { kind: kind as PartKind, gx, gz, rotation };
  if (kind === "door" && value.open === true) part.open = true;
  return part;
}

function sameCell(a: Part, b: Part) {
  return a.gx === b.gx && a.gz === b.gz;
}

export function placePart(state: FrontierState, requested: Part): CraftResult {
  const part = decodePart(requested);
  if (!part) return result(state, "blocked", "Yapı arsasına git.");
  if (part.kind === "door") delete part.open;
  const position = slot(part);
  if (state.parts.some((other) => slot(other) === position))
    return result(state, "blocked", "Burada bir parça var.");
  if (
    part.kind !== "floor" &&
    !state.parts.some(
      (other) => other.kind === "floor" && sameCell(other, part),
    )
  ) {
    return result(state, "blocked", "Önce buraya zemin koy.");
  }
  const { name, cost } = PARTS[part.kind];
  if (!canAfford(state.bag, cost))
    return result(state, "blocked", missing(state.bag, cost));
  return result(
    {
      ...state,
      parts: [...state.parts, part],
      bag: changeBag(state.bag, cost, -1),
    },
    "place",
    `${name} yerinde.`,
  );
}

function findPart(state: FrontierState, part: Part) {
  const position = slot(part);
  return state.parts.find(
    (other) => other.kind === part.kind && slot(other) === position,
  );
}

export function removePart(state: FrontierState, part: Part): CraftResult {
  const installed = findPart(state, part);
  if (!installed)
    return result(state, "blocked", "Sökmek için bir parçaya bak.");
  if (
    installed.kind === "floor" &&
    state.parts.some(
      (other) => other !== installed && sameCell(other, installed),
    )
  ) {
    return result(state, "blocked", "Önce zeminin üstündeki parçaları sök.");
  }
  const bag = changeBag(state.bag, PARTS[installed.kind].cost, 1);
  if (materials.some((id) => bag[id] > STOCK_LIMIT))
    return result(state, "blocked", "Çantanda yer aç.");
  const parts = state.parts.filter((other) => other !== installed);
  return result(
    { ...state, bag, parts },
    "remove",
    "Malzemeler çantana döndü.",
  );
}

export function toggleDoor(state: FrontierState, part: Part): CraftResult {
  const installed = findPart(state, part);
  if (installed?.kind !== "door")
    return result(state, "blocked", "Kapıya yaklaş.");
  const open = !installed.open;
  const door = { ...installed };
  if (open) door.open = true;
  else delete door.open;
  const parts = state.parts.map((other) =>
    other === installed ? door : other,
  );
  return result(
    { ...state, parts },
    "door",
    open ? "Kapı açıldı." : "Kapı kapandı.",
  );
}

export function restoreFrontier(raw: unknown): FrontierState {
  const state = freshFrontier();
  if (!isRecord(raw) || raw.version !== 1) return state;
  if (isRecord(raw.bag)) {
    for (const id of materials) {
      const n = raw.bag[id];
      if (typeof n === "number" && Number.isFinite(n))
        state.bag[id] = Math.max(0, Math.min(STOCK_LIMIT, Math.floor(n)));
    }
  }
  if (Array.isArray(raw.tools)) {
    state.tools = [
      ...new Set(
        raw.tools.filter(
          (id): id is ToolId =>
            typeof id === "string" && Object.hasOwn(TOOLS, id),
        ),
      ),
    ];
  }
  if (Array.isArray(raw.depleted)) {
    for (const id of new Set(raw.depleted)) {
      const node = typeof id === "string" ? nodes.get(id) : undefined;
      if (node) state.depleted = exhaust(state.depleted, node);
    }
  }
  if (Array.isArray(raw.parts)) {
    const parts = raw.parts
      .slice(0, PART_LIMIT)
      .map(decodePart)
      .filter((p): p is Part => p !== null);
    const foundations = new Set(
      parts.filter((p) => p.kind === "floor").map((p) => `${p.gx}/${p.gz}`),
    );
    const occupied = new Set<string>();
    state.parts = parts.filter((part) => {
      const position = slot(part);
      if (occupied.has(position) || !foundations.has(`${part.gx}/${part.gz}`))
        return false;
      occupied.add(position);
      return true;
    });
  }
  if (
    isRecord(raw.work) &&
    typeof raw.work.nodeId === "string" &&
    typeof raw.work.hits === "number"
  ) {
    const { nodeId, hits } = raw.work;
    const info = harvestInfo(state, nodeId);
    if (
      info &&
      !info.required &&
      Number.isInteger(hits) &&
      hits > 0 &&
      hits < info.totalHits
    )
      state.work = { nodeId, hits };
  }
  return state;
}
