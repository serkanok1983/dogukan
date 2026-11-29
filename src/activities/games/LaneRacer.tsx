"use client";

import { useEffect, useRef, useState } from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { useGameBoot, useRegisterRestart } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { readJSON, writeJSON, rallyGarageKey } from "@/lib/storage";
import {
  CARS,
  TRACKS,
  readGarage,
  sectionAt,
  lapTime,
  type Garage,
  type CarId,
  type RouteId,
} from "./street/garage";
import { RallyGarage } from "./street/RallyGarage";
import { useSettings } from "@/lib/settings";
import { startRallyEngine } from "./street/rallyEngine";
import { playActionCue } from "./actionAudio";
import { Action, Cabinet, useStreetKeys } from "./street/Cabinet";
import {
  trackAt,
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

function courseReadout(s: Race) {
  if (s.air > 0) return "↗ Havadasın!";
  if (s.beaconLit) return "◉ İkinci feneri yak";
  if (s.gateFlash > 0) {
    switch (s.route) {
      case "bogaz":
        if (s.shield) return "◇ Kalkan hazır";
        break;
      case "buz":
      case "ruzgar":
        return "↑ Hız şeridi";
      case "kanyon":
        return "◷ +3 saniye";
      case "cam":
      case "kemer":
        return `⚑ ${s.gates} kapı · +80`;
    }
  }
  if (s.draftFlash > 0) return "ϟ İz bonusu +90";
  if (s.draft > 0) return `Hava koridoru · %${Math.round(s.draft * 100)}`;
  const track = trackAt(s);
  const section = s.elapsed > 3 && sectionAt(track, s.distance);
  return `${s.stage + 1}/3 · ${section ? section.name : TRACKS[track].name}`;
}

function instruments(s: Race) {
  return {
    readout: courseReadout(s),
    car: s.car,
    lane: s.lane,
    speed: Math.round(s.speed * 3.6),
    clock: Math.ceil(s.remaining),
    cells: s.cells,
    health: s.body,
    shield: s.shield,
    score: s.score,
  };
}

export function LaneRacer() {
  const canvas = useRef<HTMLCanvasElement>(null),
    race = useRef<Race>(newRace());
  const running = useGameRunning(),
    scores = useGameScore("serit-yarisi");
  const [hud, setHud] = useState(() => instruments(newRace()));
  const [result, setResult] = useState("");
  const [garage, setGarage] = useState<Garage | null>(null);
  const saved = useRef(readGarage(null));
  const driving = running && !garage && !result;
  const soundEnabled = useSettings((s) => s.soundOn);
  const engine = useRef<ReturnType<typeof startRallyEngine>>(undefined);
  useEffect(() => {
    if (!driving || !soundEnabled) return;
    engine.current = startRallyEngine(hud.car);
    return () => {
      engine.current?.stop();
      engine.current = undefined;
    };
  }, [driving, hud.car, soundEnabled]);
  const nextHud = useRef(0);
  const lastScreenTap = useRef(0);
  const reduceMotion = useRef(false);
  const render = () => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx) drawRace(ctx, race.current, reduceMotion.current);
  };
  const loadGarage = () =>
    scores.player
      ? readGarage(
          readJSON<unknown>(rallyGarageKey(scores.player), saved.current),
        )
      : saved.current;
  const store = (next: Garage) => {
    saved.current = next;
    if (scores.player) writeJSON(rallyGarageKey(scores.player), next);
  };
  const reset = () => {
    race.current = newRace(saved.current.car, saved.current.route);
    setGarage(null);
    nextHud.current = 0;
    setHud(instruments(race.current));
    setResult("");
    render();
    scores.resetMilestones();
  };
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => {
      reduceMotion.current = motion.matches;
    };
    updateMotion();
    motion.addEventListener("change", updateMotion);
    const screen = canvas.current;
    const resize = () => {
      if (!screen || !screen.clientWidth || !screen.clientHeight) return;
      screen.height = Math.round(screen.width * screen.clientHeight / screen.clientWidth);
      const ctx = screen.getContext("2d");
      if (ctx) drawRace(ctx, race.current, reduceMotion.current);
    };
    const observer = new ResizeObserver(resize);
    if (screen) observer.observe(screen);
    resize();
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", updateMotion);
    };
  }, []);
  const raceWith = (car: CarId, route: RouteId) => {
    store({ ...loadGarage(), car, route });
    sounds.tap();
    reset();
  };
  useGameBoot(() => {
    saved.current = loadGarage();
    reset();
  });
  useRegisterRestart(reset);
  const turn = (dir: number) => {
    if (driving && !race.current.done) {
      const lane = race.current.lane;
      steer(race.current, dir);
      if (lane !== race.current.lane) playActionCue("gear");
    }
  };
  const turbo = () => {
    if (driving && boostRace(race.current)) {
      playActionCue("nitro");
      haptic("tick");
      setHud(instruments(race.current));
    }
  };
  useStreetKeys(
    driving,
    KEYS,
    (code, down) => {
      if (!down) return;
      if (code === "Space") turbo();
      else turn(code === "ArrowLeft" || code === "KeyA" ? -1 : 1);
    },
    () => {},
  );

  useGameLoop(driving, (frame) => {
    const s = race.current,
      events = stepRace(s, frame / 60);
    engine.current?.rev(
      s.speed,
      s.boost,
      s.stun,
      sectionAt(trackAt(s), s.distance)?.surface ?? TRACKS[trackAt(s)].surface,
      Math.min(1, Math.abs(s.tilt)),
      true,
      s.air > 0,
    );
    for (const event of events) {
      switch (event) {
        case "launch":
          playActionCue("speedStrip", 0.86);
          haptic("tick");
          break;
        case "land":
          playActionCue("stoneSteps", 0.72);
          break;
        case "clear":
          playActionCue("overtake", 1.16);
          break;
        case "scuff":
          playActionCue("skid", 0.83);
          haptic("hit");
          break;
        case "lit":
        case "pair":
          playActionCue("checkpoint", event === "lit" ? 0.82 : 1.22);
          haptic("tick");
          break;
        case "strip":
          playActionCue("speedStrip");
          haptic("tick");
          break;
        case "clock":
        case "slalom":
          playActionCue("checkpoint", event === "clock" ? 0.9 : 1.15);
          haptic("tick");
          break;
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
            const book = loadGarage();
            if (s.elapsed < (book.records[s.route] ?? Infinity)) {
              store({
                ...book,
                records: { ...book.records, [s.route]: s.elapsed },
              });
            }
            scores.reportLevel(3);
            sounds.win();
          } else sounds.gameOver();
          const finish = won
            ? "Damalı bayrak!"
            : s.body <= 0
              ? "Pit molası."
              : "Süre doldu.";
          const special =
            s.route === "lav"
              ? `${s.rocksCleared} kaya · `
              : s.route === "bogaz"
                ? `${s.pairs} fener çifti · `
                : "";
          const message = `${finish} ${won ? lapTime(s.elapsed) + " · " : ""}${special}${s.passed} sollama, ${s.score} puan.`;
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
  return (
    <>
      <Cabinet
        canvas={canvas}
        title={CARS[hud.car].name}
        headerAction={
          <button
            type="button"
            className="gf-rally-open"
            onClick={() => {
              sounds.tap();
              setGarage(saved.current);
            }}
          >
            Garaj
          </button>
        }
        readout={hud.readout}
        instruction={INSTRUCTION}
        records={
          scores.rivalName
            ? `Rekorun ${scores.selfHigh} · ${scores.rivalName} ${scores.rivalHigh}`
            : scores.selfHigh
              ? `Rekorun ${scores.selfHigh}`
              : undefined
        }
        onSwipe={turn}
        onScreenTap={() => {
          const now = performance.now();
          if (now - lastScreenTap.current < 340) {
            lastScreenTap.current = 0;
            turbo();
          } else {
            lastScreenTap.current = now;
          }
        }}
        result={result}
        restart={reset}
        stats={
          <>
            <span
              aria-label={`${hud.speed} kilometre saatte, ${["sol", "orta", "sağ"][hud.lane + 1]} şerit`}
            >
              {hud.speed} km/sa
            </span>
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
      {garage && running && (
        <RallyGarage
          saved={garage}
          onRace={raceWith}
          onBack={() => {
            sounds.tap();
            setGarage(null);
          }}
        />
      )}
    </>
  );
}
