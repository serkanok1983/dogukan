"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { useGameBoot, useRegisterRestart } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { expeditionEffect } from "./frontiers/expeditionAudio";
import {
  DOCK,
  MISSIONS,
  issueOrder,
  makeCommand,
  stepCommand,
  type CommandWorld,
  type Order,
} from "./frontiers/command";
import { commandChart, drawCommand, type CommandChart } from "./frontiers/commandView";
import { FrontierPanel, useMotionPreference } from "./frontiers/FrontierPanel";

const HELP =
  "Topla ile maden taşı. Üç madenle Üret düğmesinden bir gemi çıkar. İlerle ile kuleleri sırayla yak. Kuleye dokunarak da hedef seçebilirsin. Koru filoyu limana çağırır. Klavyede birden dörde kadar sayı tuşlarını kullan.";
const INITIAL = "Madeni işlet, filoyu kuleye gönder.";
const CONTROLS = [
  { order: "gather", label: "Topla", icon: "◇" },
  { order: "recruit", label: "Üret", icon: "✦" },
  { order: "advance", label: "İlerle", icon: "⚑" },
  { order: "defend", label: "Koru", icon: "⌂" },
] as const;
function view(w: CommandWorld) {
  const lit = w.relays.filter((r) => r.charge >= 1).length;
  return {
    name: w.mission.name,
    status: `Maden ${w.energy} · Gemi ${w.squad.length} · Kule ${lit}/${w.relays.length} · Liman ${w.hull}`,
  };
}
export default function IslandCommand() {
  const running = useGameRunning(),
    reduced = useMotionPreference();
  const canvas = useRef<HTMLCanvasElement>(null),
    world = useRef<CommandWorld | null>(null);
  const mapArea = useRef<HTMLDivElement>(null);
  const viewport = useRef<{ width: number; height: number; chart: CommandChart } | null>(null);
  const [hud, setHud] = useState(() => view(makeCommand())),
    [hint, setHint] = useState(INITIAL),
    [end, setEnd] = useState("");
  const { resetMilestones, reportLevel, submitFinal } =
    useGameScore("ada-komutani");
  function reset() {
    world.current = makeCommand();
    setHud(view(world.current));
    setHint(INITIAL);
    setEnd("");
    resetMilestones();
  }
  useGameBoot(reset);
  useRegisterRestart(reset);
  useEffect(() => {
    const screen = canvas.current, area = mapArea.current;
    if (!screen || !area) return;
    function resize() {
      if (!screen || !area) return;
      const rect = screen.getBoundingClientRect(), map = area.getBoundingClientRect();
      if (!rect.width || !rect.height || !map.width || !map.height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2, 1800 / Math.max(rect.width, rect.height));
      screen.width = Math.round(rect.width * ratio);
      screen.height = Math.round(rect.height * ratio);
      const chart = commandChart({ x: map.x - rect.x, y: map.y - rect.y, width: map.width, height: map.height });
      viewport.current = { width: rect.width, height: rect.height, chart };
      const ctx = screen.getContext("2d");
      if (ctx) {
        ctx.setTransform(screen.width / rect.width, 0, 0, screen.height / rect.height, 0, 0);
        if (world.current) drawCommand(ctx, world.current, reduced.current, chart, rect.width, rect.height);
      }
    }
    const observer = new ResizeObserver(resize);
    observer.observe(screen);
    observer.observe(area);
    resize();
    return () => observer.disconnect();
  }, [reduced]);
  function order(command: Order, relay?: number) {
    const s = world.current;
    if (!s || s.done || !running) return;
    const event = issueOrder(s, command, relay);
    const line = (
      {
        work: "Yük gemisi madene gidiyor.",
        build: "Yeni gemi filoya katıldı.",
        move:
          command === "defend"
            ? "Filo limanı koruyor."
            : `Filo ${s.target + 1}. kuleye gidiyor.`,
        funds: "Bir gemi için üç maden gerekir.",
        capacity: "Filo dolu. Altı gemi hazır.",
        already:
          command === "gather"
            ? "Yük gemisi madeni taşıyor."
            : "Bu görev tamamlandı.",
      } as Partial<Record<typeof event, string>>
    )[event];
    if (line) setHint(line);
    if (event === "build") {
      expeditionEffect("crane");
      haptic("tick");
    } else if (event === "funds" || event === "capacity") sounds.softWrong();
    else if (event === "move" || event === "work")
      expeditionEffect("orders", command === "defend" ? 0.78 : 1);
    setHud(view(s));
  }
  const keyboardOrder = useEffectEvent((n: number) => order(CONTROLS[n].order));
  useEffect(() => {
    if (!running || end) return;
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key) - 1;
      if (!Number.isInteger(n) || n < 0 || n >= CONTROLS.length || e.repeat)
        return;
      e.preventDefault();
      keyboardOrder(n);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [running, end]);
  useGameLoop(running && !end, (frames) => {
    const s = world.current,
      c = canvas.current?.getContext("2d");
    if (!s || !c) return;
    const crew = s.squad.length,
      wave = s.lastWave;
    const events = stepCommand(s, frames / 60);
    if (wave !== s.lastWave) {
      const line = "Ufukta bir akıncı var.";
      setHint(line);
      sounds.bell(2);
    }
    if (events.includes("stock")) expeditionEffect("crystal", 0.7);
    if (events.includes("tower")) expeditionEffect("tower");
    if (events.includes("sink")) {
      expeditionEffect("hull");
      haptic("tick");
    }
    if (events.includes("hit")) {
      sounds.softWrong();
      haptic("hit");
    }
    if (events.includes("link")) {
      sounds.success();
      haptic("win");
      if (!s.done) {
        const line = "Kule kıyıyı koruyor. Sıradaki kuleye ilerle.";
        setHint(line);
      }
    }
    if (events.includes("win")) {
      reportLevel(s.level + 1);
      sounds.levelUp();
      if (s.level + 1 < MISSIONS.length) {
        world.current = makeCommand(s.level + 1, s.score);
        const line = world.current.relays.some((r) => r.shipyard)
          ? "Anahtar işaretli tersaneyi yak. Limanın ve gemilerin onarılır."
          : "Yeni kıyıda madeni işlet ve kuleleri yak.";
        setHint(line);
      } else {
        const line = "Bütün kıyıların deniz yolu açıldı!";
        setEnd(line);
        void submitFinal(s.score, { level: s.level + 1 });
      }
    }
    if (events.includes("repair") && !s.done) {
      setHint("Tersane filonu ve limanını onardı.");
      expeditionEffect("crane");
    }
    if (events.includes("loss")) {
      const line = "Limanın kalkanı tükendi.";
      setEnd(line);
      sounds.gameOver();
      void submitFinal(s.score, { level: s.level + 1 });
    }
    if (events.length || crew !== s.squad.length)
      setHud(view(world.current ?? s));
    const v = viewport.current;
    if (v) drawCommand(c, world.current ?? s, reduced.current, v.chart, v.width, v.height);
  });
  return (
    <FrontierPanel
      theme="command"
      {...hud}
      help={HELP}
      hint={hint}
      end={end}
      restart={reset}
      canvas={canvas}
      mapArea={mapArea}
      onDown={(e) => {
        const s = world.current;
        const chart = viewport.current?.chart;
        if (!s || !chart || !running || s.done || e.button !== 0) return;
        const r = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        const choices = [
          {
            point: DOCK,
            order: "defend" as Order,
            offset: 12,
            relay: undefined,
          },
          {
            point: s.ore,
            order: "gather" as Order,
            offset: 6,
            relay: undefined,
          },
          ...s.relays.map((p, i) => ({
            point: p,
            order: "advance" as Order,
            offset: 13,
            relay: i,
          })),
        ];
        const selected = choices
          .map((p) => {
            const pos = chart.project(p.point);
            return { ...p, d: Math.hypot(pos.x - x, pos.y - p.offset * chart.scale - y) };
          })
          .sort((a, b) => a.d - b.d)[0];
        if (selected && selected.d < Math.max(28, 32 * chart.scale)) order(selected.order, selected.relay);
      }}
      controls={CONTROLS.map((a) => (
        <button
          key={a.order}
          type="button"
          aria-label={a.label}
          onPointerDown={(event) => {
            if (event.button === 0) order(a.order);
          }}
          onClick={(event) => {
            if (event.detail === 0) order(a.order);
          }}
        >
          <span aria-hidden>{a.icon}</span>
          {a.label}
        </button>
      ))}
    />
  );
}
