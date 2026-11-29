"use client";

import { ClassicField } from "./classics/ClassicField";

import { useCallback, useEffect, useRef, useState } from "react";
import { matchGameKey } from "@/lib/gameKeys";
import { acelyaSounds } from "@/lib/acelyaSounds";
import { sounds } from "@/lib/sounds";
import { createGameJuice } from "@/lib/gameJuice";
import { useGameActive, useGameBoot } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";
import { GameTouchBar } from "@/components/GameTouchBar";
import { useCanvasFit } from "@/hooks/useCanvasFit";
import { canvasFont } from "@/lib/canvasFont";

import { stackBonus } from "./classics/stackBonus";
import { shuffle } from "@/lib/utils";
import { playActionCue } from "./actionAudio";

const GAME_SLUG = "tetris";
const GAME_W = 400;
const GAME_H = 720;
const COLS = 10;
const ROWS = 20;
const CELL = 32;
const BOARD_W = COLS * CELL;
const BOARD_H = ROWS * CELL;
const OFFSET_X = (GAME_W - BOARD_W) / 2;
const LOCK_DELAY_MS = 320;

const SHAPES = {
  I: { color: "#00f0f0", m: [[1, 1, 1, 1]] },
  O: { color: "#f0f000", m: [[1, 1], [1, 1]] },
  T: { color: "#a000f0", m: [[0, 1, 0], [1, 1, 1]] },
  S: { color: "#00f000", m: [[0, 1, 1], [1, 1, 0]] },
  Z: { color: "#f00000", m: [[1, 1, 0], [0, 1, 1]] },
  J: { color: "#3b82f6", m: [[1, 0, 0], [1, 1, 1]] },
  L: { color: "#f0a000", m: [[0, 0, 1], [1, 1, 1]] },
} as const;
const KEYS = Object.keys(SHAPES) as (keyof typeof SHAPES)[];

export type Piece = { key: string; color: string; matrix: number[][]; x: number; y: number };

const emptyBoard = () => Array.from({ length: ROWS }, () => Array(COLS).fill("") as string[]);

export function rotateMatrix(m: number[][]): number[][] {
  const rows = m.length;
  const cols = m[0].length;
  const out = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) out[c][rows - 1 - r] = m[r][c];
  return out;
}

export function boardCollides(board: string[][], px: number, py: number, matrix: number[][]): boolean {
  const cols = board[0]?.length ?? COLS;
  const rows = board.length;
  for (let r = 0; r < matrix.length; r++)
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const br = py + r;
      const bc = px + c;
      if (bc < 0 || bc >= cols || br >= rows) return true;
      if (br >= 0 && board[br][bc]) return true;
    }
  return false;
}

/** Duvar veya taban kenarındayken döndürmenin sıkışmaması için kaydırma denemeleri. */
export function rotateWithKick(
  board: string[][],
  piece: Piece,
): { x: number; y: number; matrix: number[][] } | null {
  const rotated = rotateMatrix(piece.matrix);
  for (const dy of [0, -1]) {
    for (const dx of [0, -1, 1, -2, 2, -3, 3]) {
      if (!boardCollides(board, piece.x + dx, piece.y + dy, rotated)) {
        return { x: piece.x + dx, y: piece.y + dy, matrix: rotated };
      }
    }
  }
  return null;
}

