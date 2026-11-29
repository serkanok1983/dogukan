import { box, polygon, rotated, type Mesh } from "../sky/geometry";
import {
  poseAlongTrain,
  sampleTrack,
  type CargoColor,
  type RailwayWorld,
} from "./railway";

const CARGO_HEX: Record<CargoColor, string> = {
  amber: "#f59e0b",
  turquoise: "#2dd4bf",
  ruby: "#fb7185",
};

function addSleepersAndRails(
  mesh: Mesh,
  uStart: number,
  uEnd: number,
  steps: number,
  branch: "main" | "siding" | "station",
  skipRiver = false,
) {
  for (let i = 0; i < steps; i++) {
    const u0 = uStart + ((uEnd - uStart) * i) / steps;
    const u1 = uStart + ((uEnd - uStart) * (i + 1)) / steps;
    if (skipRiver && u0 > 0.47 && u1 < 0.53) continue;
    const p0 = sampleTrack(u0, branch);
    const p1 = sampleTrack(u1, branch);
    // Ahşap travers
    box(mesh, p0.x, 0.02, p0.z, 1.08, 0.07, 0.24, "#6b4c35", p0.yaw, "#856046");
    // İki çelik ray şeridi
    for (const side of [-0.34, 0.34]) {
      const a0 = rotated(p0.x, 0.1, p0.z, side - 0.04, 0, 0, p0.yaw);
      const b0 = rotated(p0.x, 0.1, p0.z, side + 0.04, 0, 0, p0.yaw);
      const b1 = rotated(p1.x, 0.1, p1.z, side + 0.04, 0, 0, p1.yaw);
      const a1 = rotated(p1.x, 0.1, p1.z, side - 0.04, 0, 0, p1.yaw);
      polygon(mesh, [a0, b0, b1, a1], "#cbd5e1");
    }
  }
}

function addPineTree(mesh: Mesh, x: number, z: number, scale = 1) {
  box(mesh, x, 0, z, 0.28 * scale, 0.65 * scale, 0.28 * scale, "#6d4c3d");
  box(mesh, x, 0.55 * scale, z, 1.35 * scale, 0.7 * scale, 1.35 * scale, "#2f6f4e", 0.2, "#3f8760");
  box(mesh, x, 1.1 * scale, z, 0.98 * scale, 0.65 * scale, 0.98 * scale, "#3a7d58", 0.5, "#4d996e");
  box(mesh, x, 1.62 * scale, z, 0.56 * scale, 0.55 * scale, 0.56 * scale, "#4d996e", 0.1, "#66b586");
}

export function buildValleyTerrain(world: RailwayWorld): Float32Array {
  const m: Mesh = [];
  const grass = world.spec.grass;

  // Ana vadi tabanı
  polygon(
    m,
    [
      [-18, 0, -14],
      [18, 0, -14],
      [18, 0, 14],
      [-18, 0, 14],
    ],
    grass,
  );

  // Nehir yatağı (batı kıyısında x ≈ -8.4, z ∈ [-3, 3] köprü geçişi)
  if (world.spec.hasBridge) {
    polygon(
      m,
      [
        [-11.2, 0.015, -13.5],
        [-6.2, 0.015, -13.5],
        [-6.8, 0.015, 13.5],
        [-10.6, 0.015, 13.5],
      ],
      "#2994b2",
    );
    // Köprü taş ayakları
    box(m, -8.4, 0, -2.0, 1.5, 0.25, 0.7, "#78716c", 0, "#a8a29e");
    box(m, -8.4, 0, 2.0, 1.5, 0.25, 0.7, "#78716c", 0, "#a8a29e");
  }

  // Ana elips raylar ve iki yan makas hattı
  addSleepersAndRails(m, 0, 1, 68, "main", world.spec.hasBridge);
  addSleepersAndRails(m, 0.12, 0.38, 20, "siding");
  addSleepersAndRails(m, 0.62, 0.88, 20, "station");

  // Kuzey Yük Rampası (u = 0.25, siding)
  const depot = sampleTrack(0.25, "siding");
  box(m, depot.x, 0, depot.z + 1.55, 3.2, 0.42, 1.35, "#8c6239", 0, "#b88756");
  box(m, depot.x - 0.9, 0.42, depot.z + 1.7, 1.1, 0.85, 0.95, "#a16207", 0, "#ca8a04");

  // Güney Saat Kuleli İstasyon (u = 0.75, station)
  const station = sampleTrack(0.75, "station");
  box(m, station.x, 0, station.z - 1.75, 4.2, 0.4, 1.45, "#94a3b8", 0, "#cbd5e1");
  box(m, station.x, 0.4, station.z - 2.05, 3.4, 1.35, 1.1, "#e2e8f0", 0, "#dc2626");
  box(m, station.x + 1.1, 1.75, station.z - 2.05, 0.85, 1.25, 0.85, "#f1f5f9", 0, "#b91c1c");
  box(m, station.x + 1.1, 2.35, station.z - 1.58, 0.42, 0.42, 0.08, "#fef08a");

  // Çam ağaçları ve kayalar
  const trees: [number, number, number][] = [
    [-3.5, -1.8, 1.05],
    [0.5, 1.2, 1.2],
    [3.8, -1.1, 0.95],
    [11.6, -5.5, 1.25],
    [12.2, 4.8, 1.15],
    [-12.8, -5.2, 1.2],
    [-12.4, 5.8, 1.1],
    [5.8, 9.4, 1.1],
    [-5.4, -9.2, 1.15],
  ];
  for (const [tx, tz, sc] of trees) addPineTree(m, tx, tz, sc);

  return new Float32Array(m);
}

