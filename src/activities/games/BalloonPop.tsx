"use client";

import "./classics/classic-stage.css";

import { useCallback, useEffect, useRef, useState } from "react";
import { useGameBoot, useRegisterRestart } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useActivityStats } from "@/hooks/useProgress";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";
import { SayButton } from "@/components/SayButton";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { speak } from "@/lib/speech";
import { randInt, shuffle } from "@/lib/utils";

const GAME_SLUG = "balon-patlat";
const ROUNDS = 6;

type Balloon = { id: number; answer: number; color: string };
type Problem = { a: number; b: number; missing: boolean; order: number[] };

function makeProblem(missing = false, maxAddend = 5): Problem {
  const a = randInt(1, maxAddend);
  const b = randInt(1, maxAddend);
  // Doğru balon her turda başka yerde olsun ("hep soldakine bas" öğrenilmesin).
  return { a, b, missing, order: shuffle([0, 1, 2, 3]) };
}

function problemSay(p: Problem): string {
  return p.missing ? `${p.a} üstüne kaç eklersen ${p.a + p.b} eder?` : `${p.a} artı ${p.b} kaç eder?`;
}

export function BalloonPop() {
  const running = useGameRunning();
  const ease = useActivityStats(GAME_SLUG)?.ease ?? 0.7;
  const maxAddend = ease >= 0.85 ? 7 : 5;
  const [round, setRound] = useState(0);
  const [problem, setProblem] = useState<Problem>(() => makeProblem(false, maxAddend));
  const [popped, setPopped] = useState<number | null>(null);
  const [wrongIds, setWrongIds] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const scoreGame = useGameScore(GAME_SLUG);
  const submitted = useRef(false);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { a, b, missing } = problem;
  const correct = missing ? b : a + b;

  const options: Balloon[] = [
    { id: 1, answer: correct, color: "#ff6b9d" },
    { id: 2, answer: correct + 1, color: "#4ecdc4" },
    { id: 3, answer: correct - 1, color: "#ffd93d" },
    { id: 4, answer: correct + 2, color: "#a78bfa" },
  ];
  const balloons = problem.order
    .map((i) => options[i])
    .filter((bl) => bl.answer > 0);

  const done = round >= ROUNDS;

  useEffect(
    () => () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    },
    [],
  );

  const pop = (ans: number, id: number) => {
    if (!running || popped !== null || done || wrongIds.includes(id)) return;
    if (ans === correct) {
      sounds.pop();
      haptic("tick");
      setPopped(id);
      setScore((s) => s + 1);
      advanceTimer.current = setTimeout(() => {
        advanceTimer.current = null;
        setPopped(null);
        setWrongIds([]);
        const nextRound = round + 1;
        if (nextRound < ROUNDS) {
          const next = makeProblem(nextRound >= ROUNDS / 2, maxAddend);
          setProblem(next);
          speak(problemSay(next));
        }
        setRound(nextRound);
      }, 420);
    } else {
      setWrongIds((prev) => [...prev, id]);
      sounds.softWrong();
      haptic("fail");
    }
  };

  useEffect(() => {
    if (done && !submitted.current) {
      submitted.current = true;
      sounds.win();
      void scoreGame.submitFinal(score);
    }
  }, [done, score, scoreGame]);

  const restart = useCallback(() => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    advanceTimer.current = null;
    const first = makeProblem(false, maxAddend);
    setRound(0);
    setScore(0);
    setPopped(null);
    setWrongIds([]);
    setProblem(first);
    submitted.current = false;
    scoreGame.resetMilestones();
    speak(problemSay(first));
  }, [maxAddend, scoreGame]);

  useGameBoot(restart);
  useRegisterRestart(restart);

  if (done) {
    return (
      <div className="game-panel result-panel">
        <div className="result-emoji">🎈</div>
        <h2>
          Hepsi patladı! <SayButton text={`Hepsi patladı! ${score} balon.`} size={56} />
        </h2>
        <p className="result-score">{score} doğru balon</p>
        <button type="button" className="btn-primary" onClick={restart}>
          Tekrar oyna
        </button>
      </div>
    );
  }

  return (
    <div className="game-panel gf-balloons">
      <ScoreHud
        score={score}
        selfHigh={scoreGame.selfHigh}
        rivalHigh={scoreGame.rivalHigh}
        rivalName={scoreGame.rivalName}
        playerName={scoreGame.playerName}
      />
      <p className="round-label" aria-label={`Tur ${round + 1} / ${ROUNDS}`}>
        {missing ? "☁ Bulut Geçidi " : "🎈 Balon Limanı "}
        {round + 1}/{ROUNDS}
      </p>
      <div className="gf-balloons-ask">
        <h2 className="count-prompt">
          {missing ? `${a} + ? = ${a + b}` : `${a} + ${b} = ?`}
        </h2>
        <SayButton text={problemSay(problem)} size={56} />
      </div>
      <div className="balloon-sky">
        {balloons.map((bl) => (
          <button
            key={`${round}-${bl.id}`}
            type="button"
            className={`balloon${popped === bl.id ? " gf-popped" : ""}`}
            style={{
              background: bl.color,
              opacity: wrongIds.includes(bl.id) ? 0.45 : 1,
            }}
            onClick={() => pop(bl.answer, bl.id)}
            disabled={wrongIds.includes(bl.id)}
            aria-label={String(bl.answer)}
          >
            <span className="balloon-num">{bl.answer}</span>
            <span className="balloon-string" />
          </button>
        ))}
      </div>
    </div>
  );
}
