import { describe, expect, it } from "vitest";
import {
  freshFrontier,
  harvest,
  harvestInfo,
  makeTool,
  placePart,
  removePart,
  restoreFrontier,
  toggleDoor,
  type FrontierState,
} from "./craft";
import {
  RESOURCE_NODES,
  type Part,
  type PartKind,
  type ResourceKind,
} from "./terrain";

function site(kind: ResourceKind, index = 0) {
  return RESOURCE_NODES.filter((node) => node.kind === kind)[index].id;
}

function collect(world: FrontierState, id: string) {
  let result = harvest(world, id);
  while (result.event === "strike") result = harvest(result.state, id);
  expect(result.event).toBe("harvest");
  return result.state;
}

function part(kind: PartKind, rotation: Part["rotation"] = 0): Part {
  return { kind, gx: -7, gz: 0, rotation };
}

describe("Orman Vadisi'nde kaynaklar ve ev", () => {
  it("boş çantadan başlayıp ağacı keser, aletleri üretir, madeni işler ve kapılı bir ev kurar", () => {
    let world = freshFrontier();
    expect(harvest(world, site("copper")).state).toBe(world);
    expect(makeTool(world, "pick").state).toBe(world);
    world = collect(world, site("tree"));
    world = collect(world, site("stone"));
    expect(world.bag).toEqual({ wood: 6, stone: 4, copper: 0, iron: 0 });

    world = makeTool(makeTool(world, "axe").state, "pick").state;
    expect(makeTool(world, "pick").state).toBe(world);
    expect(harvest(world, site("tree", 1)).event).toBe("harvest");
    world = collect(world, site("tree", 1));
    world = collect(world, site("copper"));
    expect(harvest(world, site("iron")).state).toBe(world);
    world = makeTool(world, "copperPick").state;
    expect(harvest(world, site("copper", 1)).event).toBe("harvest");
    world = collect(world, site("iron"));
    world = makeTool(world, "ironAxe").state;
    expect(harvestInfo(world, site("tree", 2))?.yield).toBe(12);

    const house = [
      part("floor"),
      part("door"),
      part("window", 1),
      part("wall", 2),
      part("wall", 3),
      part("roof"),
    ];
    for (const piece of house) {
      const action = placePart(world, piece);
      expect(action.event).toBe("place");
      world = action.state;
    }
    expect(world.bag).toEqual({ wood: 0, stone: 0, copper: 0, iron: 1 });
    world = toggleDoor(world, part("door")).state;
    expect(world.parts[1].open).toBe(true);
    const restored = restoreFrontier(JSON.parse(JSON.stringify(world)));
    expect(restored).toEqual(world);
    const closed = toggleDoor(restored, part("door")).state;
    expect(closed.parts[1].open).toBeFalsy();
    expect(restoreFrontier(closed)).toEqual(closed);
  });

  it("yarım vuruşu saklar, başka kayaya geçince hedefi değiştirir ve aynı tomruğu iki kez vermez", () => {
    let world = harvest(freshFrontier(), site("tree")).state;
    expect(restoreFrontier(world)).toEqual(world);
    world = harvest(world, site("stone")).state;
    expect(world.work).toEqual({ nodeId: site("stone"), hits: 1 });
    expect(harvestInfo(world, site("tree"))?.hits).toBe(0);
    world = collect(world, site("stone"));
    expect(harvest(world, site("stone")).state).toBe(world);
    expect(harvest(world, "olmayan-damar").state).toBe(world);
    expect(harvestInfo(world, site("stone"))).toBeNull();
  });

  it("komşu zeminler bir kenarı paylaşır, söküm yalnız bir kez hakiki parçanın maliyetini verir", () => {
    let world = freshFrontier();
    world.bag = { wood: 10, stone: 3, copper: 2, iron: 0 };
    const first = part("floor"),
      next = { ...first, gz: first.gz + 1 };
    const door = part("door", 0),
      shared = { ...next, kind: "window", rotation: 2 } as const;
    expect(placePart(world, door).state).toBe(world);
    expect(placePart(world, { ...first, gx: 2000 }).state).toBe(world);
    world = placePart(placePart(world, first).state, next).state;
    const bag = { ...world.bag };
    world = placePart(world, door).state;
    expect(placePart(world, shared).state).toBe(world);
    expect(removePart(world, shared).state).toBe(world);
    expect(removePart(world, first).state).toBe(world);
    world = removePart(world, { ...shared, kind: "door" }).state;
    expect(world.bag).toEqual(bag);
    expect(removePart(world, door).state).toBe(world);
    world = removePart(world, next).state;
    world = removePart(world, first).state;
    expect(world.bag).toEqual({ wood: 10, stone: 3, copper: 2, iron: 0 });
    expect(world.parts).toEqual([]);
  });

  it("bir cevher türünün son damarına ulaşıldığında en eski damarı yeniden açar", () => {
    let world = freshFrontier();
    world.tools = ["copperPick"];
    const seams = RESOURCE_NODES.filter((n) => n.kind === "copper");
    expect(seams.length).toBeGreaterThan(1);
    for (const seam of seams) world = collect(world, seam.id);
    expect(world.depleted).toEqual(seams.slice(1).map((n) => n.id));
    world = restoreFrontier(world);
    world = collect(world, seams[0].id);
    expect(world.depleted).not.toContain(seams[1].id);
  });

  it("bozuk kayıttan geçerli parça ve kaynakları geri alır, sınır dışı veya desteksiz parçaları atar", () => {
    const floor = part("floor");
    const door = { ...part("door"), open: true };
    const broken = {
      version: 1,
      bag: { wood: -3, stone: 4.8, iron: Infinity, copper: 1e10 },
      tools: ["axe", "axe", "__proto__", "kazma"],
      work: { nodeId: site("tree"), hits: 500 },
      depleted: [site("tree"), site("tree"), "hayalet", {}],
      parts: [
        null,
        { ...door, gx: NaN },
        { ...door, gx: -8 },
        { ...floor, kind: "constructor" },
        { ...floor, rotation: 5 },
        door,
        floor,
        floor,
        part("wall"),
      ],
    };
    const recovered = restoreFrontier(broken);
    expect(recovered).toEqual({
      version: 1,
      bag: { wood: 0, stone: 4, copper: 9999, iron: 0 },
      tools: ["axe"],
      work: null,
      depleted: [site("tree")],
      parts: [door, floor],
    });
    expect(restoreFrontier({ ...broken, version: 25 })).toEqual(
      freshFrontier(),
    );
    expect(restoreFrontier(undefined)).toEqual(freshFrontier());
    expect(
      restoreFrontier({
        ...broken,
        parts: "?",
        depleted: 1,
        bag: null,
        tools: false,
      }).parts,
    ).toEqual([]);
  });
});
