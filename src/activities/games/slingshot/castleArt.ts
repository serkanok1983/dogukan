import { canvasFont } from "@/lib/canvasFont";
import {
  FLOOR_Y,
  SLING_X,
  SLING_Y,
  WORLD_H,
  WORLD_W,
  previewTrajectory,
  type AmmoKind,
  type CastleWorld,
} from "./castle";

function drawAmmoOrb(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  kind: AmmoKind,
) {
  const fill =
    kind === "triple" ? "#fb7185" : kind === "pinecone" ? "#d97706" : "#92400e";
  const rim =
    kind === "triple" ? "#fecdd3" : kind === "pinecone" ? "#fde68a" : "#f59e0b";
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = rim;
  c.lineWidth = 2.5;
  c.stroke();
  c.fillStyle = "rgba(255,255,255,0.4)";
  c.beginPath();
  c.arc(x - r * 0.3, y - r * 0.3, r * 0.32, 0, Math.PI * 2);
  c.fill();
}

export function drawCastleWorld(
  c: CanvasRenderingContext2D,
  world: CastleWorld,
  reduced = false,
) {
  const { spec } = world;
  c.save();
  if (!reduced && world.shake > 0) {
    c.translate(
      Math.sin(world.time * 85) * world.shake * 14,
      Math.cos(world.time * 72) * world.shake * 9,
    );
  }

  const sky = c.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, spec.sky[0]);
  sky.addColorStop(0.55, spec.sky[1]);
  sky.addColorStop(1, spec.sky[2]);
  c.fillStyle = sky;
  c.fillRect(0, 0, WORLD_W, WORLD_H);

  // Güneş ve uzak dağlar
  c.fillStyle = "rgba(255, 245, 204, 0.82)";
  c.beginPath();
  c.arc(610, 88, 36, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = "rgba(30, 41, 59, 0.24)";
  c.beginPath();
  c.moveTo(0, FLOOR_Y);
  for (let x = 0; x <= WORLD_W; x += 40) {
    const h = 58 + Math.sin(x * 0.012 + world.stageIndex) * 26 + Math.cos(x * 0.027) * 14;
    c.lineTo(x, FLOOR_Y - h);
  }
  c.lineTo(WORLD_W, FLOOR_Y);
  c.closePath();
  c.fill();

  // Zemin ve çimen şeridi
  c.fillStyle = spec.hill;
  c.fillRect(0, FLOOR_Y, WORLD_W, WORLD_H - FLOOR_Y);
  c.fillStyle = "#3f6212";
  c.fillRect(0, FLOOR_Y, WORLD_W, 9);
  c.fillStyle = "#a3e635";
  c.fillRect(0, FLOOR_Y, WORLD_W, 4);

  // Sapan arka çatalı
  const loadedKind = world.shots.length === 0 ? world.queue[0] : undefined;
  const pouchX = world.aiming ? SLING_X + world.pullX : SLING_X;
  const pouchY = world.aiming ? SLING_Y + world.pullY : SLING_Y;

  c.strokeStyle = "#5c3a21";
  c.lineWidth = 9;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(SLING_X, FLOOR_Y + 4);
  c.lineTo(SLING_X, SLING_Y + 20);
  c.lineTo(SLING_X + 14, SLING_Y - 8);
  c.stroke();

  if (loadedKind) {
    c.strokeStyle = "#3b1d14";
    c.lineWidth = 4.5;
    c.beginPath();
    c.moveTo(SLING_X + 13, SLING_Y - 6);
    c.lineTo(pouchX, pouchY);
    c.stroke();
  }

  // Yörünge önizleme noktaları
  if (loadedKind && !world.stageWon) {
    const dots = previewTrajectory(world, 15);
    dots.forEach((pt, idx) => {
      c.fillStyle = `rgba(255, 251, 235, ${0.82 - idx * 0.045})`;
      c.beginPath();
      c.arc(pt.x, pt.y, Math.max(2.4, 5.2 - idx * 0.2), 0, Math.PI * 2);
      c.fill();
    });
  }

  // Yedek mermi sırası
  world.queue.slice(1, 5).forEach((ammo, i) => {
    drawAmmoOrb(c, 42 + i * 24, FLOOR_Y - 12, 10, ammo);
  });

  // Yüklenmiş mermi ve ön çatal
  if (loadedKind) {
    drawAmmoOrb(c, pouchX, pouchY, 14, loadedKind);
    c.strokeStyle = "#4a2518";
    c.lineWidth = 4.5;
    c.beginPath();
    c.moveTo(SLING_X - 13, SLING_Y - 6);
    c.lineTo(pouchX, pouchY);
    c.stroke();
  }

  c.strokeStyle = "#7c4d2b";
  c.lineWidth = 9;
  c.beginPath();
  c.moveTo(SLING_X, SLING_Y + 20);
  c.lineTo(SLING_X - 14, SLING_Y - 8);
  c.stroke();

  // Kale blokları
  for (const b of world.blocks) {
    c.save();
    c.translate(b.x + b.w / 2, b.y + b.h / 2);
    c.rotate(b.tilt);
    const fill =
      b.material === "ice"
        ? "#7dd3fc"
        : b.material === "stone"
          ? "#64748b"
          : b.material === "barrel"
            ? "#f59e0b"
            : "#b45309";
    const border =
      b.material === "ice"
        ? "#e0f2fe"
        : b.material === "stone"
          ? "#cbd5e1"
          : b.material === "barrel"
            ? "#fef08a"
            : "#fde68a";
    c.fillStyle = fill;
    c.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    c.strokeStyle = border;
    c.lineWidth = 2;
    c.strokeRect(-b.w / 2 + 1, -b.h / 2 + 1, b.w - 2, b.h - 2);

    if (b.material === "barrel") {
      c.fillStyle = "#78350f";
      c.font = canvasFont("bold 16px var(--font-nunito), sans-serif");
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("🍯", 0, 1);
    } else if (b.hp < b.maxHp) {
      c.strokeStyle = "rgba(15, 23, 42, 0.55)";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-b.w * 0.25, -b.h * 0.3);
      c.lineTo(b.w * 0.1, 0);
      c.lineTo(-b.w * 0.1, b.h * 0.3);
      c.stroke();
    }
    c.restore();
  }

  // Kafesteki ve kurtulan dostlar
  for (const f of world.friends) {
    const fy = f.y - f.lift;
    c.save();
    c.translate(f.x, fy);
    if (!f.freed) {
      c.fillStyle = "rgba(30, 41, 59, 0.42)";
      c.fillRect(-20, -22, 40, 42);
      c.strokeStyle = "#eab308";
      c.lineWidth = 3;
      c.strokeRect(-20, -22, 40, 42);
      c.beginPath();
      c.moveTo(-7, -22);
      c.lineTo(-7, 20);
      c.moveTo(7, -22);
      c.lineTo(7, 20);
      c.stroke();
    } else if (!reduced) {
      c.fillStyle = "rgba(254, 240, 138, 0.55)";
      c.beginPath();
      c.arc(0, 0, 24 + Math.sin(world.time * 8) * 3, 0, Math.PI * 2);
      c.fill();
    }
    c.font = "28px serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(f.icon, 0, 2);
    c.restore();
  }

  // Uçan mermiler ve izleri
  for (const s of world.shots) {
    if (!reduced) {
      s.trail.forEach((pt, idx) => {
        c.fillStyle = `rgba(255, 255, 255, ${(idx / s.trail.length) * 0.45})`;
        c.beginPath();
        c.arc(pt.x, pt.y, 2.5 + idx * 0.25, 0, Math.PI * 2);
        c.fill();
      });
    }
    drawAmmoOrb(c, s.x, s.y, s.r, s.kind);
  }

  // Kırılan parçacıklar
  for (const d of world.debris) {
    c.fillStyle = d.color;
    c.globalAlpha = Math.min(1, d.life * 2);
    c.fillRect(d.x - d.size / 2, d.y - d.size / 2, d.size, d.size);
  }
  c.globalAlpha = 1;
  c.restore();
}
