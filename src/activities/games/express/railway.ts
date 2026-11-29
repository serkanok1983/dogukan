export type CargoColor = "amber" | "turquoise" | "ruby";

export type ValleySpec = {
  name: string;
  sky: string;
  horizon: string;
  grass: string;
  quota: number;
  hasBridge: boolean;
};

export const VALLEYS: readonly ValleySpec[] = [
  { name: "Çam Boğazı", sky: "#5ba4cf", horizon: "#fde6bd", grass: "#7ca965", quota: 2, hasBridge: false },
  { name: "İkiz Köprü", sky: "#4a8db7", horizon: "#ffd8a8", grass: "#6ea171", quota: 3, hasBridge: true },
  { name: "Bakır Kanyonu", sky: "#6878a8", horizon: "#f9c593", grass: "#9b845b", quota: 4, hasBridge: true },
  { name: "Yıldız Garı", sky: "#283c66", horizon: "#d99b82", grass: "#567d73", quota: 5, hasBridge: true },
];

export type ExpressEvent =
  | "switch"
  | "bridge"
  | "whistle"
  | "pickup"
  | "deliver"
  | "waitBridge"
  | "chug"
  | "valleyClear";

/**
 * 3B demiryolu parkuru:
 * Ana elips hat `u ∈ [0, 1)` boyunca ilerler.
 * - `u ∈ [0.12, 0.38]`: Kuzey makası açıksa (`sidingSwitch`) tren yük rampası koluna sapar ve `u = 0.25`'te vagon alır.
 * - `u ∈ [0.62, 0.88]`: Güney makası açıksa (`stationSwitch`) tren istasyon peronuna sapar ve `u = 0.75`'te vagonları teslim eder.
 * - `u = 0.50`: Nehir köprüsü (`bridgeDown` false ise tren köprü önünde nazikçe bekler).
 */
export const LOOP_RX = 8.4;
export const LOOP_RZ = 5.4;

const CARGO_ORDER: readonly CargoColor[] = ["amber", "turquoise", "ruby"];

export function createRailway(valleyIndex = 0, score = 0) {
  const idx = ((valleyIndex % VALLEYS.length) + VALLEYS.length) % VALLEYS.length;
  const spec = VALLEYS[idx];
  return {
    valleyIndex: idx,
    spec,
    score,
    u: 0.02,
    speed: 0.115,
    boostTimer: 0,
    sidingSwitch: true,
    stationSwitch: false,
    onSiding: false,
    onStation: false,
    bridgeDown: !spec.hasBridge,
    bridgeAnim: spec.hasBridge ? 0 : 1,
    waitingAtBridge: false,
    wagons: [] as CargoColor[],
    depotCargo: CARGO_ORDER[0] as CargoColor | null,
    depotCooldown: 0,
    cargoSeq: 1,
    delivered: 0,
    won: false,
    time: 0,
    chugAcc: 0,
    puffs: [] as { x: number; y: number; z: number; age: number; big: boolean }[],
  };
}

export type RailwayWorld = ReturnType<typeof createRailway>;

export function sampleTrack(
  uNorm: number,
  branch: "main" | "siding" | "station",
): { x: number; z: number; yaw: number } {
  const u = ((uNorm % 1) + 1) % 1;
  const angle = u * Math.PI * 2;
  let rx = LOOP_RX;
  let rz = LOOP_RZ;

  if (branch === "siding" && u >= 0.12 && u <= 0.38) {
    const t = (u - 0.12) / 0.26;
    const bulge = Math.sin(t * Math.PI);
    rz += bulge * 2.55;
    rx += bulge * 0.6;
  } else if (branch === "station" && u >= 0.62 && u <= 0.88) {
    const t = (u - 0.62) / 0.26;
    const bulge = Math.sin(t * Math.PI);
    rz += bulge * 2.55;
    rx += bulge * 0.6;
  }

  const x = Math.cos(angle) * rx;
  const z = Math.sin(angle) * rz;

  const eps = 0.003;
  const u2 = (u + eps) % 1;
  const a2 = u2 * Math.PI * 2;
  let rx2 = LOOP_RX;
  let rz2 = LOOP_RZ;
  if (branch === "siding" && u2 >= 0.12 && u2 <= 0.38) {
    const b2 = Math.sin(((u2 - 0.12) / 0.26) * Math.PI);
    rz2 += b2 * 2.55;
    rx2 += b2 * 0.6;
  } else if (branch === "station" && u2 >= 0.62 && u2 <= 0.88) {
    const b2 = Math.sin(((u2 - 0.62) / 0.26) * Math.PI);
    rz2 += b2 * 2.55;
    rx2 += b2 * 0.6;
  }
  const dx = Math.cos(a2) * rx2 - x;
  const dz = Math.sin(a2) * rz2 - z;
  return { x, z, yaw: Math.atan2(dx, dz) };
}

export function poseAlongTrain(world: RailwayWorld, uOffset: number) {
  const u = ((world.u - uOffset) % 1 + 1) % 1;
  const branch =
    world.onSiding && u >= 0.12 && u <= 0.38
      ? "siding"
      : world.onStation && u >= 0.62 && u <= 0.88
        ? "station"
        : "main";
  return sampleTrack(u, branch);
}

