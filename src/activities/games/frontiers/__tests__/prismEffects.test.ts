import { describe, expect, it } from "vitest";
import { makeCitadel, stepCitadel } from "../citadel";

const fire = { forward: 0, turn: 0, fire: true };
const rest = { ...fire, fire: false };
const frame = 1 / 60;

describe("Prizma atışının dünyadaki teması", () => {
  it("kristalde ışığı kırar, taş toplanıncaya kadar hedef olarak kalır", () => {
    const s = makeCitadel();
    const event = stepCitadel(s, fire, frame);
    expect(event).toContain("resonate");
    expect(s.shots[0].hit).toEqual(s.crystals[0]);
    expect(s.shots[0].kind).toBe("crystal");
    expect(s.crystals).toHaveLength(3);
    expect(s.score).toBe(0);
  });
  it("öndeki gözcüde durur ve izi gözcünün geri döndüğü noktaya taşımaz", () => {
    const s = makeCitadel();
    Object.assign(s.wisps[0], { x: 3.2, y: 1.6 });
    Object.assign(s.wisps[1], { x: 2.5, y: 1.5 });
    const event = stepCitadel(s, fire, frame);
    expect(event.filter(e => e === "dispel")).toHaveLength(1);
    expect(s.shots[0].kind).toBe("wisp");
    expect(s.shots[0].hit).toEqual({ x: 2.5, y: 1.5 });
    expect(s.wisps[0].stunned).toBe(0);
    expect(s.wisps[1].stunned).toBeGreaterThan(4);
    expect(s.score).toBe(12);
  });
  it("kapalı koridorda çatlağı gözcüye ulaşmadan ön duvarın yüzüne bırakır", () => {
    const s = makeCitadel();
    Object.assign(s.player, { x: 3.5, y: 1.5, angle: Math.PI / 2 });
    Object.assign(s.wisps[0], { x: 3.5, y: 3.5 });
    const event = stepCitadel(s, fire, frame);
    expect(event).not.toContain("dispel");
    expect(s.shots[0]).toMatchObject({ kind: "wall", hit: { x: 3.5, y: 2 }, normal: { x: 0, y: -1 } });
    const shot = s.shots[0];
    Object.assign(s.player, { x: 2.5, y: 1.5, angle: Math.PI });
    stepCitadel(s, rest, frame);
    expect(s.shots[0]).toBe(shot);
    expect(s.shots[0].hit).toEqual({ x: 3.5, y: 2 });
  });
  it("uzaktaki yüzeye daha geç varır, sürekli atışta süresi dolan izler temizlenir", () => {
    const s = makeCitadel();
    s.crystals = [];
    s.wisps = [];
    stepCitadel(s, fire, frame);
    const far = s.shots[0];
    expect(far.hit).toEqual({ x: 7, y: 1.5 });
    s.player.angle = Math.PI;
    for (let i = 0; i < 27; i++) stepCitadel(s, fire, frame);
    expect(s.shots[1].flight).toBeLessThan(far.flight);
    expect(s.shots[1].hit).toEqual({ x: 1, y: 1.5 });
    for (let i = 0; i < 600; i++) stepCitadel(s, fire, frame);
    expect(s.shots.length).toBeLessThanOrEqual(5);
    for (let i = 0; i < 120; i++) stepCitadel(s, rest, frame);
    expect(s.shots).toEqual([]);
  });
});
