"use client";

import "./classics/classic-stage.css";

import { useMemo, useState } from "react";
import { useGameActive } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { sounds } from "@/lib/sounds";

import { ROUTES, canSlide, scrambleRoute } from "./classics/puzzleRoutes";
import { speak } from "@/lib/speech";

export function SlidingPuzzle() {
  const active = useGameActive();
  const running = useGameRunning();
  const [stage, setStage] = useState(1);
  const route=ROUTES[(stage-1)%ROUTES.length];
  const {goal:GOAL, marks:EMOJI} = route;
  const [board, setBoard] = useState(() => scrambleRoute(1));
  const [moves, setMoves] = useState(0);

  const won = board.every((v, i) => v === GOAL[i]);

  const advance = () => {
    setStage(stage+1);
    setBoard(scrambleRoute(stage+1));
    setMoves(0);
    speak(ROUTES[stage%ROUTES.length].name);
  };

  const tap = (i: number) => {
    if (!running || board[i] === 0) return;
    if (!canSlide(board, i)) {
      sounds.wrong();
      return;
    }
    const empty = board.indexOf(0);
    const next = [...board];
    [next[empty], next[i]] = [next[i], next[empty]];
    setBoard(next);
    setMoves((m) => m + 1);
    sounds.tap();
    if (next.every((v, idx) => v === GOAL[idx])) sounds.win();
  };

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

      <div className="puzzle-grid">
        {board.map((v, i) => (
          <button
            key={i}
            type="button"
            className={`puzzle-tile ${v === 0 ? "empty" : ""} ${movable.has(i) ? "can-move" : ""} ${v !== 0 && GOAL[i] === v ? "in-place" : ""}`}
            onClick={() => tap(i)}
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