export function Tetris() {
  const active = useGameActive();
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const juiceRef = useRef(createGameJuice());
  useCanvasFit(canvasRef, GAME_W, GAME_H, { hudRef, minWidth: 240, dpr: "auto" });
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [combo, setCombo] = useState(0);
  const streak = useRef(0);
  const bag = useRef<(keyof typeof SHAPES)[]>([]);
  const [over, setOver] = useState(false);
  const scoreGame = useGameScore(GAME_SLUG);
  const submitted = useRef(false);

  // Çizim döngüsü bağlanır bağlanmaz tahtayı okur; Başla'dan önce de boş tahta olmalı.
  const boardRef = useRef<string[][]>(emptyBoard());
  const pieceRef = useRef<Piece | null>(null);
  const nextPieceRef = useRef<Piece | null>(null);
  const scoreRef = useRef(0);
  const linesRef = useRef(0);
  const levelRef = useRef(1);
  const dropMsRef = useRef(600);
  const lastDropRef = useRef(0);
  const lockStartRef = useRef<number | null>(null);
  const lockResetsRef = useRef(0);
  const overRef = useRef(false);

  const randomPiece = (): Piece => {
    if (!bag.current.length) bag.current = shuffle([...KEYS]);
    const k = bag.current.shift()!;
    const s = SHAPES[k];
    return { key: k, color: s.color, matrix: s.m.map((r) => [...r]), x: 3, y: 0 };
  };

  const collides = useCallback(
    (px: number, py: number, matrix: number[][]) => boardCollides(boardRef.current, px, py, matrix),
    [],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const fx = juiceRef.current;
    const board = boardRef.current;
    const piece = pieceRef.current;
    const next = nextPieceRef.current;

    ctx.fillStyle = "#0a0f1d";
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    // Hafif ızgara çizgileri
    ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
    ctx.lineWidth = 1;
    for (let c = 1; c < COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(OFFSET_X + c * CELL, 0);
      ctx.lineTo(OFFSET_X + c * CELL, BOARD_H);
      ctx.stroke();
    }
    for (let r = 1; r < ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(OFFSET_X, r * CELL);
      ctx.lineTo(OFFSET_X + BOARD_W, r * CELL);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.strokeRect(OFFSET_X + 0.5, 0.5, BOARD_W - 1, BOARD_H - 1);

    const drawCell = (x: number, y: number, color: string) => {
      const px = OFFSET_X + x * CELL;
      const py = y * CELL;
      ctx.fillStyle = color;
      ctx.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
      ctx.fillStyle = "rgba(255,255,255,0.32)";
      ctx.fillRect(px + 2, py + 2, CELL - 4, 5);
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.fillRect(px + 2, py + CELL - 6, CELL - 4, 4);
    };

    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) if (board[r][c]) drawCell(c, r, board[r][c]);

    if (piece) {
      const m = piece.matrix;
      let shadowY = piece.y;
      while (!collides(piece.x, shadowY + 1, m)) shadowY++;
      if (shadowY > piece.y) {
        ctx.strokeStyle = piece.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.55;
        for (let row = 0; row < m.length; row++)
          for (let col = 0; col < m[row].length; col++)
            if (m[row][col])
              ctx.strokeRect(
                OFFSET_X + (piece.x + col) * CELL + 3,
                (shadowY + row) * CELL + 3,
                CELL - 6,
                CELL - 6,
              );
        ctx.globalAlpha = 1;
      }
      for (let r = 0; r < m.length; r++)
        for (let c = 0; c < m[r].length; c++)
          if (m[r][c] && piece.y + r >= 0) drawCell(piece.x + c, piece.y + r, piece.color);
    }

    // Alt bantta "Sıradaki parça" önizlemesi
    if (next) {
      const previewY = BOARD_H + 14;
      ctx.fillStyle = "rgba(30, 41, 59, 0.78)";
      ctx.fillRect(OFFSET_X, previewY, BOARD_W, 56);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = canvasFont("bold 15px var(--font-nunito), sans-serif");
      ctx.textAlign = "left";
      ctx.fillText("Sıradaki:", OFFSET_X + 14, previewY + 34);
      const mini = 16;
      const nm = next.matrix;
      const startX = OFFSET_X + 120;
      const startY = previewY + Math.floor((56 - nm.length * mini) / 2);
      ctx.fillStyle = next.color;
      for (let r = 0; r < nm.length; r++) {
        for (let c = 0; c < nm[r].length; c++) {
          if (!nm[r][c]) continue;
          ctx.fillRect(startX + c * mini, startY + r * mini, mini - 2, mini - 2);
        }
      }
    }

    if (overRef.current) {
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillRect(OFFSET_X, 0, BOARD_W, BOARD_H);
      ctx.fillStyle = "#fff";
      ctx.font = canvasFont("bold 28px var(--font-display), system-ui");
      ctx.textAlign = "center";
      ctx.fillText("Oyun Bitti", GAME_W / 2, BOARD_H / 2);
    }
    fx.update();
    fx.draw(ctx, GAME_W, GAME_H);
  }, [collides]);

  const clearLines = useCallback(() => {
    const board = boardRef.current;
    const fx = juiceRef.current;
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every((cell) => cell)) {
        fx.burst(GAME_W / 2, r * CELL + CELL / 2, "#38bdf8", 16);
        board.splice(r, 1);
        board.unshift(Array(COLS).fill(""));
        cleared++;
        r++;
      }
    }
    const award = stackBonus(
      cleared,
      streak.current,
      levelRef.current,
      cleared > 0 && board.every((row) => row.every((cell) => !cell)),
    );
    streak.current = award.streak;
    setCombo(award.streak);
    if (cleared) {
      const pts = [0, 100, 300, 500, 800][cleared] * levelRef.current + award.bonus;
      if (award.bonus) playActionCue("checkpoint", Math.min(1.6, 1 + award.streak * 0.1));
      else playActionCue("glassBrick", Math.min(1.5, 1 + cleared * 0.12));
      scoreRef.current += pts;
      linesRef.current += cleared;
      const nextLevel = 1 + Math.floor(linesRef.current / 10);
      if (nextLevel > levelRef.current) {
        sounds.levelUp();
        scoreGame.reportLevel(nextLevel);
      }
      levelRef.current = nextLevel;
      dropMsRef.current = Math.max(90, 600 - (levelRef.current - 1) * 48);
      setScore(scoreRef.current);
      setLines(linesRef.current);
      setLevel(levelRef.current);
      fx.haptic(cleared >= 2 ? "win" : "hit");
      fx.shakeScreen(3 + cleared * 2);
      fx.flashScreen(0.1 * cleared);
      fx.popScore(GAME_W / 2, BOARD_H / 2, cleared === 4 ? `TETRİS! +${pts}` : `+${pts}`);
      void scoreGame.checkMilestone(scoreRef.current);
    }
  }, [scoreGame]);

  const spawn = useCallback(() => {
    const next = nextPieceRef.current ?? randomPiece();
    nextPieceRef.current = randomPiece();
    pieceRef.current = next;
    lockStartRef.current = null;
    lockResetsRef.current = 0;
    if (collides(next.x, next.y, next.matrix)) {
      if (!overRef.current) {
        acelyaSounds.explode();
        juiceRef.current.shakeScreen(14);
        juiceRef.current.flashScreen(0.28);
        juiceRef.current.haptic("fail");
        void scoreGame.submitFinal(scoreRef.current, { level: levelRef.current });
        overRef.current = true;
        setOver(true);
      }
    }
  }, [collides, scoreGame]);

  const lock = useCallback(() => {
    const piece = pieceRef.current;
    if (!piece) return;
    const m = piece.matrix;
    const board = boardRef.current;
    for (let r = 0; r < m.length; r++)
      for (let c = 0; c < m[r].length; c++)
        if (m[r][c] && piece.y + r >= 0) board[piece.y + r][piece.x + c] = piece.color;
    lockStartRef.current = null;
    clearLines();
    acelyaSounds.hit();
    spawn();
    draw();
  }, [draw, spawn, clearLines]);

  const refreshLockDelay = useCallback(() => {
    const piece = pieceRef.current;
    if (!piece) return;
    if (collides(piece.x, piece.y + 1, piece.matrix)) {
      if (lockStartRef.current !== null && lockResetsRef.current < 6) {
        lockStartRef.current = performance.now();
        lockResetsRef.current += 1;
      }
    } else {
      lockStartRef.current = null;
    }
  }, [collides]);

  const tryMove = useCallback(
    (dx: number, dy: number, matrix?: number[][]) => {
      const piece = pieceRef.current;
      if (!piece) return false;
      const m = matrix ?? piece.matrix;
      if (!collides(piece.x + dx, piece.y + dy, m)) {
        piece.x += dx;
        piece.y += dy;
        if (dx !== 0) refreshLockDelay();
        return true;
      }
      return false;
    },
    [collides, refreshLockDelay],
  );

  const tryRotate = useCallback(() => {
    const piece = pieceRef.current;
    if (!piece) return false;
    const kicked = rotateWithKick(boardRef.current, piece);
    if (!kicked) return false;
    piece.x = kicked.x;
    piece.y = kicked.y;
    piece.matrix = kicked.matrix;
    refreshLockDelay();
    sounds.tap();
    return true;
  }, [refreshLockDelay]);

  const tick = useCallback(
    (now = performance.now()) => {
      if (overRef.current || !running) return;
      if (tryMove(0, 1)) {
        lockStartRef.current = null;
        draw();
      } else if (lockStartRef.current === null) {
        lockStartRef.current = now;
        draw();
      } else if (now - lockStartRef.current >= LOCK_DELAY_MS) {
        lock();
      }
    },
    [running, draw, lock, tryMove],
  );

  const hardDrop = useCallback(() => {
    let dropped = 0;
    while (tryMove(0, 1)) {
      dropped++;
    }
    if (dropped > 0) {
      scoreRef.current += dropped * 2;
      setScore(scoreRef.current);
    }
    juiceRef.current.haptic("tick");
    lock();
  }, [tryMove, lock]);

  const reset = useCallback(() => {
    boardRef.current = emptyBoard();
    scoreRef.current = 0;
    bag.current = [];
    nextPieceRef.current = null;
    lockStartRef.current = null;
    lockResetsRef.current = 0;
    streak.current = 0;
    setCombo(0);
    linesRef.current = 0;
    levelRef.current = 1;
    dropMsRef.current = 600;
    overRef.current = false;
    submitted.current = false;
    setScore(0);
    setLines(0);
    setLevel(1);
    setOver(false);
    scoreGame.resetMilestones();
    spawn();
    lastDropRef.current = performance.now();
    draw();
  }, [draw, scoreGame, spawn]);

  useGameBoot(reset);

  useEffect(() => {
    if (over && !submitted.current) {
      submitted.current = true;
      void scoreGame.submitFinal(score, { level });
    }
  }, [level, over, score, scoreGame]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!running || overRef.current) return;
      if (matchGameKey(e, "ArrowLeft")) {
        if (tryMove(-1, 0)) draw();
        e.preventDefault();
      }
      if (matchGameKey(e, "ArrowRight")) {
        if (tryMove(1, 0)) draw();
        e.preventDefault();
      }
      if (matchGameKey(e, "ArrowDown")) {
        if (tryMove(0, 1)) draw();
        else lock();
        e.preventDefault();
      }
      if (matchGameKey(e, "ArrowUp")) {
        if (tryRotate()) draw();
        e.preventDefault();
      }
      if (matchGameKey(e, "Space")) {
        hardDrop();
        e.preventDefault();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [running, draw, lock, tryMove, tryRotate, hardDrop]);

  useEffect(() => {
    let raf = 0;
    const loop = (now: number) => {
      if (running && !overRef.current) {
        if (lockStartRef.current !== null && now - lockStartRef.current >= LOCK_DELAY_MS) {
          lastDropRef.current = now;
          lock();
        } else if (now - lastDropRef.current > dropMsRef.current) {
          lastDropRef.current = now;
          tick(now);
        } else {
          draw();
        }
      } else {
        draw();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, draw, lock, tick]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let startX = 0;
    let startY = 0;
    let lastStepX = 0;
    let dragged = false;
    let pointerId = -1;

    const onDown = (e: PointerEvent) => {
      if (!running || overRef.current || pointerId !== -1) return;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastStepX = e.clientX;
      dragged = false;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== pointerId || !running || overRef.current) return;
      const cellPx = Math.max(18, canvas.getBoundingClientRect().width / 12);
      const dx = e.clientX - lastStepX;
      if (Math.abs(dx) >= cellPx) {
        const steps = Math.trunc(dx / cellPx);
        const dir = Math.sign(steps);
        for (let i = 0; i < Math.abs(steps); i++) tryMove(dir, 0);
        lastStepX += steps * cellPx;
        dragged = true;
        draw();
      }
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      pointerId = -1;
      if (!running || overRef.current) return;
      const totalDx = e.clientX - startX;
      const totalDy = e.clientY - startY;
      if (!dragged && totalDy > 54 && Math.abs(totalDy) > Math.abs(totalDx) * 1.4) {
        hardDrop();
      } else if (!dragged && Math.hypot(totalDx, totalDy) < 24) {
        if (tryRotate()) draw();
      }
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    return () => {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, [running, draw, tryMove, tryRotate, hardDrop]);

  return (
    <div className="game-panel canvas-game acelya-game fullscreen-game">
      <div ref={hudRef} className="gf-classic-hud acelya-hud">
        <ScoreHud
          score={score}
          selfHigh={scoreGame.selfHigh}
          rivalHigh={scoreGame.rivalHigh}
          rivalName={scoreGame.rivalName}
          playerName={scoreGame.playerName}
        />
        <p className="round-label">
          Satır {lines} · Seviye {level} · {combo > 1 ? `Zincir ×${combo}` : "Art arda satırları tamamla"}
        </p>
        {!active && <p className="game-waiting">ℹ️ Başla&apos;ya basınca Tetris başlar</p>}
      </div>
      <ClassicField width={GAME_W} height={GAME_H}>
        <canvas ref={canvasRef} width={GAME_W} height={GAME_H} className="game-canvas touch-canvas tetris-canvas" />
      </ClassicField>
      <GameTouchBar gameId="tetris" />
      {over && (
        <div className="game-over">
          <p>🧱 Skor: {score}</p>
          <button type="button" className="btn-primary" onClick={reset}>
            Tekrar oyna
          </button>
        </div>
      )}
    </div>
  );
}
