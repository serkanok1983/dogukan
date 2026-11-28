"use client";

import { useEffect, useRef, useState } from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { useGameBoot, useRegisterRestart } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { speak } from "@/lib/speech";
import { Action, Cabinet, Stick, useStreetKeys } from "./street/Cabinet";
import {
  DISTRICTS,
  newStreet,
  stepStreet,
  streetJump,
  streetPunch,
  type Street,
  type StreetEvent,
} from "./street/fossil";
import { drawStreet } from "./street/fossilArt";
import { VIEW_H, VIEW_W } from "./street/art";

const INSTRUCTION =
  "Yön pediyle yürüyüp robot dinozorlarla aynı hizaya gel. A yumruk atar. Peş peşe üç yumruk güçlü vurur. B ile zıpla, havada A ile uçan tekme at. Kapı açılınca sağa ilerle. Klavyede oklar, Z ve X kullanılır.";
const KEYS = [
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "KeyZ",
  "KeyX",
  "Space",
] as const;
function instruments(s: Street) {
  return {
    zone: s.zone,
    hp: s.health,
    score: s.score,
    left: s.enemies.filter((e) => e.health > 0).length,
    move:
      s.chain > 0
        ? s.move === "kick"
          ? "Uçan tekme"
          : s.move === "strike"
            ? "Güçlü vuruş"
            : s.combo > 1
              ? `${s.combo} vuruş`
              : ""
        : "",
    clear: s.clear,
  };
}

export default function FossilStreet() {
  const canvas = useRef<HTMLCanvasElement>(null),
    fight = useRef<Street>(newStreet());
  const stick = useRef([0, 0]),
    keys = useRef(new Set<string>()),
    nextHud = useRef(0);
  const fullMotion = useRef(true);
  const running = useGameRunning(),
    scores = useGameScore("fosil-sokagi");
  const [hud, setHud] = useState(() => instruments(newStreet())),
    [result, setResult] = useState("");
  const clear = () => {
    stick.current = [0, 0];
    keys.current.clear();
  };
  const render = () => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx) drawStreet(ctx, fight.current, fullMotion.current);
  };
  const start = () => {
    fight.current = newStreet();
    clear();
    nextHud.current = 0;
    setResult("");
    setHud(instruments(fight.current));
    render();
    scores.resetMilestones();
  };
  useEffect(() => {
    const pref = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      fullMotion.current = !pref.matches;
    };
    sync();
    pref.addEventListener("change", sync);
    const screen = canvas.current;
    const resize = () => {
      if (!screen || !screen.clientHeight) return;
      const width = Math.min(
        VIEW_W,
        Math.round((VIEW_H * screen.clientWidth) / screen.clientHeight),
      );
      if (screen.width !== width) screen.width = width;
      const ctx = screen.getContext("2d");
      if (ctx) drawStreet(ctx, fight.current, fullMotion.current);
    };
    resize();
    const observer = new ResizeObserver(resize);
    if (screen) observer.observe(screen);
    return () => {
      observer.disconnect();
      pref.removeEventListener("change", sync);
    };
  }, []);
  useGameBoot(start);
  useRegisterRestart(start);

  const feedback = (events: StreetEvent[]) => {
    const s = fight.current;
    for (const event of events) {
      switch (event) {
        case "jump":
          sounds.jump();
          break;
        case "jab":
          sounds.drum(1);
          break;
        case "strike":
        case "kick":
          sounds.boost();
          break;
        case "hit":
          haptic("hit");
          sounds.pop();
          break;
        case "fall":
          sounds.coin();
          break;
        case "hurt":
          haptic("fail");
          sounds.softWrong();
          break;
        case "gate":
          sounds.success();
          speak("Kapı açıldı. Sağa ilerle.");
          break;
        case "district":
          sounds.levelUp();
          scores.reportLevel(s.zone);
          speak(DISTRICTS[s.zone]);
          break;
        case "win":
        case "out": {
          const won = event === "win";
          if (won) {
            scores.reportLevel(3);
            sounds.win();
          } else sounds.gameOver();
          const message = `${won ? "Garaj kapısı açıldı!" : "Tamir molası."} ${s.score} puan.`;
          setResult(message);
          speak(message + " Tekrar oyna.");
          void scores.submitFinal(s.score, { level: won ? 3 : s.zone });
          break;
        }
      }
    }
    if (events.length) {
      setHud(instruments(s));
      nextHud.current = s.time + 0.15;
    }
  };
  const punch = () => {
    if (running) feedback(streetPunch(fight.current));
  };
  const jump = () => {
    if (running) feedback(streetJump(fight.current));
  };
  useStreetKeys(
    running,
    KEYS,
    (code, down) => {
      if (!down) {
        keys.current.delete(code);
        return;
      }
      keys.current.add(code);
      if (code === "KeyZ") punch();
      if (code === "KeyX" || code === "Space") jump();
    },
    clear,
  );
  useGameLoop(running && !result, (frame) => {
    const s = fight.current,
      k = keys.current;
    const dx =
      Number(k.has("ArrowRight")) -
      Number(k.has("ArrowLeft")) +
      stick.current[0];
    const dy =
      Number(k.has("ArrowDown")) - Number(k.has("ArrowUp")) + stick.current[1];
    feedback(stepStreet(s, frame / 60, dx, dy, canvas.current?.width));
    render();
    if (s.time >= nextHud.current) {
      setHud(instruments(s));
      nextHud.current = s.time + 0.18;
      void scores.checkMilestone(s.score);
    }
  });
  const readout = hud.clear ? "Kapı açık →" : DISTRICTS[hud.zone];
  const details = `${DISTRICTS[hud.zone]}. ${hud.clear ? "Kapı açık. Sağa ilerle." : `${hud.left} robot kaldı.`} ${hud.move}. ${hud.hp} can. ${hud.score} puan. Rekorun ${scores.selfHigh}.`;
  return (
    <Cabinet
      canvas={canvas}
      title="Fosil Sokağı"
      readout={readout}
      instruction={INSTRUCTION}
      details={details}
      result={result}
      restart={start}
      stats={
        <>
          <span>♥ {hud.hp}</span>
          <span>{hud.move || `${hud.left} robot`}</span>
          <span>★ {hud.score}</span>
        </>
      }
    >
      <Stick
        onMove={(x, y) => {
          if (running) stick.current = [x, y];
        }}
      />
      <div className="gf-street-actions">
        <Action label="Vur" glyph="A" onPress={punch} accent />
        <Action label="Zıpla" glyph="B" onPress={jump} />
      </div>
    </Cabinet>
  );
}
