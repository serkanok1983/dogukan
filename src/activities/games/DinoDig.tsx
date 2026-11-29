"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SayButton } from "@/components/SayButton";
import { useGameBoot } from "@/lib/gameSession";
import { useGameScore } from "@/hooks/useGameScore";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { speak } from "@/lib/speech";
import { playActionCue } from "./actionAudio";
import "./touch-targets.css";

const GAME_SLUG = "dinozor-kazi";
const W = 300;
const H = 300;
const SAND_GRID = 30;
const SAND_CELL = W / SAND_GRID;

type Bone = {
  x: number;
  y: number;
  r: number;
  emoji: string;
};

const DINO_BONES: Record<string, { bones: Bone[]; name: string; emoji: string; fact: string }> = {
  trex: {
    name: "T-Rex",
    emoji: "🦖",
    fact: "T-Rex çok güçlü çenelere sahip dev bir dinozordu!",
    bones: [
      { x: 0.5, y: 0.25, r: 18, emoji: "🦴" },
      { x: 0.35, y: 0.5, r: 16, emoji: "🦴" },
      { x: 0.5, y: 0.5, r: 22, emoji: "🦴" },
      { x: 0.65, y: 0.5, r: 16, emoji: "🦴" },
      { x: 0.25, y: 0.75, r: 14, emoji: "🦴" },
      { x: 0.5, y: 0.75, r: 18, emoji: "🦴" },
      { x: 0.75, y: 0.75, r: 14, emoji: "🦴" },
    ],
  },
  triceratops: {
    name: "Triceratops",
    emoji: "🦕",
    fact: "Triceratops başında üç boynuzu olan otçul bir dinozordu!",
    bones: [
      { x: 0.5, y: 0.2, r: 14, emoji: "🦴" },
      { x: 0.4, y: 0.45, r: 20, emoji: "🦴" },
      { x: 0.6, y: 0.45, r: 20, emoji: "🦴" },
      { x: 0.3, y: 0.7, r: 16, emoji: "🦴" },
      { x: 0.5, y: 0.7, r: 22, emoji: "🦴" },
      { x: 0.7, y: 0.7, r: 16, emoji: "🦴" },
    ],
  },
  stego: {
    name: "Stegosaurus",
    emoji: "🦎",
    fact: "Stegosaurus sırtındaki kemik plakalarla tanınır!",
    bones: [
      { x: 0.25, y: 0.6, r: 16, emoji: "🦴" },
      { x: 0.5, y: 0.35, r: 24, emoji: "🦴" },
      { x: 0.5, y: 0.6, r: 20, emoji: "🦴" },
      { x: 0.75, y: 0.6, r: 16, emoji: "🦴" },
      { x: 0.3, y: 0.35, r: 14, emoji: "🦴" },
      { x: 0.7, y: 0.35, r: 14, emoji: "🦴" },
    ],
  },
};

const DINO_KEYS = Object.keys(DINO_BONES);

