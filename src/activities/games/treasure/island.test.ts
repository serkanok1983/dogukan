import { describe, expect, it } from "vitest";
import { finds, huntStep, startHunt } from "./island";
const rest = { x: 0, forward: 0, jump: false, dig: false };

describe("Sedef Koyu", () => {
  it("on emanete gerçek yürüyüş ve kazıyla ulaşılır, eski kazı tekrar sayılmaz", () => {
    const s = startHunt();
    const paths: [number, number][][] = [
      [],
      [],
      [[9, 2]],
      [
        [9, 10.7],
        [-1, 10.7],
      ],
      [
        [-1, 10],
        [-9, 10],
      ],
      [[-5, 7]],
      [],
      [
        [-10, -1],
        [-6, 6],
        [5, 10.8],
      ],
      [
        [5, 10],
        [9, 10],
      ],
      [
        [8, 10],
        [-5, 6],
        [-5, -5],
        [-10, -7],
      ],
    ];
    let finishes = 0;
    function walkTo(x: number, z: number, search: boolean) {
      for (let frame = 0; frame < 600; frame++) {
        const dx = x - s.x,
          dz = z - s.z,
          d = Math.hypot(dx, dz);
        const atMark = d < (search ? 1.4 : 0.4);
        if (atMark && !search) return;
        const events = huntStep(
          s,
          {
            x: atMark ? 0 : dx / d,
            forward: atMark ? 0 : dz / d,
            jump: !atMark && frame % 48 === 0,
            dig: atMark,
          },
          1 / 60,
        );
        if (events.includes("finish")) finishes++;
        if (events.includes("found")) return;
      }
      throw new Error(`Ulaşılamayan işaret: ${x}, ${z}`);
    }
    for (const [i, target] of finds.entries()) {
      for (const [x, z] of paths[i]) walkTo(x, z, false);
      walkTo(target.x, target.z, true);
      expect(s.count).toBe(i + 1);
      for (let i = 0; i < 55; i++) huntStep(s, { ...rest, dig: true }, 1 / 60);
      expect(s.count).toBe(i + 1);
    }
    expect(finishes).toBe(1);
  });
  it("kayıt bir sonraki ipucundan sürer, bozuk kayıt yeni kıyıdan başlar", () => {
    const s = startHunt(4);
    expect(s.count).toBe(4);
    expect(s.x).toBe(finds[3].x);
    expect(s.z).toBe(finds[3].z);
    for (const damaged of [-5, 2.5, {}, Number.NaN])
      expect(startHunt(damaged).count).toBe(0);
  });
});
