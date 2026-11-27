import { describe, expect, it } from "vitest";
import { attackGround, healingHeart, protectiveShield } from "../encounterMesh";
import { createWorld, GUARDIAN_RADIUS, TARGET_TIMES } from "../world";

describe("karşılaşma işaretleri", () => {
  it("muhafızın uyarısı gerçek vuruş sınırına ulaşır ve dinlenirken kaybolur", () => {
    const target = createWorld(1).targets.find(t => t.kind === "guardian")!;
    target.phase = "warn";
    target.phaseTime = TARGET_TIMES.guardian.warn;
    const mesh: number[] = [];
    attackGround(mesh, target);
    let farthest = 0;
    for (let i = 0; i < mesh.length; i += 6) {
      farthest = Math.max(farthest, Math.hypot(mesh[i] - target.x, mesh[i + 2] - target.z));
    }
    expect(farthest).toBeCloseTo(GUARDIAN_RADIUS);
    target.phase = "rest";
    mesh.length = 0;
    attackGround(mesh, target);
    expect(mesh).toHaveLength(0);
  });

  it("kalp alınana kadar görünür; koruma kalkınca ayının çizgisi silinir", () => {
    const world = createWorld();
    const mesh: number[] = [];
    healingHeart(mesh, world, 0, 0);
    expect(mesh.length).toBeGreaterThan(0);
    mesh.length = 0;
    world.heartTaken = true;
    healingHeart(mesh, world, 0, 0);
    expect(mesh).toHaveLength(0);
    world.invulnerableTime = 0.8;
    protectiveShield(mesh, world, 0);
    expect(mesh.length).toBeGreaterThan(0);
    mesh.length = 0;
    world.invulnerableTime = 0;
    protectiveShield(mesh, world, 0);
    expect(mesh).toHaveLength(0);
  });
});
