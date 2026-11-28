"use client";

import { useClassicWidth } from "./classics/useClassicField";
import { ClassicField } from "./classics/ClassicField";

import { useCallback, useEffect, useRef, useState } from "react";
import { mountClassicAsteroids, type AsteroidsHooks } from "./asteroids/mountClassicAsteroids";
import { useGameActive } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { GameTouchBar } from "@/components/GameTouchBar";
import "./asteroids.css";

const GAME_SLUG = "asteroids";
const GAME_H = 570;

export function Asteroids() {
  const active = useGameActive();
  const running = useGameRunning();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const GAME_W = useClassicWidth(canvasRef, 760, GAME_H);
  const [score, setScore] = useState(0);
  const scoreGame = useGameScore(GAME_SLUG);
  const scoreRef = useRef(0);
  const bestRef = useRef(0);
  const submitted = useRef(false);

  const runningRef = useRef(running);
  const activeRef = useRef(active);
  useEffect(() => {
    runningRef.current = running;
    activeRef.current = active;
  }, [running, active]);

  useEffect(() => {
    bestRef.current = scoreGame.selfHigh;
  }, [scoreGame.selfHigh]);

  const hooksRef = useRef<AsteroidsHooks>({
    onScore: () => {},
    onGameOver: () => {},
    onNewGame: () => {},
    getHighScore: () => 0,
    setHighScore: () => {},
  });

  // Motor köprüsü her render'dan sonra en güncel kapanışlara bağlanır (render sırasında ref yazılmaz).
  useEffect(() => {
    hooksRef.current = {
      onScore: (s) => {
        scoreRef.current = s;
        setScore(s);
        if (s > 0 && s % 200 < 50) void scoreGame.checkMilestone(s);
      },
      onGameOver: (s) => {
        scoreRef.current = s;
        setScore(s);
        if (!submitted.current) {
          submitted.current = true;
          void scoreGame.submitFinal(s);
        }
      },
      onNewGame: () => {
        submitted.current = false;
        scoreRef.current = 0;
        setScore(0);
        scoreGame.resetMilestones();
      },
      getHighScore: () => bestRef.current,
      setHighScore: (n) => {
        bestRef.current = n;
      },
    };
  });

  const bridgeRef = useRef<AsteroidsHooks>({
    onScore: (s) => hooksRef.current.onScore(s),
    onGameOver: (s) => hooksRef.current.onGameOver(s),
    onNewGame: () => hooksRef.current.onNewGame?.(),
    getHighScore: () => hooksRef.current.getHighScore(),
    setHighScore: (n) => hooksRef.current.setHighScore(n),
  });

  const isActive = useCallback(() => activeRef.current && runningRef.current, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return mountClassicAsteroids(canvas, bridgeRef.current, isActive);
  }, [isActive]);

  return (
    <div className="asteroids-game">
      <header className="gf-classic-hud asteroids-hud">
        <h1 className="asteroids-title">Asteroids 🚀</h1>
        <p className="asteroids-hint">← → dön · ↑ ileri · Boşluk ateş</p>
        <p className="asteroids-rival">
          Puan: {score} · Rekor: {scoreGame.selfHigh}
        </p>
        {!active && (
          <p className="game-waiting asteroids-waiting">
            ℹ️ Başla&apos;ya basınca uzay savaşı başlar
          </p>
        )}
      </header>
      <ClassicField width={GAME_W} height={GAME_H}>
          <canvas
            ref={canvasRef}
            width={GAME_W}
            height={GAME_H}
            className="asteroids-canvas"
            role="img"
            aria-label="Asteroids oyun alanı"
          />
      </ClassicField>

      <GameTouchBar gameId="asteroids" />
    </div>
  );
}
