import { canvasFont } from "@/lib/canvasFont";
import { SEA_Y, SKY_H, SKY_W, type RescueWorld } from "./rescueSim";

export function drawRescueChopper(
  c: CanvasRenderingContext2D,
  world: RescueWorld,
  reduced = false,
) {
  const { spec } = world;
  const sky = c.createLinearGradient(0, 0, 0, SEA_Y);
  sky.addColorStop(0, spec.sky[0]);
  sky.addColorStop(0.55, spec.sky[1]);
  sky.addColorStop(1, spec.sky[2]);
  c.fillStyle = sky;
  c.fillRect(0, 0, SKY_W, SKY_H);

  // Uzak bulutlar
  c.fillStyle = "rgba(255, 255, 255, 0.32)";
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 210 + (reduced ? 0 : world.time * 12)) % (SKY_W + 120)) - 60;
    const cy = 54 + (i % 3) * 32;
    c.beginPath();
    c.ellipse(cx, cy, 44, 16, 0, 0, Math.PI * 2);
    c.fill();
  }

  // Ada kayalıkları
  for (const ledge of spec.ledges) {
    c.fillStyle = spec.rock;
    c.beginPath();
    c.moveTo(ledge.x - 24, SKY_H);
    c.lineTo(ledge.x, ledge.y);
    c.lineTo(ledge.x + ledge.w, ledge.y);
    c.lineTo(ledge.x + ledge.w + 26, SKY_H);
    c.closePath();
    c.fill();

    // Üst çimen veya pist şeridi
    c.fillStyle = ledge.helipad ? "#475569" : "#65a30d";
    c.fillRect(ledge.x - 2, ledge.y - 6, ledge.w + 4, 10);

    if (ledge.helipad) {
      c.fillStyle = "#fde047";
      c.fillRect(ledge.x + 12, ledge.y - 7, ledge.w - 24, 4);
      c.fillStyle = "#f8fafc";
      c.font = canvasFont("bold 18px var(--font-nunito), sans-serif");
      c.textAlign = "center";
      c.fillText("H · PİST", ledge.x + ledge.w / 2, ledge.y + 24);
    }
  }

  // Tütmekte olan kıvılcım odakları
  for (const sm of world.smokes) {
    if (sm.heat <= 0) continue;
    const pulse = reduced ? 1 : 0.85 + Math.sin(world.time * 9 + sm.id) * 0.15;
    for (let k = 0; k < 3; k++) {
      const drift = reduced ? 0 : ((world.time * 28 + k * 14) % 38);
      c.fillStyle = `rgba(148, 163, 184, ${0.42 * sm.heat * (1 - drift / 42)})`;
      c.beginPath();
      c.arc(sm.x + (k - 1) * 7, sm.y - 22 - drift, 10 + k * 4, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#fb923c";
    c.beginPath();
    c.arc(sm.x, sm.y - 10, 12 * sm.heat * pulse, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#fef08a";
    c.beginPath();
    c.arc(sm.x, sm.y - 8, 6 * sm.heat * pulse, 0, Math.PI * 2);
    c.fill();
  }

  // Ada üstündeki ve kurtarılan hayvanlar
  for (const a of world.animals) {
    if (a.state === "aboard") continue;
    const wave =
      !reduced && a.state === "waiting"
        ? Math.sin(world.time * 6 + a.id * 1.4) * 3.5
        : 0;
    c.font = "27px serif";
    c.textAlign = "center";
    c.textBaseline = "bottom";
    c.fillText(a.icon, a.x, a.y - 4 + wave);
    if (a.state === "waiting") {
      c.fillStyle = "#fef08a";
      c.font = canvasFont("bold 13px var(--font-nunito), sans-serif");
      c.fillText("!", a.x + 14, a.y - 24 + wave);
    }
  }

  // Deniz ve dalgalar
  c.fillStyle = spec.sea;
  c.fillRect(0, SEA_Y, SKY_W, SKY_H - SEA_Y);
  c.strokeStyle = "rgba(186, 230, 253, 0.55)";
  c.lineWidth = 2.5;
  for (let wx = 0; wx < SKY_W; wx += 48) {
    const wy =
      SEA_Y + 8 + (reduced ? 0 : Math.sin(world.time * 3.5 + wx * 0.05) * 2.5);
    c.beginPath();
    c.moveTo(wx, wy);
    c.quadraticCurveTo(wx + 12, wy - 4, wx + 26, wy);
    c.stroke();
  }

  // Su damlaları
  c.fillStyle = "#7dd3fc";
  for (const d of world.drops) {
    c.beginPath();
    c.ellipse(d.x, d.y, 3.5, 6, 0, 0, Math.PI * 2);
    c.fill();
  }

  // Kurtarma halatı ve sepeti
  const hookX = world.x + Math.sin(world.ropeAngle) * world.ropeLen;
  const hookY = world.y + 18 + Math.cos(world.ropeAngle) * world.ropeLen;
  c.strokeStyle = "#fde68a";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(world.x, world.y + 16);
  c.lineTo(hookX, hookY);
  c.stroke();

  c.fillStyle = "#ea580c";
  c.fillRect(hookX - 12, hookY - 4, 24, 12);
  c.strokeStyle = "#fed7aa";
  c.lineWidth = 2;
  c.strokeRect(hookX - 12, hookY - 4, 24, 12);

  // Helikopter gövdesi
  c.save();
  c.translate(world.x, world.y);
  c.rotate(world.tilt);
  c.scale(world.facing, 1);

  // Kızaklar
  c.strokeStyle = "#334155";
  c.lineWidth = 3.5;
  c.beginPath();
  c.moveTo(-22, 20);
  c.lineTo(24, 20);
  c.lineTo(29, 16);
  c.moveTo(-10, 12);
  c.lineTo(-10, 20);
  c.moveTo(12, 12);
  c.lineTo(12, 20);
  c.stroke();

  // Kuyruk kolu ve arka pervane
  c.fillStyle = "#dc2626";
  c.fillRect(-46, -6, 28, 8);
  c.fillStyle = "#f8fafc";
  c.fillRect(-36, -6, 6, 8);
  c.strokeStyle = "#e2e8f0";
  c.lineWidth = 2.5;
  c.beginPath();
  const tailSpin = reduced ? 0.6 : world.time * 24;
  c.moveTo(-47 + Math.cos(tailSpin) * 9, -2 + Math.sin(tailSpin) * 9);
  c.lineTo(-47 - Math.cos(tailSpin) * 9, -2 - Math.sin(tailSpin) * 9);
  c.stroke();

  // Kabin ve cam kokpit
  c.fillStyle = "#ef4444";
  c.beginPath();
  c.ellipse(2, 2, 28, 15, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#bae6fd";
  c.beginPath();
  c.ellipse(13, -1, 14, 10, 0, -Math.PI * 0.5, Math.PI * 0.45);
  c.fill();
  c.fillStyle = "#ffffff";
  c.fillRect(-10, -3, 12, 4);
  c.fillRect(-6, -7, 4, 12);

  // Üst ana pervane
  c.fillStyle = "#1e293b";
  c.fillRect(-2, -19, 4, 7);
  const bladeW = reduced ? 42 : 46 * Math.max(0.35, Math.abs(Math.cos(world.time * 22)));
  c.strokeStyle = "#f1f5f9";
  c.lineWidth = 3.5;
  c.beginPath();
  c.moveTo(-bladeW, -19);
  c.lineTo(bladeW, -19);
  c.stroke();
  c.restore();

  // Su deposu çubuğu (sol üst)
  c.fillStyle = "rgba(15, 23, 42, 0.58)";
  c.fillRect(14, 14, 118, 18);
  c.fillStyle = "#38bdf8";
  c.fillRect(16, 16, 114 * world.waterTank, 14);
  c.fillStyle = "#f8fafc";
  c.font = canvasFont("bold 13px var(--font-nunito), sans-serif");
  c.textAlign = "left";
  c.textBaseline = "middle";
  c.fillText(`💧 Su · Kabin ${world.aboard}/2`, 20, 23);
}
