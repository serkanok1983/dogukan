import { canvasFont } from "@/lib/canvasFont";
import {
  OCEAN_H,
  OCEAN_W,
  VIEW_H,
  VIEW_W,
  type DiveWorld,
} from "./reef";

export function drawCoralSubmarine(
  c: CanvasRenderingContext2D,
  world: DiveWorld,
  reduced = false,
) {
  const camX = Math.max(0, Math.min(OCEAN_W - VIEW_W, world.x - VIEW_W / 2));
  const camY = Math.max(0, Math.min(OCEAN_H - VIEW_H, world.y - VIEW_H / 2));

  // Derinliğe duyarlı okyanus gradyanı
  const ocean = c.createLinearGradient(0, -camY, 0, OCEAN_H - camY);
  ocean.addColorStop(0, world.spec.topColor);
  ocean.addColorStop(1, world.spec.deepColor);
  c.fillStyle = ocean;
  c.fillRect(0, 0, VIEW_W, VIEW_H);

  // Yüzey güneş hüzmeleri
  if (camY < 260) {
    c.save();
    c.globalAlpha = Math.max(0, (260 - camY) / 260) * 0.16;
    c.fillStyle = "#e0f2fe";
    for (let i = 0; i < 5; i++) {
      const rx = ((i * 230 - camX * 0.4) % (VIEW_W + 180)) - 60;
      c.beginPath();
      c.moveTo(rx, 0);
      c.lineTo(rx + 46, 0);
      c.lineTo(rx + 120, VIEW_H);
      c.lineTo(rx + 36, VIEW_H);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  c.save();
  c.translate(-camX, -camY);

  // Yükselen su kabarcıkları
  c.strokeStyle = "rgba(186, 230, 253, 0.45)";
  c.lineWidth = 1.5;
  for (const b of world.bubbles) {
    if (b.x < camX - 20 || b.x > camX + VIEW_W + 20) continue;
    c.beginPath();
    c.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    c.stroke();
  }

  // Deniz tabanı kumu ve sallanan yosunlar
  c.fillStyle = world.spec.sandColor;
  c.beginPath();
  c.moveTo(0, OCEAN_H);
  for (let x = 0; x <= OCEAN_W; x += 60) {
    c.lineTo(x, OCEAN_H - 62 + Math.sin(x * 0.02 + world.diveIndex) * 10);
  }
  c.lineTo(OCEAN_W, OCEAN_H);
  c.closePath();
  c.fill();

  for (let kx = 70; kx < OCEAN_W; kx += 95) {
    const sway = reduced ? 0 : Math.sin(world.time * 2.2 + kx * 0.04) * 10;
    c.strokeStyle = kx % 2 === 0 ? "#10b981" : "#f472b6";
    c.lineWidth = 6;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(kx, OCEAN_H - 56);
    c.quadraticCurveTo(kx + sway, OCEAN_H - 96, kx + sway * 1.3, OCEAN_H - 128);
    c.stroke();
  }

  // Denizaltı fener ışık konisi
  c.save();
  c.translate(world.x + world.facing * 26, world.y + 2);
  c.rotate(world.facing > 0 ? world.beamAngle : Math.PI - world.beamAngle);
  const cone = c.createLinearGradient(0, 0, 210, 0);
  cone.addColorStop(0, "rgba(254, 240, 138, 0.46)");
  cone.addColorStop(1, "rgba(254, 240, 138, 0)");
  c.fillStyle = cone;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(210, -68);
  c.lineTo(210, 68);
  c.closePath();
  c.fill();
  c.restore();

  // Sonar halkası
  if (world.sonarPulse > 0) {
    const prog = 1 - world.sonarPulse;
    c.strokeStyle = `rgba(103, 232, 249, ${world.sonarPulse * 0.75})`;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(world.x, world.y, 24 + prog * 185, 0, Math.PI * 2);
    c.stroke();
  }

  // Batık hazineler
  for (const rel of world.relics) {
    if (rel.collected) continue;
    const glint = reduced ? 0.6 : 0.45 + 0.45 * Math.sin(world.time * 4 + rel.id);
    c.fillStyle = `rgba(254, 240, 138, ${glint * 0.42})`;
    c.beginPath();
    c.arc(rel.x, rel.y - 6, 20, 0, Math.PI * 2);
    c.fill();
    c.font = "28px serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(rel.icon, rel.x, rel.y - 4);
  }

  // Deniz canlıları
  for (const cr of world.creatures) {
    if (cr.scanned) {
      c.strokeStyle = "rgba(110, 231, 183, 0.72)";
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(cr.x, cr.y, 24, 0, Math.PI * 2);
      c.stroke();
    }
    c.font = "32px serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(cr.icon, cr.x, cr.y);
  }

  // Kıskaç kolu
  if (world.clawReach > 1) {
    const tipY = world.y + 22 + world.clawReach;
    c.strokeStyle = "#cbd5e1";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(world.x, world.y + 16);
    c.lineTo(world.x, tipY);
    c.stroke();
    c.strokeStyle = "#fbbf24";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(world.x, tipY + 6, 10, 0.2, Math.PI - 0.2, true);
    c.stroke();
    if (world.carryingRelic) {
      c.font = "24px serif";
      c.textAlign = "center";
      c.fillText(world.carryingRelic, world.x, tipY + 12);
    }
  }

  // Sarı keşif denizaltısı
  c.save();
  c.translate(world.x, world.y);
  c.scale(world.facing, 1);

  // Pervane
  const propH = reduced ? 10 : 4 + Math.abs(Math.sin(world.time * 20)) * 9;
  c.fillStyle = "#f59e0b";
  c.fillRect(-36, -propH, 5, propH * 2);

  // Üst kule ve periskop
  c.fillStyle = "#eab308";
  c.fillRect(-10, -26, 20, 12);
  c.strokeStyle = "#d97706";
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(0, -26);
  c.lineTo(0, -35);
  c.lineTo(8, -35);
  c.stroke();

  // Ana sarı gövde
  c.fillStyle = "#facc15";
  c.beginPath();
  c.ellipse(0, 0, 32, 18, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#b45309";
  c.lineWidth = 2.5;
  c.stroke();

  // Cam lombarlar
  for (const px of [-8, 10]) {
    c.fillStyle = "#bae6fd";
    c.beginPath();
    c.arc(px, -1, 6.5, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#ca8a04";
    c.lineWidth = 2;
    c.stroke();
  }

  // Ön fener lambası
  c.fillStyle = "#fef9c3";
  c.beginPath();
  c.arc(31, 2, 5, 0, Math.PI * 2);
  c.fill();
  c.restore();

  c.restore();

  // Sağ üst mini radar (keşfedilmeyen canlı ve hazinelerin yönü)
  const mapW = 104;
  const mapH = 62;
  const mx = VIEW_W - mapW - 10;
  const my = 10;
  c.fillStyle = "rgba(15, 23, 42, 0.72)";
  c.fillRect(mx, my, mapW, mapH);
  c.strokeStyle = "rgba(125, 211, 252, 0.55)";
  c.lineWidth = 1.5;
  c.strokeRect(mx, my, mapW, mapH);

  for (const cr of world.creatures) {
    c.fillStyle = cr.scanned ? "#34d399" : "#38bdf8";
    c.beginPath();
    c.arc(mx + (cr.x / OCEAN_W) * mapW, my + (cr.y / OCEAN_H) * mapH, 3, 0, Math.PI * 2);
    c.fill();
  }
  for (const rel of world.relics) {
    if (rel.collected) continue;
    c.fillStyle = "#fbbf24";
    c.fillRect(mx + (rel.x / OCEAN_W) * mapW - 2.5, my + (rel.y / OCEAN_H) * mapH - 2.5, 5, 5);
  }
  c.fillStyle = "#ffffff";
  c.beginPath();
  c.arc(mx + (world.x / OCEAN_W) * mapW, my + (world.y / OCEAN_H) * mapH, 3.5, 0, Math.PI * 2);
  c.fill();

  // Keşif etiketi
  if (world.labelTimer > 0 && world.lastFoundLabel) {
    c.fillStyle = "rgba(15, 23, 42, 0.76)";
    c.fillRect(12, 12, 240, 30);
    c.fillStyle = "#fde68a";
    c.font = canvasFont("bold 15px var(--font-nunito), sans-serif");
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillText(world.lastFoundLabel, 20, 27);
  }
}
