"use client";

import "./classics/classic-stage.css";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useRegisterRestart } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { speak } from "@/lib/speech";
import { memoryDeck, partnerCards, partners } from "./classics/cardPairs";
import { shuffle } from "@/lib/utils";

const GAME_SLUG = "hafiza-kartlari";

const EASY = ["🍎", "🐶", "⭐", "🌸", "🎈", "🦋"];
const MEDIUM = ["🍎", "🐶", "⭐", "🌸", "🎈", "🦋", "🍊", "🐟", "🚗", "🌈"];
const HARD = [
  "🍎",
  "🐶",
  "⭐",
  "🌸",
  "🎈",
  "🦋",
  "🍊",
  "🐟",
  "🚗",
  "🌈",
  "🦄",
  "🍕",
  "⚽",
  "🎸",
];

type Level = { name: string; emoji: string; pairs: string[]; cols: number; related?: boolean };
const LEVELS: Level[] = [
  { name: "Kolay", emoji: "🐣", pairs: EASY, cols: 3 },
  { name: "Orta", emoji: "🐥", pairs: MEDIUM, cols: 4 },
  { name: "Zor", emoji: "🦅", pairs: HARD, cols: 4 },
  { name: "Eşini bul", emoji: "🔑", pairs: partnerCards, cols: 3, related:true },
];

type Card = { id: number; pair:number; emoji: string; matched: boolean };

export function MemoryGame() {
  const running = useGameRunning();
  const scoreGame = useGameScore(GAME_SLUG);
  const [levelIdx, setLevelIdx] = useState<number | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [locked, setLocked] = useState(false);
  const submitted = useRef(false);
  const waiting=useRef<ReturnType<typeof setTimeout>|null>(null);
  const cancelTurn=()=>{if(waiting.current!==null){clearTimeout(waiting.current);waiting.current=null;}};
  useEffect(()=>()=>{if(waiting.current!==null)clearTimeout(waiting.current);},[]);

  const level = levelIdx !== null ? LEVELS[levelIdx] : null;

  const startLevel = (idx: number) => {
    cancelTurn();
    const lv = LEVELS[idx];
    const deck = shuffle(memoryDeck(lv.pairs,lv.related)).map((card, id) => ({
      id,
      ...card,
      matched: false,
    }));
    setLevelIdx(idx);
    setCards(deck);
    setFlipped([]);
    setMoves(0);
    setStreak(0);
    setLocked(false);
    submitted.current = false;
    scoreGame.resetMilestones();
    sounds.tap();
  };

  // RewardSheet "Tekrar": aynı seviyeyi yeniden karıştır.
  useRegisterRestart(() => {
    if (levelIdx !== null) startLevel(levelIdx);
  });

  const won = level !== null && cards.length > 0 && cards.every((c) => c.matched);

  useEffect(() => {
    if (!won || submitted.current || levelIdx === null) return;
    submitted.current = true;
    // Skor = eşleşen çift sayısı (6 / 10 / 14), seviye = zorluk (1–3).
    void scoreGame.submitFinal(LEVELS[levelIdx].pairs.length, {
      level: levelIdx + 1,
    });
  }, [won, levelIdx, scoreGame]);

  const backToMenu = () => {
    cancelTurn();
    setLevelIdx(null);
    setCards([]);
    setFlipped([]);
  };

  const flip = (idx: number) => {
    if (!running || locked || flipped.includes(idx) || cards[idx].matched) return;
    sounds.tap();
    const next = [...flipped, idx];
    setFlipped(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      setLocked(true);
      const [a, b] = next;
      if (cards[a].pair === cards[b].pair) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        const allDone = cards.every((c, i) => c.matched || i === a || i === b);
        if (allDone) {
          sounds.win();
          haptic("win");
        } else if (nextStreak >= 2) {
          sounds.combo(nextStreak + 2);
          haptic("hit");
        } else {
          sounds.success();
          haptic("tick");
        }
        setCards((prev) =>
          prev.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c)),
        );
        setFlipped([]);
        setLocked(false);
      } else {
        setStreak(0);
        sounds.softWrong();
        waiting.current = setTimeout(() => {
          waiting.current = null;
          setFlipped([]);
          setLocked(false);
        }, 700);
      }
    }
  };

  if (level === null) {
    return (
      <div className="game-panel gf-memory-menu">
        <h2 className="count-prompt">
          <span aria-hidden>🃏</span>
        </h2>
        <div className="gf-memory-levels">
          {LEVELS.map((lv, i) => (
            <button
              key={lv.name}
              type="button"
              className="option-btn gf-memory-level"
              onClick={() => {
                speak(lv.name);
                startLevel(i);
              }}
              aria-label={`${lv.name}, ${lv.pairs.length} çift`}
            >
              <span className="gf-memory-level-emoji" aria-hidden>
                {lv.emoji}
              </span>
              <span>{lv.related ? lv.name : `${lv.pairs.length} 🃏`}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (won) {
    return (
      <div className="game-panel result-panel">
        <div className="result-emoji">🃏</div>
        <h2>Hepsini Eşleştirdin!</h2>
        <p className="result-score">
          {moves} hamle — {level.name}
        </p>
        <button
          type="button"
          className="btn-primary"
          onClick={backToMenu}
          style={{ marginRight: 8 }}
        >
          Seviye Seç
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={() => startLevel(levelIdx!)}
        >
          Tekrar Oyna
        </button>
      </div>
    );
  }

  return (
    <div className="game-panel gf-classic-memory">
      <p className="round-label">
        {level.emoji} · 👆 {moves}
        {streak >= 2 ? ` · 🔥 ${streak}` : ""}
      </p>
      {level.related && <p className="round-label" aria-label="Birlikte kullanılan eşleri bul">{level.pairs.map(first=><span key={first} style={{display:"inline-block",margin:"0 5px"}}>{first}·{partners[first]}</span>)}</p>}
      <div
        className="memory-grid"
        style={{
          "--classic-cols": level.cols,
          "--classic-wide-cols": Math.ceil(cards.length / (level.cols === 3 ? 2 : 3)),
        } as CSSProperties}
      >
        {cards.map((c, i) => {
          const show = c.matched || flipped.includes(i);
          return (
            <button
              key={`${c.id}-${i}`}
              type="button"
              className={`memory-card ${show ? "flipped" : ""} ${c.matched ? "matched" : ""}`}
              onClick={() => flip(i)}
              disabled={locked && !flipped.includes(i)}
            >
              <span className="card-back">?</span>
              <span className="card-front">{c.emoji}</span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className="btn-ghost clear-btn gf-memory-back"
        onClick={backToMenu}
        aria-label="Seviye seç"
      >
        <span aria-hidden>↩ 🐣🐥🦅</span>
      </button>
    </div>
  );
}
