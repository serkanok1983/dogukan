"use client";

import { useEffect, useRef, useState } from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { useGameBoot, useRegisterRestart } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { expeditionEffect } from "./frontiers/expeditionAudio";
import {
  makeCitadel,
  REALMS,
  stepCitadel,
  type Citadel,
} from "./frontiers/citadel";
import { FrontierPanel, useMotionPreference } from "./frontiers/FrontierPanel";
import { PrismControls, type PrismAction as Action } from "./frontiers/PrismControls";
import { drawCitadel } from "./frontiers/prismView";

const HELP =
  "İleri ve Geri ile yürü. Sol ve Sağ ile dön. Parmağını yönler arasında kaydırarak yürürken dön. Öbür elinle Atış düğmesini tut, yana sürükleyerek nişan al. Klavyede okları ve boşluğu kullan.";
const KEYS: Record<string, Action> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowUp: "forward",
  KeyW: "forward",
  ArrowRight: "right",
  KeyD: "right",
  ArrowDown: "back",
  KeyS: "back",
  Space: "fire",
};
function view(w: Citadel) {
  const collected = 3 - w.crystals.length;
  return {
    name: w.realm.name,
    status: `Kristal ${collected}/3 · Can ${w.health}${w.ward ? " · ⬡ Kalkan" : ""} · Puan ${w.score}`,
    hint: w.crystals.length
      ? w.ward
        ? "⬡ Kristal kalkanın bir darbeyi karşılar."
        : "Üç kristali topla. Haritadaki ışıkları izle."
      : "Geçit açıldı. Haritadaki kareye ulaş.",
  };
}
export default function PrismCitadel() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<Citadel | null>(null);
  const input = useRef(new Map<string, Action>()),
    taps = useRef(new Map<Action, number>());
  const swipe = useRef<{
    id: number;
    x: number;
    startX: number;
    startY: number;
    startedAt: number;
    travel: number;
    dragged: number;
  } | null>(null);
  const [hud, setHud] = useState(() => view(makeCitadel()));
  const [end, setEnd] = useState("");
  const { resetMilestones, reportLevel, submitFinal } =
    useGameScore("prizma-kalesi");
  const running = useGameRunning(),
    reduced = useMotionPreference();
  function reset() {
    world.current = makeCitadel();
    setHud(view(world.current));
    setEnd("");
    input.current.clear();
    taps.current.clear();
    swipe.current = null;
    resetMilestones();
  }
  useGameBoot(reset);
  useRegisterRestart(reset);
  useEffect(() => {
    const screen = canvas.current;
    if (!screen) return;
    const resize = () => {
      const { width, height } = screen.getBoundingClientRect();
      if (!width || !height) return;
      const scale = Math.min(window.devicePixelRatio || 1, 820 / Math.max(width, height));
      screen.width = Math.max(2, Math.round(width * scale));
      screen.height = Math.max(2, Math.round(height * scale));
      const ctx = screen.getContext("2d");
      if (ctx && world.current) drawCitadel(ctx, world.current, reduced.current);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(screen);
    resize();
    return () => observer.disconnect();
  }, [reduced]);
  useEffect(() => {
    const held = input.current,
      queued = taps.current;
    const clear = () => {
      held.clear();
      queued.clear();
      swipe.current = null;
    };
    if (!running) {
      clear();
      return;
    }
    const down = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLButtonElement &&
        (e.code === "Space" || e.code === "Enter")
      )
        return;
      const action = KEYS[e.code];
      if (!action) return;
      e.preventDefault();
      held.set(e.code, action);
    };
    const up = (e: KeyboardEvent) => {
      held.delete(e.code);
    };
    document.addEventListener("keydown", down);
    document.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      clear();
      document.removeEventListener("keydown", down);
      document.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [running]);
  useGameLoop(running && !end, (frames) => {
    const s = world.current,
      c = canvas.current?.getContext("2d");
    if (!s || !c) return;
    const dt = frames / 60;
    const active = new Set(input.current.values());
    for (const [key, remaining] of taps.current) {
      if (remaining > 0) active.add(key);
      if (remaining <= dt) taps.current.delete(key);
      else taps.current.set(key, remaining - dt);
    }
    const events = stepCitadel(
      s,
      {
        turn: Number(active.has("right")) - Number(active.has("left")),
        forward: Math.max(
          -1,
          Math.min(
            1,
            Number(active.has("forward")) -
              Number(active.has("back")) +
              (swipe.current?.travel ?? 0),
          ),
        ),
        fire: active.has("fire"),
      },
      dt,
    );
    for (const ev of events) {
      if (ev === "pulse") expeditionEffect("prism");
      if (ev === "resonate") expeditionEffect("crystal", 1.06);
      if (ev === "ward") {
        expeditionEffect("barrier");
        haptic("hit");
      }
      if (ev === "dispel") {
        expeditionEffect("tower");
        haptic("hit");
      }
      if (ev === "gem") {
        expeditionEffect("ward", 1 + 0.09 * (2 - s.crystals.length));
        haptic("tick");
      }
      if (ev === "hurt") {
        sounds.softWrong();
        haptic("hit");
      }
      if (ev === "gate") {
        reportLevel(s.level + 1);
        sounds.levelUp();
        haptic("win");
        if (s.level + 1 < REALMS.length) {
          world.current = makeCitadel(
            s.level + 1,
            s.score,
            Math.min(4, s.health + 1),
          );
          input.current.clear();
          taps.current.clear();
          swipe.current = null;
        } else {
          const message = "Kaledeki bütün geçitler açıldı!";
          setEnd(message);
          void submitFinal(s.score, { level: s.level + 1 });
        }
      }
      if (ev === "finish") {
        const message = "Prizmanın enerjisi bitti.";
        setEnd(message);
        sounds.gameOver();
        void submitFinal(s.score, { level: s.level + 1 });
      }
    }
    if (events.some((e) => e !== "pulse" && e !== "resonate")) setHud(view(world.current ?? s));
    drawCitadel(c, world.current ?? s, reduced.current);
  });
  return (
    <FrontierPanel
      theme="prism"
      {...hud}
      help={HELP}
      canvas={canvas}
      end={end}
      restart={reset}
      onDown={(e) => {
        if (!running || end || swipe.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        swipe.current = {
          id: e.pointerId,
          x: e.clientX,
          startX: e.clientX,
          startY: e.clientY,
          startedAt: performance.now(),
          travel: 0,
          dragged: 0,
        };
      }}
      onMove={(e) => {
        const g = swipe.current,
          s = world.current;
        if (!g || g.id !== e.pointerId || !s || !running) return;
        g.dragged += Math.abs(e.clientX - g.x);
        s.player.angle +=
          ((e.clientX - g.x) * 3) /
          e.currentTarget.getBoundingClientRect().width;
        g.x = e.clientX;
        const dy = g.startY - e.clientY;
        g.travel =
          Math.sign(dy) * Math.min(1, Math.max(0, Math.abs(dy) - 10) / 45);
      }}
      onUp={(e) => {
        const g = swipe.current;
        if (g?.id === e.pointerId) {
          if (
            running &&
            !end &&
            g.dragged < 8 &&
            Math.abs(e.clientY - g.startY) < 10 &&
            performance.now() - g.startedAt < 220
          ) {
            taps.current.set("fire", 0.11);
          }
          swipe.current = null;
        }
      }}
      controls={<PrismControls active={running && !end}
        hold={(id, actions) => {
          input.current.delete(`pad:${id}:0`);
          input.current.delete(`pad:${id}:1`);
          actions.forEach((action, axis) => input.current.set(`pad:${id}:${axis}`, action));
        }}
        tap={action => taps.current.set(action, 0.11)}
        aim={dx => {
          if (world.current && canvas.current)
            world.current.player.angle += dx * 3 / canvas.current.clientWidth;
        }}
      />}
    />
  );
}