export function toggleNextSwitch(world: RailwayWorld): ExpressEvent[] {
  if (world.won) return [];
  // Tren vagon taşıyorsa istasyon makasını, boşsa yük makasını önceliklendir ya da sırayla çevir.
  if (world.u >= 0.38 && world.u < 0.86) {
    world.stationSwitch = !world.stationSwitch;
  } else {
    world.sidingSwitch = !world.sidingSwitch;
  }
  return ["switch"];
}

export function toggleSpecificSwitch(
  world: RailwayWorld,
  which: "siding" | "station",
): ExpressEvent[] {
  if (world.won) return [];
  if (which === "siding") world.sidingSwitch = !world.sidingSwitch;
  else world.stationSwitch = !world.stationSwitch;
  return ["switch"];
}

export function toggleDrawbridge(world: RailwayWorld): ExpressEvent[] {
  if (world.won) return [];
  if (!world.spec.hasBridge) return blowWhistle(world);
  world.bridgeDown = !world.bridgeDown;
  if (world.bridgeDown) world.waitingAtBridge = false;
  return ["bridge"];
}

export function blowWhistle(world: RailwayWorld): ExpressEvent[] {
  if (world.won) return [];
  world.boostTimer = 2.6;
  const head = poseAlongTrain(world, 0);
  for (let i = 0; i < 3; i++) {
    world.puffs.push({
      x: head.x,
      y: 1.55 + i * 0.18,
      z: head.z,
      age: 0,
      big: true,
    });
  }
  return ["whistle"];
}

export function stepRailway(world: RailwayWorld, dt: number): ExpressEvent[] {
  const events: ExpressEvent[] = [];
  if (world.won || dt <= 0) return events;
  world.time += dt;
  world.boostTimer = Math.max(0, world.boostTimer - dt);

  const targetBridge = world.bridgeDown ? 1 : 0;
  world.bridgeAnim += (targetBridge - world.bridgeAnim) * Math.min(1, dt * 7);

  if (!world.depotCargo) {
    world.depotCooldown -= dt;
    if (world.depotCooldown <= 0) {
      world.depotCargo = CARGO_ORDER[world.cargoSeq % CARGO_ORDER.length];
      world.cargoSeq += 1;
    }
  }

  // Köprü açıkken tren köprü yaklaşımında nazikçe durur.
  const nearBridge =
    world.spec.hasBridge &&
    !world.bridgeDown &&
    world.u >= 0.445 &&
    world.u <= 0.485;

  if (nearBridge) {
    if (!world.waitingAtBridge) {
      world.waitingAtBridge = true;
      events.push("waitBridge");
    }
  } else {
    world.waitingAtBridge = false;
    const prevU = world.u;
    const rate = world.speed * (world.boostTimer > 0 ? 1.55 : 1);
    const nextU = (prevU + rate * dt) % 1;

    // Makas giriş noktaları
    if (prevU < 0.12 && nextU >= 0.12) {
      world.onSiding = world.sidingSwitch;
    }
    if (prevU < 0.38 && nextU >= 0.38) {
      world.onSiding = false;
    }
    if (prevU < 0.62 && nextU >= 0.62) {
      world.onStation = world.stationSwitch;
    }
    if (prevU < 0.88 && nextU >= 0.88) {
      world.onStation = false;
    }

    // Yük alma noktası (u = 0.25)
    if (
      world.onSiding &&
      prevU < 0.25 &&
      nextU >= 0.25 &&
      world.depotCargo &&
      world.wagons.length < 3
    ) {
      world.wagons.push(world.depotCargo);
      world.depotCargo = null;
      world.depotCooldown = 1.6;
      world.score += 35;
      // Yük alınca istasyon makasını otomatik hazırla ya da oyuncuya kolaylık sağla
      events.push("pickup");
    }

    // İstasyon teslim noktası (u = 0.75)
    if (
      world.onStation &&
      prevU < 0.75 &&
      nextU >= 0.75 &&
      world.wagons.length > 0
    ) {
      const count = world.wagons.length;
      world.wagons = [];
      world.delivered += count;
      world.score += count * 120 + (count > 1 ? (count - 1) * 45 : 0);
      events.push("deliver");
      if (world.delivered >= world.spec.quota) {
        world.won = true;
        world.score += 160;
        events.push("valleyClear");
      }
    }

    world.u = nextU;
    world.chugAcc += rate * dt * 26;
    if (world.chugAcc >= 1) {
      world.chugAcc -= 1;
      const head = poseAlongTrain(world, 0);
      world.puffs.push({
        x: head.x + Math.sin(head.yaw) * 0.45,
        y: 1.48,
        z: head.z + Math.cos(head.yaw) * 0.45,
        age: 0,
        big: world.boostTimer > 0,
      });
      events.push("chug");
    }
  }

  for (const p of world.puffs) {
    p.age += dt;
    p.y += dt * (p.big ? 1.5 : 1.05);
  }
  world.puffs = world.puffs.filter((p) => p.age < 1.1);

  return events;
}