function addLocomotive(mesh: Mesh, x: number, z: number, yaw: number, wheelSpin: number) {
  // Şasi
  box(mesh, x, 0.16, z, 0.96, 0.24, 1.95, "#1e293b", yaw, "#334155");
  // Kırmızı kazan ve kabin
  box(mesh, x, 0.4, z + Math.cos(yaw) * 0.28, 0.78, 0.62, 1.18, "#dc2626", yaw, "#ef4444");
  const cabX = x - Math.sin(yaw) * 0.52;
  const cabZ = z - Math.cos(yaw) * 0.52;
  box(mesh, cabX, 0.4, cabZ, 0.92, 0.95, 0.78, "#b91c1c", yaw, "#f59e0b");
  // Kabin pencereleri
  box(mesh, cabX, 0.82, cabZ, 0.96, 0.34, 0.44, "#bae6fd", yaw, "#bae6fd");
  // Altın baca ve ön far
  const stackX = x + Math.sin(yaw) * 0.62;
  const stackZ = z + Math.cos(yaw) * 0.62;
  box(mesh, stackX, 1.0, stackZ, 0.28, 0.48, 0.28, "#334155", yaw, "#f59e0b");
  const lampX = x + Math.sin(yaw) * 0.94;
  const lampZ = z + Math.cos(yaw) * 0.94;
  box(mesh, lampX, 0.62, lampZ, 0.26, 0.26, 0.14, "#fef08a", yaw, "#ffffff");

  // Tekerlekler
  for (const side of [-0.5, 0.5]) {
    for (const axle of [-0.55, 0.1, 0.65]) {
      const wx = x + Math.cos(yaw) * side + Math.sin(yaw) * axle;
      const wz = z - Math.sin(yaw) * side + Math.cos(yaw) * axle;
      box(mesh, wx, 0.08, wz, 0.12, 0.32, 0.32, "#f59e0b", yaw + wheelSpin * 0.1);
    }
  }
}

function addWagon(mesh: Mesh, x: number, z: number, yaw: number, cargo: CargoColor) {
  const hex = CARGO_HEX[cargo];
  box(mesh, x, 0.16, z, 0.88, 0.2, 1.38, "#334155", yaw, "#475569");
  box(mesh, x, 0.36, z, 0.84, 0.52, 1.24, hex, yaw, "#fef9c3");
}

function addSwitchBeacon(
  mesh: Mesh,
  x: number,
  z: number,
  branched: boolean,
  time: number,
) {
  const bob = Math.sin(time * 4.5) * 0.08;
  const color = branched ? "#34d399" : "#fbbf24";
  box(mesh, x, 0, z, 0.34, 0.78, 0.34, "#334155", 0, "#64748b");
  box(mesh, x, 0.85 + bob, z, 0.52, 0.52, 0.52, color, time * 0.9, "#ffffff");
}

export function buildDynamicRailway(world: RailwayWorld): Float32Array {
  const m: Mesh = [];

  // Açılır kapanır nehir köprüsü
  if (world.spec.hasBridge) {
    const lift = (1 - world.bridgeAnim) * 1.15;
    box(
      m,
      -8.4,
      0.06 + lift,
      0,
      1.32,
      0.16,
      3.55,
      world.bridgeDown ? "#b45309" : "#ef4444",
      0,
      world.bridgeDown ? "#d97706" : "#fca5a5",
    );
  }

  // İki makas kulesi
  const sw1 = sampleTrack(0.11, "main");
  addSwitchBeacon(m, sw1.x + 1.15, sw1.z + 0.9, world.sidingSwitch, world.time);
  const sw2 = sampleTrack(0.61, "main");
  addSwitchBeacon(m, sw2.x - 1.15, sw2.z - 0.9, world.stationSwitch, world.time);

  // Rampada bekleyen yük sandığı
  if (world.depotCargo) {
    const depot = sampleTrack(0.25, "siding");
    const bob = Math.sin(world.time * 4) * 0.08;
    box(
      m,
      depot.x,
      0.5 + bob,
      depot.z + 1.2,
      0.66,
      0.66,
      0.66,
      CARGO_HEX[world.depotCargo],
      world.time * 0.7,
      "#ffffff",
    );
  }

  // Lokomotif ve arkasındaki vagonlar
  const loco = poseAlongTrain(world, 0);
  addLocomotive(m, loco.x, loco.z, loco.yaw, world.u * 40);

  world.wagons.forEach((cargo, idx) => {
    const pose = poseAlongTrain(world, (idx + 1) * 0.043);
    addWagon(m, pose.x, pose.z, pose.yaw, cargo);
  });

  // Buhar bulutları
  for (const p of world.puffs) {
    const s = (p.big ? 0.36 : 0.24) + p.age * 0.35;
    box(m, p.x, p.y, p.z, s, s * 0.8, s, "#f8fafc", p.age * 1.5, "#ffffff");
  }

  return new Float32Array(m);
}