export function DinoDig() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scoreGame = useGameScore(GAME_SLUG);
  const [dinoIdx, setDinoIdx] = useState(0);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [done, setDone] = useState(false);
  const [brushPos, setBrushPos] = useState<{ x: number; y: number } | null>(null);
  const revealedRef = useRef<Set<number>>(new Set());
  const sandClearedRef = useRef<Uint8Array>(new Uint8Array(SAND_GRID * SAND_GRID));
  const dinoKey = DINO_KEYS[dinoIdx];
  const dino = DINO_BONES[dinoKey];
  const isDigging = useRef(false);
  const lastBrushSound = useRef(0);

  const totalBones = dino.bones.length;
  const revealedCount = revealed.size;

  useGameBoot(() => {
    scoreGame.resetMilestones();
  });

  const resetDino = (idx: number) => {
    const empty = new Set<number>();
    revealedRef.current = empty;
    sandClearedRef.current = new Uint8Array(SAND_GRID * SAND_GRID);
    setDinoIdx(idx);
    setRevealed(empty);
    setBrushPos(null);
    setDone(false);
    scoreGame.resetMilestones();
    sounds.tap();
  };

  const draw = useCallback(
    (brushAt?: { x: number; y: number } | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Alt fosil kaya tabakası (fırçalanan yerlerde görünür)
      ctx.fillStyle = "#b59b72";
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 90; i++) {
        const rx = (i * 139 + 19) % W;
        const ry = (i * 83 + 41) % H;
        ctx.fillStyle = "rgba(92, 72, 44, 0.22)";
        ctx.fillRect(rx, ry, 4, 2);
      }

      // Henüz tam açılmamış ama üstündeki kum fırçalanmış kemiklerin hafif izi
      dino.bones.forEach((b, i) => {
        if (revealed.has(i)) return;
        const gx = Math.min(SAND_GRID - 1, Math.floor(b.x * SAND_GRID));
        const gy = Math.min(SAND_GRID - 1, Math.floor(b.y * SAND_GRID));
        if (sandClearedRef.current[gy * SAND_GRID + gx]) {
          ctx.globalAlpha = 0.45;
          ctx.font = "24px serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(b.emoji, b.x * W, b.y * H);
          ctx.globalAlpha = 1;
        }
      });

      // Üst kum örtüsü (fırçalandıkça açılır)
      const mask = sandClearedRef.current;
      for (let r = 0; r < SAND_GRID; r++) {
        for (let c = 0; c < SAND_GRID; c++) {
          if (mask[r * SAND_GRID + c]) continue;
          const sx = c * SAND_CELL;
          const sy = r * SAND_CELL;
          ctx.fillStyle = (r + c) % 2 === 0 ? "#8B6914" : "#96731a";
          ctx.fillRect(sx, sy, SAND_CELL + 0.5, SAND_CELL + 0.5);
          if ((r * 7 + c * 13) % 5 === 0) {
            ctx.fillStyle = "rgba(255, 236, 179, 0.22)";
            ctx.fillRect(sx + 2, sy + 2, 3, 3);
          }
        }
      }

      // Açılan kemik yuvaları ve parlayan kemikler
      dino.bones.forEach((b, i) => {
        if (!revealed.has(i)) return;
        const bx = b.x * W;
        const by = b.y * H;
        ctx.fillStyle = "#cbb289";
        ctx.beginPath();
        ctx.arc(bx, by, b.r + 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(254, 240, 138, 0.75)";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.font = "28px serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(b.emoji, bx, by);
        ctx.font = "16px serif";
        ctx.fillText("✨", bx, by - 22);
      });

      // Fırça halkası
      if (brushAt) {
        ctx.strokeStyle = "rgba(254, 243, 199, 0.85)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(brushAt.x, brushAt.y, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(254, 243, 199, 0.22)";
        ctx.fill();
      }
    },
    [dino.bones, revealed],
  );

  const initCanvas = (el: HTMLCanvasElement | null) => {
    if (!el) return;
    canvasRef.current = el;
    draw();
  };

  useEffect(() => {
    draw(brushPos);
  }, [brushPos, draw]);

  const clearSandAround = (cx: number, cy: number, radiusPx: number) => {
    const mask = sandClearedRef.current;
    let newlyCleared = 0;
    for (let r = 0; r < SAND_GRID; r++) {
      for (let c = 0; c < SAND_GRID; c++) {
        const idx = r * SAND_GRID + c;
        if (mask[idx]) continue;
        const px = (c + 0.5) * SAND_CELL;
        const py = (r + 0.5) * SAND_CELL;
        if (Math.hypot(px - cx, py - cy) <= radiusPx) {
          mask[idx] = 1;
          newlyCleared++;
        }
      }
    }
    return newlyCleared;
  };

  const revealBone = (boneIndex: number) => {
    if (revealedRef.current.has(boneIndex)) return;
    const bone = dino.bones[boneIndex];
    clearSandAround(bone.x * W, bone.y * H, bone.r + 12);
    const next = new Set(revealedRef.current);
    next.add(boneIndex);
    revealedRef.current = next;
    setRevealed(next);
    haptic("tick");
    sounds.coin();
    if (next.size >= totalBones) {
      setDone(true);
      haptic("win");
      sounds.win();
      speak(`${dino.name} bulundu! ${dino.fact}`);
      void scoreGame.submitFinal(totalBones * 20, { level: dinoIdx + 1 });
    }
  };

  const getLogicalPos = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * W,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * H,
    };
  };

  const brushAt = (mx: number, my: number) => {
    const cleared = clearSandAround(mx, my, 24);
    const now = Date.now();
    if (cleared > 0 && now - lastBrushSound.current > 130) {
      lastBrushSound.current = now;
      playActionCue("sandStep", 0.95 + Math.random() * 0.2);
    }

    const normX = mx / W;
    const normY = my / H;
    for (let i = 0; i < dino.bones.length; i++) {
      if (revealedRef.current.has(i)) continue;
      const b = dino.bones[i];
      if (Math.hypot(normX - b.x, normY - b.y) < 0.115) {
        revealBone(i);
        break;
      }
    }
    draw({ x: mx, y: my });
  };

  const nextDino = () => {
    const next = (dinoIdx + 1) % DINO_KEYS.length;
    resetDino(next);
  };

  const revealNextBone = () => {
    const nextBone = dino.bones.findIndex((_, index) => !revealedRef.current.has(index));
    if (nextBone < 0) return;
    revealBone(nextBone);
  };

  if (done) {
    return (
      <div className="game-panel result-panel dino-dig">
        <div className="result-emoji">{dino.emoji}</div>
        <h2>
          {dino.name} Bulundu! <SayButton text={`${dino.name} bulundu! ${dino.fact}`} />
        </h2>
        <p className="result-score">{dino.fact}</p>
        <button type="button" className="btn-primary" onClick={nextDino} style={{ marginRight: 8 }}>
          Sonraki Dinozor
        </button>
        <button type="button" className="btn-primary" onClick={() => resetDino(0)}>
          Başa Dön
        </button>
      </div>
    );
  }

  return (
    <div className="game-panel dino-dig">
      <p className="round-label">
        {dino.emoji} {dino.name} · Kemik {revealedCount}/{totalBones}
      </p>
      <p className="count-prompt">
        Parmağınla toprağı kaz, fosilleri bul!{" "}
        <SayButton text="Parmağınla toprağı kaz, fosilleri bul!" />
      </p>
      <canvas
        ref={initCanvas}
        width={W}
        height={H}
        className="draw-canvas"
        role="img"
        aria-label={`${dino.name} fosil kazısı: ${totalBones} kemiğin ${revealedCount} tanesi bulundu`}
        aria-describedby="dino-dig-status"
        style={{
          touchAction: "none",
          borderRadius: 16,
          border: "3px solid #8B6914",
          cursor: "crosshair",
        }}
        onPointerDown={(e) => {
          isDigging.current = true;
          const pos = getLogicalPos(e.clientX, e.clientY);
          if (!pos) return;
          setBrushPos(pos);
          brushAt(pos.x, pos.y);
        }}
        onPointerMove={(e) => {
          const pos = getLogicalPos(e.clientX, e.clientY);
          if (!pos) return;
          setBrushPos(pos);
          if (isDigging.current) brushAt(pos.x, pos.y);
        }}
        onPointerUp={() => {
          isDigging.current = false;
        }}
        onPointerCancel={() => {
          isDigging.current = false;
        }}
        onPointerLeave={() => {
          isDigging.current = false;
          setBrushPos(null);
        }}
      />
      <p id="dino-dig-status" className="hint-text" aria-live="polite">
        {revealedCount}/{totalBones} kemik bulundu.
      </p>
      <button type="button" className="btn-primary" onClick={revealNextBone}>
        Fırçayla Sıradaki Bölgeyi Aç
      </button>
      <div
        style={{
          display: "flex",
          gap: 8,
          marginTop: 12,
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        {DINO_KEYS.map((key, i) => (
          <button
            key={key}
            type="button"
            className="option-btn dino-pick"
            style={{
              background: i === dinoIdx ? "#fef3c7" : undefined,
              border: i === dinoIdx ? "2px solid #f59e0b" : undefined,
            }}
            onClick={() => resetDino(i)}
          >
            {DINO_BONES[key].emoji} {DINO_BONES[key].name}
          </button>
        ))}
      </div>
      <p className="hint-text" style={{ marginTop: 8 }}>
        🪥 Parmağını sürükle = fırçala!
      </p>
    </div>
  );
}
