"use client";

import { useEffect, useRef, useState } from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { useGameBoot, useRegisterRestart } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { useSettings } from "@/lib/settings";
import { startRallyEngine } from "./street/rallyEngine";
import { playActionCue } from "./actionAudio";
import { Action, Cabinet, useStreetKeys } from "./street/Cabinet";
import {
  CIRCUITS,
  boostRace,
  newRace,
  steer,
  stepRace,
  type Race,
} from "./street/rally";
import { drawRace } from "./street/rallyArt";

const KEYS = ["ArrowLeft", "ArrowRight", "Space", "KeyA", "KeyD"] as const;
const INSTRUCTION =
  "Sol ve sağ düğmeleriyle şerit değiştir. Ekranı yana kaydırarak da dönebilirsin. Rakibin arkasında kalıp nitro kazan, sonra solla. Yıldızları ve kalkanları topla. Nitro doluyken nitroya ya da boşluk tuşuna bas.";

function instruments(s: Race) {
  return {
    stage: s.stage,
    speed: Math.round(s.speed * 3.6),
    clock: Math.ceil(s.remaining),
    cells: s.cells,
    health: s.body,
    shield: s.shield,
    score: s.score,
    draft: s.draft,
    draftFlash: s.draftFlash,
  };
}

export function LaneRacer() {
  const canvas = useRef<HTMLCanvasElement>(null),
    race = useRef<Race>(newRace());
  const running = useGameRunning(),
    scores = useGameScore("serit-yarisi");
  const [hud, setHud] = useState(() => instruments(newRace()));
  const [result, setResult] = useState("");
  const soundEnabled = useSettings((s) => s.soundOn);
  const engine = useRef<ReturnType<typeof startRallyEngine>>(undefined);
  useEffect(() => {
    if (!running || result || !soundEnabled) return;
    engine.current = startRallyEngine();
    return () => {
      engine.current?.stop();
      engine.current = undefined;
    };
  }, [running, result, soundEnabled]);
  const nextHud = useRef(0);
  const render = () => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx) drawRace(ctx, race.current);
  };
  const reset = () => {
    race.current = newRace();
    nextHud.current = 0;
    setHud(instruments(race.current));
    setResult("");
    render();
    scores.resetMilestones();
  };
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx) drawRace(ctx, race.current);
  }, []);
  useGameBoot(reset);
  useRegisterRestart(reset);
  const turn = (dir: number) => {
    if (running && !race.current.done) {
      const lane = race.current.lane;
      steer(race.current, dir);
      if (lane !== race.current.lane) playActionCue("gear");
    }
  };
  const turbo = () => {
    if (running && boostRace(race.current)) {
      playActionCue("nitro");
      haptic("tick");
      setHud(instruments(race.current));
    }
  };
  useStreetKeys(
    running,
    KEYS,
    (code, down) => {
      if (!down) return;
      if (code === "Space") turbo();
      else turn(code === "ArrowLeft" || code === "KeyA" ? -1 : 1);
    },
    () => {},
  );

  useGameLoop(running && !result, (frame) => {
    const s = race.current,
      events = stepRace(s, frame / 60);
    engine.current?.rev(s.speed, s.boost, s.stun);
    for (const event of events) {
      switch (event) {
        case "draft":
          playActionCue("slipstream");
          haptic("tick");
          break;
        case "pass":
          playActionCue("overtake");
          break;
        case "hit":
          playActionCue("skid");
          haptic("hit");
          break;
        case "save":
          playActionCue("guard");
          break;
        case "star":
          sounds.star();
          break;
        case "shield":
          sounds.success();
          break;
        case "cell":
          sounds.boost();
          break;
        case "stage":
          scores.reportLevel(s.stage);
          sounds.levelUp();
          break;
        case "win":
        case "out": {
          const won = event === "win";
          if (won) {
            scores.reportLevel(3);
            sounds.win();
          } else sounds.gameOver();
          const finish = won
            ? "Damalı bayrak!"
            : s.body <= 0
              ? "Pit molası."
              : "Süre doldu.";
          const message = `${finish} ${s.passed} sollama, ${s.score} puan.`;
          setResult(message);
          void scores.submitFinal(s.score, { level: won ? 3 : s.stage });
          break;
        }
      }
    }
    render();
    if (s.elapsed >= nextHud.current || events.length) {
      setHud(instruments(s));
      nextHud.current = s.elapsed + 0.18;
      void scores.checkMilestone(s.score);
    }
  });
  const readout =
    hud.draftFlash > 0
      ? "ϟ İz bonusu +90"
      : hud.draft > 0
        ? `Hava koridoru · %${Math.round(hud.draft * 100)}`
        : `${hud.stage + 1}/3 · ${CIRCUITS[hud.stage]}`;
  return (
    <Cabinet
      canvas={canvas}
      title="Şerit Yarışı"
      readout={readout}
      instruction={INSTRUCTION}
      records={
        scores.rivalName
          ? `Rekorun ${scores.selfHigh} · ${scores.rivalName} ${scores.rivalHigh}`
          : scores.selfHigh
            ? `Rekorun ${scores.selfHigh}`
            : undefined
      }
      onSwipe={turn}
      result={result}
      restart={reset}
      stats={
        <>
          <span>{hud.speed} km/sa</span>
          <span>◷ {hud.clock}</span>
          <span>
            ♥ {hud.health}
            {hud.shield ? " ◇" : ""}
          </span>
          <span>★ {hud.score}</span>
        </>
      }
    >
      <div className="gf-street-actions">
        <Action label="Sol" glyph="◀" onPress={() => turn(-1)} />
        <Action label="Sağ" glyph="▶" onPress={() => turn(1)} />
      </div>
      <Action label={`Nitro ${hud.cells}`} glyph="ϟ" accent onPress={turbo} />
    </Cabinet>
  );
}
