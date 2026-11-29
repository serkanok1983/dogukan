import { describe, expect, it } from "vitest";
import {
  CASTLES,
  createCastle,
  fireOrSpecial,
  setAimPull,
  stepCastle,
} from "../slingshot/castle";
import {
  VALLEYS,
  createRailway,
  stepRailway,
  toggleDrawbridge,
  toggleSpecificSwitch,
} from "../express/railway";
import {
  RESCUE_ZONES,
  createRescueZone,
  releaseWater,
  stepChopper,
  toggleRope,
} from "../chopper/rescueSim";
import {
  MARBLE_STAGES,
  createContraption,
  flipSelectedRamp,
  releaseMarbleStream,
  stepContraption,
} from "../marble/contraption";
import {
  DIVES,
  createDive,
  pulseSonar,
  stepDive,
  triggerClaw,
} from "../submarine/reef";

describe("Yeni Atari Salonu oyun motorları", () => {
  it("Sapan Kalesi: beş kale yüklenir, sapan fırlatır ve havada üçlü tohum ayrılır", () => {
    expect(CASTLES).toHaveLength(5);
    const w = createCastle(1); // Buz Köprüsü ilk mermi: triple
    setAimPull(w, -64, 24);
    expect(fireOrSpecial(w)).toEqual(["launch"]);
    expect(w.shots).toHaveLength(1);
    stepCastle(w, 0.1);
    expect(fireOrSpecial(w)).toEqual(["split"]);
    expect(w.shots).toHaveLength(3);
    for (let i = 0; i < 120; i++) stepCastle(w, 1 / 60);
    expect(w.score).toBeGreaterThan(0);
  });

  it("Buharlı Ekspres: tren yük makasından vagon alır, köprüde bekler ve garda teslim eder", () => {
    expect(VALLEYS).toHaveLength(4);
    const w = createRailway(1); // İkiz Köprü (hasBridge: true)
    expect(w.bridgeDown).toBe(false);
    // Yük rampasından vagon alana kadar ilerle
    for (let i = 0; i < 240 && w.wagons.length === 0; i++) {
      stepRailway(w, 1 / 60);
    }
    expect(w.wagons).toHaveLength(1);
    // Köprü önünde nazikçe durur
    for (let i = 0; i < 300 && !w.waitingAtBridge; i++) {
      stepRailway(w, 1 / 60);
    }
    expect(w.waitingAtBridge).toBe(true);
    toggleDrawbridge(w);
    toggleSpecificSwitch(w, "station");
    for (let i = 0; i < 360 && w.delivered === 0; i++) {
      stepRailway(w, 1 / 60);
    }
    expect(w.delivered).toBe(1);
    expect(w.score).toBeGreaterThanOrEqual(155);
  });

  it("Kurtarma Helikopteri: dumanı suyla söndürür, halatla dostları alıp H pistine indirir", () => {
    expect(RESCUE_ZONES).toHaveLength(4);
    const w = createRescueZone(0);
    // İlk dumanın üstüne uç ve su serp
    w.x = w.smokes[0].x;
    w.y = w.smokes[0].y - 60;
    releaseWater(w);
    for (let i = 0; i < 40; i++) stepChopper(w, 0, 0, 1 / 60);
    expect(w.smokes[0].heat).toBe(0);

    // Hayvanları al ve piste dön
    toggleRope(w);
    for (const animal of w.animals) {
      w.x = animal.x;
      w.y = animal.y - 72;
      for (let i = 0; i < 20; i++) stepChopper(w, 0, 0, 1 / 60);
    }
    expect(w.aboard).toBe(2);
    const pad = w.spec.ledges[0];
    w.x = pad.x + pad.w / 2;
    w.y = pad.y - 24;
    stepChopper(w, 0, 0, 1 / 60);
    expect(w.won).toBe(true);
  });

  it("Melodi Bilyeleri: beş parkurun tamamında oluklar çevrilince bilyeler çanları çaldırıp huniye girer", () => {
    expect(MARBLE_STAGES).toHaveLength(5);
    for (let stage = 0; stage < MARBLE_STAGES.length; stage++) {
      const w = createContraption(stage);
      if (stage === 0) {
        flipSelectedRamp(w);
      } else {
        for (const r of w.ramps) {
          if (r.rotatable) r.state = 1;
        }
      }
      releaseMarbleStream(w);
      for (let i = 0; i < 540 && !w.won; i++) {
        stepContraption(w, 1 / 60);
      }
      expect(w.won, `stage ${stage}`).toBe(true);
      expect(w.chimes.some((c) => c.lit), `stage ${stage} chime`).toBe(true);
    }
  });

  it("Mercan Denizaltısı: sonar canlıları keşfeder, kıskaç batık hazineyi çıkarır", () => {
    expect(DIVES).toHaveLength(3);
    const w = createDive(0);
    for (const cr of w.creatures) {
      w.x = cr.anchorX - 30;
      w.y = cr.anchorY;
      stepDive(w, 0, 0, 1 / 60);
      pulseSonar(w);
    }
    expect(w.creatures.every((c) => c.scanned)).toBe(true);
    for (const rel of w.relics) {
      w.x = rel.x;
      w.y = rel.y - 68;
      triggerClaw(w);
      for (let i = 0; i < 65; i++) stepDive(w, 0, 0, 1 / 60);
    }
    expect(w.won).toBe(true);
  });
});
