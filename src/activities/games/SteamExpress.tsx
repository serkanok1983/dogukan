"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { useGameBoot, useRegisterRestart } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { playActionCue } from "./actionAudio";
import { createSceneLayer, type Layer } from "./sky/sceneLayer";
import {
  VALLEYS,
  blowWhistle,
  createRailway,
  stepRailway,
  toggleDrawbridge,
  toggleSpecificSwitch,
  type RailwayWorld,
} from "./express/railway";
import { buildDynamicRailway, buildValleyTerrain } from "./express/railwayMesh";
import "./express/express.css";

const EMPTY_MESH = new Float32Array(0);

function readHud(w: RailwayWorld) {
  const hint = w.waitingAtBridge
    ? "Köprüyü indir ve nehri geç!"
    : w.wagons.length === 0
      ? w.sidingSwitch
        ? "Tren yük rampasına giriyor"
        : "Yük almak için Yük Makası’nı aç"
      : w.stationSwitch
        ? "Vagonlar istasyona gidiyor!"
        : "Teslimat için Gar Makası’nı aç";
  return {
    valley: w.valleyIndex + 1,
    name: w.spec.name,
    delivered: w.delivered,
    quota: w.spec.quota,
    wagons: w.wagons.length,
    sidingOn: w.sidingSwitch,
    stationOn: w.stationSwitch,
    hasBridge: w.spec.hasBridge,
    bridgeDown: w.bridgeDown,
    score: w.score,
    hint,
    won: w.won,
  };
}

