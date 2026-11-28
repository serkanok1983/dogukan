import { describe, expect, it } from "vitest";
import {
  aimAt,
  buildCell,
  createScene,
  createWalker,
  eye,
  jumpWalker,
  nearbyResource,
  playerIntersects,
  updateWalker,
  type Scene,
  type Walker,
} from "./movement";
import {
  canBuildAt,
  groundAt,
  gridCenter,
  RESOURCE_NODES,
  type Part,
} from "./terrain";
import { landscapeMesh, objectMesh } from "./scenery";
const empty = createScene(new Set(), []);
function walkTo(p: Walker, scene: Scene, x: number, z: number) {
  for (let frame = 0; frame < 850; frame++) {
    if (Math.hypot(x - p.x, z - p.z) < 0.18) break;
    p.yaw = Math.atan2(x - p.x, z - p.z);
    updateWalker(p, { forward: 1, strafe: 0 }, 1 / 60, scene);
  }
}
describe("orman rotaları ve yapı geometrisi", () => {
  it("başlangıçtaki çama erişir, kesilince nişan ve gövde kalkar", () => {
    const p = createWalker();
    const first = aimAt(p, empty);
    expect(first).toMatchObject({ kind: "resource", id: RESOURCE_NODES[0].id });
    const harvested = createScene(new Set([RESOURCE_NODES[0].id]), []);
    expect(aimAt(p, harvested)).not.toMatchObject({ id: RESOURCE_NODES[0].id });
    walkTo(p, harvested, 0, 4.2);
    expect(p.z).toBeGreaterThan(4);
    expect(landscapeMesh().length).toBeGreaterThan(1000);
    expect(objectMesh(harvested).length).toBeLessThan(objectMesh(empty).length);
  });
  it("taşa yürür, köprüden geçer ve galerideki demir damarına nişan alır", () => {
    const p = createWalker();
    for (const [x, z] of [
      [2, 2],
      [6, 4],
      [7.5, 8],
      [20, 8],
      [24, 12],
      [24, 17.3],
    ]) {
      walkTo(p, empty, x, z);
      expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.25);
    }
    const iron = RESOURCE_NODES.find((n) => n.kind === "iron")!;
    const dist = Math.hypot(iron.x - p.x, iron.z - p.z);
    p.yaw = Math.atan2(iron.x - p.x, iron.z - p.z);
    p.pitch = Math.atan2(eye(p) - 0.76, dist);
    expect(aimAt(p, empty)).toMatchObject({ kind: "resource", id: iron.id });
  });
  it("yan banktan taş basamağa çıkıp köprü girişine döner", () => {
    const p = createWalker({ x: 7.7, z: 5.3, yaw: 0, pitch: 0 }, empty);
    walkTo(p, empty, 7.8, 7.9);
    expect(p.z).toBeGreaterThan(7.6);
    walkTo(p, empty, 13, 8);
    expect(p.y).toBeCloseTo(0.24);
  });
  it("şantiyeye yürüyüp bir karo seçer ve açık kapıdan çatının altına girer", () => {
    const p = createWalker();
    walkTo(p, empty, -14, 3);
    p.pitch = 0.68;
    const cell = buildCell(p, empty)!;
    expect(canBuildAt(cell.gx, cell.gz)).toBe(true);
    const layout: Part[] = [
      "floor",
      "roof",
      "door",
      "window",
      "wall",
      "wall",
    ].map((kind, i) => ({
      ...cell,
      kind: kind as Part["kind"],
      rotation: ([0, 0, 0, 1, 2, 3] as const)[i],
    }));
    const shut = createScene(new Set(), layout);
    const { x, z } = gridCenter(cell.gx, cell.gz);
    const outside = () =>
      createWalker({ x, z: z + 2.4, yaw: Math.PI, pitch: 0 }, shut);
    const closed = outside();
    walkTo(closed, shut, x, z);
    expect(closed.z).toBeGreaterThan(z + 1);
    expect(aimAt(closed, shut)).toMatchObject({
      kind: "part",
      part: { kind: "door" },
    });
    const open = createScene(
      new Set(),
      layout.map((b) => (b.kind === "door" ? { ...b, open: true } : b)),
    );
    const guest = outside();
    walkTo(guest, open, x, z);
    expect(Math.abs(guest.z - z)).toBeLessThan(0.25);
    expect(guest.y).toBeCloseTo(0.18);
    expect(playerIntersects(guest, layout[1])).toBe(false);
    guest.yaw = Math.PI / 2;
    guest.pitch = 0;
    // To the side of the centre mullion the opening is transparent.
    guest.z = z + 0.36;
    expect(aimAt(guest, open)?.kind).not.toBe("part");
    expect(jumpWalker(guest)).toBe(true);
    let highest = guest.y;
    for (let i = 0; i < 90; i++) {
      updateWalker(guest, { forward: 0, strafe: 0 }, 1 / 60, open);
      highest = Math.max(highest, guest.y);
    }
    expect(highest).toBeLessThanOrEqual(2.58 - 1.72 + 0.01);
  });
  it("arkadaki kaynağı açıkta seçer, kapalı duvarın ardından hasat etmez", () => {
    const first = RESOURCE_NODES[0],
      p = createWalker();
    expect(nearbyResource(p, empty)).toMatchObject({ id: first.id });
    const obstruction: Part = { kind: "wall", gx: 0, gz: 0, rotation: 0 };
    p.x = 0.27;
    expect(nearbyResource(p, createScene(new Set(), [obstruction]))).toBeNull();
    expect(groundAt(14, 8)).toBeLessThan(-0.6);
  });
});
