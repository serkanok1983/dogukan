"use client";

import "./classics/classic-stage.css";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { matchGameKey } from "@/lib/gameKeys";
import { useGameActive, useGameBoot } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";

import { ROUTES, canSlide, scrambleRoute } from "./classics/puzzleRoutes";
import { speak } from "@/lib/speech";

const GAME_SLUG = "kaydir-puzzle";

export function SlidingPuzzle() {
  const active = useGameActive();
  const running = useGameRunning();
  const scoreGame = useGameScore(GAME_SLUG);
  const [stage, setStage] = useState(1);
  const route = ROUTES[(stage - 1) % ROUTES.length];
  const { goal: GOAL, marks: EMOJI } = route;
  const [board, setBoard] = useState(() => scrambleRoute(1));
  const [moves, setMoves] = useState(0);
  const submittedStageRef = useRef(0);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  const won = board.every((v, i) => v === GOAL[i]);

  useGameBoot(() => {
    scoreGame.resetMilestones();
  });

  useEffect(() => {
    if (!won || submittedStageRef.current === stage) return;
    submittedStageRef.current = stage;
    const bonus = Math.max(40, 220 - moves * 4) + (stage - 1) * 60;
    scoreGame.reportLevel(stage);
    void scoreGame.submitFinal(bonus, { level: stage });
  }, [won, stage, moves, scoreGame]);

  const advance = () => {
    const nextStage = stage + 1;
    setStage(nextStage);
    setBoard(scrambleRoute(nextStage));
    setMoves(0);
    scoreGame.resetMilestones();
    speak(ROUTES[(nextStage - 1) % ROUTES.length].name);
  };

  const slideTile = useCallback(
    (i: number) => {
      if (!running || i < 0 || i >= board.length || board[i] === 0) return;
      if (!canSlide(board, i)) {
        sounds.softWrong();
        return;
      }
      const empty = board.indexOf(0);
      const next = [...board];
      [next[empty], next[i]] = [next[i], next[empty]];
      setBoard(next);
      setMoves((m) => m + 1);
      haptic("tick");
      sounds.tap();
      if (next.every((v, idx) => v === GOAL[idx])) {
        haptic("win");
        sounds.win();
      }
    },
    [GOAL, board, running],
  );

  // Ok tuşları boşluğa komşu taşı boş kareye kaydırır.
  useEffect(() => {
    if (!running || won) return;
    const onKey = (e: KeyboardEvent) => {
      const empty = board.indexOf(0);
      const er = Math.floor(empty / 3);
      const ec = empty % 3;
      let target = -1;
      if (matchGameKey(e, "ArrowUp") && er < 2) target = empty + 3;
      else if (matchGameKey(e, "ArrowDown") && er > 0) target = empty - 3;
      else if (matchGameKey(e, "ArrowLeft") && ec < 2) target = empty + 1;
      else if (matchGameKey(e, "ArrowRight") && ec > 0) target = empty - 1;
      if (target >= 0) {
        e.preventDefault();
        slideTile(target);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [board, running, slideTile, won]);

  const movable = useMemo(() => {
    const set = new Set<number>();
    board.forEach((v, i) => {
      if (v !== 0 && canSlide(board, i)) set.add(i);
    });
    return set;
  }, [board]);

  if (won) {
    return (
      <div className="game-panel result-panel">
        <div className="result-emoji">🧩</div>
        <h2>{route.name} tamamlandı.</h2>
        <p className="result-score">{moves} hamlede bitirdin</p>
        <button type="button" className="btn-primary" onClick={advance}>
          Sonraki rota
        </button>
      </div>
    );
  }

  return (
    <div className="game-panel gf-classic-puzzle">
      <p className="round-label puzzle-goal-text">
        <strong>{stage}. rota · {route.name}</strong> · Taşları haritadaki sıraya getir
      </p>
      {!active && <p className="game-waiting">ℹ️ Başla&apos;ya basınca puzzle karışır</p>}

      <div className="puzzle-goal-wrap" aria-label="Hedef sıra">
        <span className="puzzle-goal-label">Hedef 🎯</span>
        <div className="puzzle-grid puzzle-grid-goal">
          {GOAL.map((v, i) => (
            <div key={`goal-${i}`} className={`puzzle-tile puzzle-tile-goal ${v === 0 ? "empty" : ""}`}>
              {v !== 0 ? EMOJI[v - 1] : ""}
            </div>
          ))}
        </div>
      </div>

      <p className="hint-text puzzle-hint">Boş kareye <strong>yanındaki</strong> parlayan emojiye dokun</p>
      <p className="round-label">Hamle: {moves}</p>

      <div
        className="puzzle-grid"
        onPointerDown={(e) => {
          swipeStart.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const st = swipeStart.current;
          swipeStart.current = null;
          if (!st || !running) return;
          const dx = e.clientX - st.x;
          const dy = e.clientY - st.y;
          if (Math.hypot(dx, dy) < 28) return;
          const empty = board.indexOf(0);
          const er = Math.floor(empty / 3);
          const ec = empty % 3;
          let target = -1;
          if (Math.abs(dx) > Math.abs(dy)) {
            if (dx > 0 && ec > 0) target = empty - 1;
            else if (dx < 0 && ec < 2) target = empty + 1;
          } else {
            if (dy > 0 && er > 0) target = empty - 3;
            else if (dy < 0 && er < 2) target = empty + 3;
          }
          if (target >= 0) slideTile(target);
        }}
      >
        {board.map((v, i) => (
          <button
            key={i}
            type="button"
            className={`puzzle-tile ${v === 0 ? "empty" : ""} ${movable.has(i) ? "can-move" : ""} ${v !== 0 && GOAL[i] === v ? "in-place" : ""}`}
            onClick={() => slideTile(i)}
            disabled={v === 0}
            aria-label={v === 0 ? "Boş kare" : `${EMOJI[v - 1]}${movable.has(i) ? ", kaydırılabilir" : ""}`}
          >
            {v !== 0 ? EMOJI[v - 1] : ""}
          </button>
        ))}
      </div>
    </div>
  );
}
