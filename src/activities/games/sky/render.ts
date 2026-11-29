import { type Mesh } from "./geometry";
import { createSceneLayer, type Camera } from "./sceneLayer";
import { bridgeMesh, movingWorld, PALETTE, scenery } from "./mesh";
import type { SkyWorld, Stage } from "./world";

export type { Camera, Layer } from "./sceneLayer";

type SkyRenderer = {
  draw: (world: SkyWorld, yaw: number, time: number) => void;
  dispose: () => void;
};
export function createSkyRenderer(
  canvas: HTMLCanvasElement,
): SkyRenderer | null {
  const layer = createSceneLayer(canvas);
  if (!layer) return null;
  let finaleStartedAt: number | undefined;
  let currentStage: Stage | undefined,
    built = -1,
    lastTime = -1,
    focusY = 0,
    flightFrame = 0,
    actionFrame = 0,
    cameraReach = 6;
  const reducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  let terrain: Float32Array = new Float32Array(),
    bridges: Float32Array = new Float32Array();
  return {
    draw(world, yaw, time) {
      if (!canvas.width || !canvas.height) return;
      const stageChanged = currentStage !== world.stage;
      if (
        (world.stage.biome === "chime" ||
          world.stage.biome === "post" ||
          world.stage.biome === "kelp" ||
          world.stage.biome === "falls" ||
          world.stage.biome === "phosphor") &&
        world.storyDone.every(Boolean)
      ) {
        // Keep a restored journey's animals and letters in their final positions.
        if (stageChanged || time < lastTime) finaleStartedAt = time - 30;
        else finaleStartedAt ??= time;
      } else finaleStartedAt = undefined;
      if (stageChanged) {
        currentStage = world.stage;
        terrain = new Float32Array(scenery(world.stage));
        built = -1;
      }
      if (built !== world.built) {
        built = world.built;
        const mesh: Mesh = [];
        world.stage.bridge.slice(0, built).forEach((b) => bridgeMesh(mesh, b));
        bridges = new Float32Array(mesh);
      }
      const p = world.player,
        w = canvas.width,
        h = canvas.height;
      const dt = Math.min(0.12, Math.max(0, time - lastTime));
      if (
        stageChanged ||
        lastTime < 0 ||
        time < lastTime ||
        Math.abs(focusY - p.y) > 4
      )
        focusY = p.y;
      else
        focusY +=
          (p.y - focusY) * (1 - Math.exp(-Math.min(0.12, time - lastTime) * 6));
      lastTime = time;
      const sine = Math.sin(yaw),
        cosine = Math.cos(yaw);
      const airFrame = p.flying ? 1 : p.gliding ? 0.65 : p.climbing ? 0.24 : 0;
      flightFrame = stageChanged
        ? airFrame
        : flightFrame + (airFrame - flightFrame) * (1 - Math.exp(-dt * 6));
      const reduced = reducedMotion();
      const burstTarget =
        !reduced && (p.action === "dash" || p.action === "uppercut") ? 1 : 0;
      actionFrame = stageChanged
        ? 0
        : actionFrame + (burstTarget - actionFrame) * (1 - Math.exp(-dt * 12));
      const slamQuake =
        !reduced && p.slamTime > 0
          ? Math.sin(p.slamTime * 54) * (p.slamTime / 0.36) * 0.22
          : 0;
      const towerFinale = world.stage.biome === "phosphor";
      let finaleView = 0;
      if (
        (world.stage.biome === "post" || towerFinale) &&
        finaleStartedAt !== undefined
      ) {
        const beacon = world.stage.beacon;
        const dx = beacon.x - p.x,
          dz = beacon.z - p.z;
        const targetX = dx + (towerFinale ? 3.75 : 0),
          targetZ = dz + 8.1;
        const alignment =
          (sine * targetX + cosine * targetZ) /
          (Math.hypot(targetX, targetZ) || 1);
        const facing = Math.min(1, Math.max(0, (alignment - 0.67) / 0.27));
        const approach = Math.min(
          1,
          Math.max(0, (21 - Math.hypot(dx, dz)) / 12),
        );
        const elapsed = time - finaleStartedAt;
        const reveal = towerFinale ? elapsed : (elapsed - 3) / 5;
        finaleView = approach * facing * Math.min(1, Math.max(0, reveal));
      }
      // Keep the bear and the completed landmark in the gap between the mobile controls.
      const towerPullback = w > h ? 2.95 : 1.65;
      const towerTilt = w > h ? 0.191 : 0.113;
      const requested =
        (w < h ? 6.25 : 5.95) +
        flightFrame * 1.2 +
        actionFrame * 0.48 +
        finaleView * (towerFinale ? towerPullback : w > h ? 4.25 : 1.55);
      const eyeHeight = 3.7 + flightFrame * 0.72 + slamQuake;
      let clear = requested;
      // When orbiting a climb, shorten the camera arm before it enters the wall.
      for (const wall of world.stage.walls) {
        for (let step = 1; step <= 12; step++) {
          const distance = (requested * step) / 12;
          const x = p.x - sine * distance,
            z = p.z - cosine * distance;
          const y = p.y + 1 + ((focusY + eyeHeight - p.y - 1) * step) / 12;
          if (
            y < wall.y + 0.16 &&
            y > wall.y - wall.h &&
            Math.abs(x - wall.x) < wall.w / 2 + 0.1 &&
            Math.abs(z - wall.z) < wall.d / 2 + 0.1
          ) {
            clear = Math.min(clear, Math.max(0.2, distance - requested / 12));
            break;
          }
        }
      }
      cameraReach =
        stageChanged || cameraReach > clear
          ? clear
          : cameraReach + (clear - cameraReach) * (1 - Math.exp(-dt * 8));
      const behind = cameraReach,
        retracted = 1 - behind / requested;
      const camera: Camera = {
        x: p.x - sine * behind,
        y: focusY + eyeHeight,
        z: p.z - cosine * behind,
        sine,
        cosine,
        pitch:
          0.31 +
          0.07 * flightFrame +
          retracted * 1.08 -
          finaleView * (towerFinale ? towerTilt : w > h ? 0.405 : 0.235),
        focal: Math.min(h * 0.88, w * 1.14),
        w,
        h,
      };
      layer.draw(
        camera,
        PALETTE[world.stage.biome],
        terrain,
        bridges,
        new Float32Array(
          movingWorld(
            world,
            time,
            yaw,
            finaleStartedAt === undefined ? 0 : time - finaleStartedAt,
          ),
        ),
      );
    },
    dispose: () => layer.dispose(),
  };
}
