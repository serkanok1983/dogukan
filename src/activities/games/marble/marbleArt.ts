import { canvasFont } from "@/lib/canvasFont";
import {
  BOARD_H,
  BOARD_W,
  rampAngle,
  type ContraptionWorld,
} from "./contraption";

const CHIME_COLORS = ["#fbbf24", "#34d399", "#38bdf8", "#f472b6"];

export function drawMarbleBoard(
  c: CanvasRenderingContext2D,
  world: ContraptionWorld,
  reduced = false,
) {
  // Ahşap müzik kutusu arka planı
  const bg = c.createLinearGradient(0, 0, 0, BOARD_H);
  bg.addColorStop(0, "#2b2118");
  bg.addColorStop(0.5, "#3d2e22");
  bg.addColorStop(1, "#241b14");
  c.fillStyle = bg;
  c.fillRect(0, 0, BOARD_W, BOARD_H);

  // İnce ahşap çıta çizgileri
  c.strokeStyle = "rgba(255, 237, 213, 0.05)";
  c.lineWidth = 2;
  for (let x = 44; x < BOARD_W; x += 56) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, BOARD_H);
    c.stroke();
  }

  // Yan çerçeve
  c.fillStyle = "#5c4028";
  c.fillRect(0, 0, 22, BOARD_H);
  c.fillRect(BOARD_W - 22, 0, 22, BOARD_H);

  // Üst bilye çıkış oluğu
  const dx = world.spec.dropX;
  c.fillStyle = "#785333";
  c.fillRect(dx - 24, 0, 48, 42);
  c.strokeStyle = "#fde68a";
  c.lineWidth = 2.5;
  c.strokeRect(dx - 24, 2, 48, 40);
  c.fillStyle = "#fef08a";
  c.font = canvasFont("bold 16px var(--font-nunito), sans-serif");
  c.textAlign = "center";
  c.fillText("▼", dx, 28);

  // İlk rampaya kadar düşüş rehber çizgisi
  c.save();
  c.setLineDash([5, 6]);
  c.strokeStyle = "rgba(254, 240, 138, 0.34)";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(dx, 44);
  c.lineTo(dx, 145);
  c.stroke();
  c.restore();

  // Altın hedef orkestra hunisi
  const gx = world.spec.goalX;
  c.fillStyle = "#b45309";
  c.beginPath();
  c.moveTo(gx - 54, BOARD_H - 58);
  c.lineTo(gx + 54, BOARD_H - 58);
  c.lineTo(gx + 34, BOARD_H);
  c.lineTo(gx - 34, BOARD_H);
  c.closePath();
  c.fill();
  c.strokeStyle = "#fde047";
  c.lineWidth = 3.5;
  c.stroke();
  c.fillStyle = "#fef9c3";
  c.font = canvasFont("bold 16px var(--font-nunito), sans-serif");
  c.textAlign = "center";
  c.fillText(`♫ ${world.caught}/${world.spec.quota}`, gx, BOARD_H - 24);

  // Müzikli çanlar
  for (const ch of world.chimes) {
    const col = CHIME_COLORS[ch.note % CHIME_COLORS.length];
    if (ch.glow > 0 && !reduced) {
      c.strokeStyle = col;
      c.globalAlpha = ch.glow * 0.7;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(ch.x, ch.y, ch.r + (1 - ch.glow) * 20, 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha = 1;
    }
    c.fillStyle = ch.lit ? col : "#475569";
    c.beginPath();
    c.arc(ch.x, ch.y, ch.r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#fef9c3";
    c.lineWidth = 2.5;
    c.stroke();
    c.fillStyle = "#1e293b";
    c.font = canvasFont("bold 16px var(--font-nunito), sans-serif");
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("♪", ch.x, ch.y + 1);
  }

  // Ahşap ve pirinç rampalar
  for (const r of world.ramps) {
    const angle = rampAngle(r);
    const selected = r.rotatable && r.id === world.selectedRamp;
    c.save();
    c.translate(r.x, r.y);
    if (selected) {
      c.strokeStyle = "rgba(253, 224, 71, 0.68)";
      c.lineWidth = 2.5;
      c.setLineDash([6, 5]);
      c.beginPath();
      c.arc(0, 0, r.halfLen * 0.55, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
    }
    c.rotate(angle);
    c.fillStyle = r.rotatable
      ? r.hitGlow > 0.1
        ? "#fbbf24"
        : "#d97706"
      : "#78716c";
    c.fillRect(-r.halfLen, -7, r.halfLen * 2, 14);
    c.strokeStyle = r.rotatable ? "#fef08a" : "#cbd5e1";
    c.lineWidth = 2;
    c.strokeRect(-r.halfLen, -7, r.halfLen * 2, 14);

    // Eğim yönü oku
    const slopeDir = angle >= 0 ? 1 : -1;
    c.fillStyle = "#fffbeb";
    c.beginPath();
    c.moveTo(slopeDir * 24, 0);
    c.lineTo(slopeDir * 12, -4.5);
    c.lineTo(slopeDir * 12, 4.5);
    c.closePath();
    c.fill();

    // Merkez pirinç vida
    c.fillStyle = r.rotatable ? "#fef08a" : "#94a3b8";
    c.beginPath();
    c.arc(0, 0, r.rotatable ? 9 : 6, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#451a03";
    c.lineWidth = 2;
    c.stroke();
    c.restore();
  }

  // Yuvarlanan cam bilyeler
  for (const m of world.marbles) {
    if (!reduced) {
      m.trail.forEach((pt, idx) => {
        c.fillStyle = m.color;
        c.globalAlpha = (idx / m.trail.length) * 0.35;
        c.beginPath();
        c.arc(pt.x, pt.y, 3 + idx * 0.5, 0, Math.PI * 2);
        c.fill();
      });
      c.globalAlpha = 1;
    }
    c.fillStyle = m.color;
    c.beginPath();
    c.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#ffffff";
    c.lineWidth = 1.8;
    c.stroke();
    c.fillStyle = "rgba(255,255,255,0.65)";
    c.beginPath();
    c.arc(m.x - m.r * 0.32, m.y - m.r * 0.32, m.r * 0.32, 0, Math.PI * 2);
    c.fill();
  }
}