export default function SteamExpress() {
  const running = useGameRunning();
  const { resetMilestones, reportLevel, submitFinal, checkMilestone } =
    useGameScore("buharli-ekspres");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layerRef = useRef<Layer | null>(null);
  const terrainRef = useRef<{ valley: number; mesh: Float32Array }>({
    valley: -1,
    mesh: EMPTY_MESH,
  });
  const worldRef = useRef<RailwayWorld>(createRailway(0, 0));
  const yawRef = useRef(0);
  const dragRef = useRef<{ id: number; x: number; moved: number } | null>(null);
  const [hud, setHud] = useState(() => readHud(createRailway(0, 0)));
  const [finishedAll, setFinishedAll] = useState(false);

  const renderScene = () => {
    const el = canvasRef.current;
    const layer = layerRef.current;
    if (!el || !layer || !el.width || !el.height) return;
    const w = worldRef.current;
    if (terrainRef.current.valley !== w.valleyIndex) {
      terrainRef.current = {
        valley: w.valleyIndex,
        mesh: buildValleyTerrain(w),
      };
    }
    const yaw = yawRef.current;
    const dist = el.width > el.height ? 15.8 : 19.2;
    const camY = el.width > el.height ? 11.2 : 13.4;
    layer.draw(
      {
        x: -Math.sin(yaw) * dist,
        y: camY,
        z: -Math.cos(yaw) * dist,
        sine: Math.sin(yaw),
        cosine: Math.cos(yaw),
        pitch: 0.62,
        focal: Math.min(el.height * 0.92, el.width * 1.05),
        w: el.width,
        h: el.height,
      },
      { sky: w.spec.sky, horizon: w.spec.horizon },
      terrainRef.current.mesh,
      EMPTY_MESH,
      buildDynamicRailway(w),
    );
  };

  const resetAll = () => {
    worldRef.current = createRailway(0, 0);
    yawRef.current = 0;
    setFinishedAll(false);
    setHud(readHud(worldRef.current));
    resetMilestones();
    renderScene();
  };

  useGameBoot(resetAll);
  useRegisterRestart(resetAll);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    layerRef.current = createSceneLayer(el);
    const resize = () => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        1.6,
        1100 / Math.max(rect.width, rect.height),
      );
      el.width = Math.max(2, Math.round(rect.width * ratio));
      el.height = Math.max(2, Math.round(rect.height * ratio));
      renderScene();
    };
    const obs = new ResizeObserver(resize);
    obs.observe(el);
    resize();
    return () => {
      obs.disconnect();
      layerRef.current?.dispose();
      layerRef.current = null;
    };
  }, []);

  const handleEvents = (events: ReturnType<typeof stepRailway>) => {
    const w = worldRef.current;
    for (const ev of events) {
      if (ev === "switch") {
        playActionCue("gear", 1.08);
        haptic("tick");
      } else if (ev === "bridge") {
        playActionCue("winch");
        haptic("hit");
      } else if (ev === "whistle") {
        sounds.bell(3);
        haptic("tick");
      } else if (ev === "pickup") {
        playActionCue("timberChop", 1.15);
        sounds.coin();
        haptic("tick");
      } else if (ev === "deliver") {
        playActionCue("checkpoint", 1.2);
        sounds.star();
        haptic("win");
      } else if (ev === "waitBridge") {
        sounds.bell(1);
      } else if (ev === "valleyClear") {
        reportLevel(w.valleyIndex + 1);
        sounds.levelUp();
        haptic("win");
        if (w.valleyIndex + 1 >= VALLEYS.length) {
          setFinishedAll(true);
          void submitFinal(w.score, { level: VALLEYS.length });
        }
      }
    }
    if (events.some((e) => e !== "chug")) {
      setHud(readHud(w));
      void checkMilestone(w.score);
    }
  };

  const flipSiding = () => {
    if (!running || finishedAll) return;
    handleEvents(toggleSpecificSwitch(worldRef.current, "siding"));
    renderScene();
  };

  const flipStation = () => {
    if (!running || finishedAll) return;
    handleEvents(toggleSpecificSwitch(worldRef.current, "station"));
    renderScene();
  };

  const actionBridgeOrWhistle = () => {
    if (!running || finishedAll) return;
    const w = worldRef.current;
    handleEvents(w.spec.hasBridge ? toggleDrawbridge(w) : blowWhistle(w));
    renderScene();
  };

  useEffect(() => {
    if (!running || finishedAll) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Digit1" || e.code === "KeyA" || e.code === "ArrowUp") {
        e.preventDefault();
        flipSiding();
      } else if (e.code === "Digit2" || e.code === "KeyD" || e.code === "ArrowDown") {
        e.preventDefault();
        flipStation();
      } else if (
        (e.code === "Space" || e.code === "KeyE") &&
        !(e.target as HTMLElement)?.closest("button")
      ) {
        e.preventDefault();
        actionBridgeOrWhistle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useGameLoop(running && !finishedAll, (frames) => {
    const events = stepRailway(worldRef.current, frames / 60);
    handleEvents(events);
    renderScene();
  });

  const advanceValley = () => {
    const w = worldRef.current;
    if (finishedAll) {
      resetAll();
      return;
    }
    worldRef.current = createRailway(w.valleyIndex + 1, w.score);
    setHud(readHud(worldRef.current));
    renderScene();
  };

  const onCanvasDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!running || finishedAll || hud.won || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { id: e.pointerId, x: e.clientX, moved: 0 };
  };

  const onCanvasMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    d.moved += Math.abs(dx);
    yawRef.current += dx * 0.008;
    d.x = e.clientX;
    renderScene();
  };

  const onCanvasUp = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    if (d.moved < 8) {
      const rect = e.currentTarget.getBoundingClientRect();
      if (e.clientY - rect.top < rect.height * 0.5) flipSiding();
      else flipStation();
    }
  };

  return (
    <section className="gf-express" aria-label="Buharlı Ekspres">
      <header className="gf-express-bar">
        <strong>
          {hud.valley}/{VALLEYS.length} · {hud.name}
        </strong>
        <span>
          🚂 {hud.delivered}/{hud.quota}
        </span>
        <span>★ {hud.score}</span>
      </header>
      <div className="gf-express-view">
        <canvas
          ref={canvasRef}
          aria-label="Buharlı Ekspres 3B tren vadisi. Döndürmek için sürükle."
          onPointerDown={onCanvasDown}
          onPointerMove={onCanvasMove}
          onPointerUp={onCanvasUp}
          onPointerCancel={() => {
            dragRef.current = null;
          }}
        />
        <span className="gf-express-banner">{hud.hint}</span>
        {(hud.won || finishedAll) && (
          <div className="gf-express-clear" role="dialog" aria-label="Hat tamamlandı">
            <strong>
              {finishedAll ? "Dört vadinin trenleri de ulaştı!" : `${hud.name} tamamlandı!`}
            </strong>
            <span>{hud.score} puan</span>
            <button type="button" className="gf-express-steam" onClick={advanceValley}>
              {finishedAll ? "Yeniden sür" : "Sıradaki vadi ▶"}
            </button>
          </div>
        )}
      </div>
      <div className="gf-express-controls" role="group" aria-label="Tren makas kontrolleri">
        <button
          type="button"
          data-active={hud.sidingOn}
          aria-label="Yük makası"
          onClick={flipSiding}
        >
          <i aria-hidden>📦</i>Yük makası
        </button>
        <button
          type="button"
          data-active={hud.stationOn}
          aria-label="Gar makası"
          onClick={flipStation}
        >
          <i aria-hidden>🚉</i>Gar makası
        </button>
        <button
          type="button"
          className="gf-express-steam"
          data-active={hud.hasBridge ? hud.bridgeDown : undefined}
          aria-label={hud.hasBridge ? "Köprü" : "Düdük"}
          onClick={actionBridgeOrWhistle}
        >
          <i aria-hidden>{hud.hasBridge ? "🌉" : "🚂"}</i>
          {hud.hasBridge ? (hud.bridgeDown ? "Köprü açık" : "Köprü indir") : "Buhar"}
        </button>
      </div>
    </section>
  );
}
