"use client";

import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { useGameLoop, FRAME_MS } from "@/hooks/useGameLoop";
import { advanceMotion, createMotion, queueMotion } from "./voxel/motion";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { getPlayerId } from "@/lib/auth";
import { useGameBoot } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { expeditionEffect } from "./frontiers/expeditionAudio";
import { readJSON, valleyKey, writeJSON } from "@/lib/storage";
import {
  act,
  sail,
  shoreName,
  buildSites,
  plans,
  type Blueprint,
  SIZE,
  validSave,
  valley,
  type Tool,
  type Valley,
} from "./voxel/valley";
import { drawLens, paint, pickCell } from "./voxel/render";
import { ValleyTrail } from "./voxel/ValleyTrail";
import { BlueprintShelf } from "./voxel/BlueprintShelf";
import { playBuildSound } from "./voxel/buildAudio";
import "./voxel/valley.css";

const HELP = "Çubukla yürü. Etrafına bakmak için ekranı sürükle.";
type Aim = {
  pointer: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  visible: boolean;
};
const tools = [
  ["walk", "➜", "Yürü"],
  ["dig", "⛏", "Kaz"],
  ["build", "▰", "Kur"],
] as const;
const hints = {
  walk: "Gitmek istediğin kareye dokun.",
  dig: "Ağaç iki blok verir. Kristali çıkarmak için kaz.",
  build: "İşaretli kareye dokun. Basılı tutup planını gör.",
};
export default function ValleyCoast({ onForest }: { onForest: () => void }) {
  const running = useGameRunning(),
    { resetMilestones, submitFinal } = useGameScore("kup-vadisi");
  const [world, setWorld] = useState<Valley>(() => valley(1));
  const [map, setMap] = useState(false),
    [ready, setReady] = useState(false);
  const [tool, setTool] = useState<Tool>("walk"),
    [plan, setPlan] = useState<Blueprint>("block"),
    [shelf, setShelf] = useState(false),
    [turn, setTurn] = useState(0),
    [selected, select] = useState(29);
  const [voyage, setVoyage] = useState(false);
  const [hint, setHint] = useState(HELP),
    [reset, setReset] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null),
    hits = useRef<ReturnType<typeof paint>>([]);
  const aim = useRef<Aim | null>(null);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentWorld = useRef(world);
  const sites = useMemo(
    () => (tool === "build" ? buildSites(world, plan) : undefined),
    [world, tool, plan],
  );
  const motion = useRef(createMotion());
  const reduced = useRef(false);
  const [animating, setAnimating] = useState(false);
  const memory = useRef<string | null>(null);
  useGameBoot(() => {
    const id = getPlayerId();
    memory.current = id ? valleyKey(id) : null;
    const saved = memory.current
      ? readJSON<unknown>(memory.current, null)
      : null;
    if (validSave(saved)) {
      currentWorld.current = saved;
      setWorld(saved);
      select(saved.pilot);
    }
    setReady(true);
    resetMilestones();
  });
  function keep(next: Valley) {
    currentWorld.current = next;
    setWorld(next);
    if (memory.current) writeJSON(memory.current, next);
  }
  function draw() {
    const el = canvas.current;
    if (!el) return;
    const d = Math.min(window.devicePixelRatio || 1, 2),
      w = Math.round(el.clientWidth * d),
      h = Math.round(el.clientHeight * d);
    if (w <= 0 || h <= 0) return;
    if (el.width !== w || el.height !== h) {
      el.width = w;
      el.height = h;
    }
    const c = el.getContext("2d");
    if (c) {
      const active = aim.current;
      const cell = active?.visible
        ? pickCell(hits.current, active.x * w, active.y * h)
        : selected;
      hits.current = paint(
        c,
        currentWorld.current,
        turn,
        selected,
        0,
        motion.current,
        sites ? { sites, cell, plan } : undefined,
      );
      if (active?.visible)
        drawLens(c, hits.current, active.x * w, active.y * h, d);
    }
  }
  function clearAim() {
    if (hold.current !== null) clearTimeout(hold.current);
    hold.current = null;
    aim.current = null;
  }
  function point(e: PointerEvent<HTMLCanvasElement>) {
    const bounds = e.currentTarget.getBoundingClientRect();
    return {
      x: (e.clientX - bounds.left) / bounds.width,
      y: (e.clientY - bounds.top) / bounds.height,
    };
  }
  function beginAim(e: PointerEvent<HTMLCanvasElement>) {
    if (
      !running ||
      reset ||
      shelf ||
      (currentWorld.current.won && !currentWorld.current.freeBuild) ||
      aim.current ||
      e.button !== 0
    )
      return;
    const { x, y } = point(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    const active = {
      pointer: e.pointerId,
      startX: x,
      startY: y,
      x,
      y,
      visible: false,
    };
    aim.current = active;
    hold.current = setTimeout(() => {
      if (aim.current !== active) return;
      active.visible = true;
      draw();
    }, 180);
  }
  function moveAim(e: PointerEvent<HTMLCanvasElement>) {
    const active = aim.current;
    if (active?.pointer !== e.pointerId) return;
    const { x, y } = point(e),
      bounds = e.currentTarget.getBoundingClientRect();
    const dx = x - active.startX,
      dy = y - active.startY;
    if (
      !active.visible &&
      Math.hypot(dx * bounds.width, dy * bounds.height) < 4
    )
      return;
    active.visible = true;
    active.x = Math.max(0, Math.min(1, active.startX + dx * 0.55));
    active.y = Math.max(0, Math.min(1, active.startY + dy * 0.55));
    draw();
  }
  function finishAim(e: PointerEvent<HTMLCanvasElement>) {
    const active = aim.current;
    if (active?.pointer !== e.pointerId) return;
    const el = e.currentTarget,
      release = point(e);
    moveAim(e);
    const target = active.visible ? active : release;
    const id = pickCell(
      hits.current,
      target.x * el.width,
      target.y * el.height,
    );
    clearAim();
    draw();
    if (release.x >= 0 && release.x <= 1 && release.y >= 0 && release.y <= 1)
      perform(id);
  }
  function cancelAim(e: PointerEvent<HTMLCanvasElement>) {
    if (aim.current?.pointer !== e.pointerId) return;
    clearAim();
    draw();
  }
  const onPaint = useEffectEvent(draw);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const pref = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      reduced.current = pref.matches;
      if (pref.matches) {
        motion.current = createMotion();
        setAnimating(false);
      }
      onPaint();
    };
    update();
    const observer = new ResizeObserver(() => onPaint());
    observer.observe(el);
    pref.addEventListener("change", update);
    return () => {
      clearAim();
      observer.disconnect();
      pref.removeEventListener("change", update);
    };
  }, [map]);
  useEffect(() => {
    onPaint();
  }, [world, turn, selected, tool, plan]);
  useEffect(() => {
    if (!running || reset || shelf) {
      clearAim();
      onPaint();
    }
  }, [running, reset, shelf]);
  useGameLoop(running && animating && !reset && !shelf, (dt) => {
    const active = advanceMotion(motion.current, (dt * FRAME_MS) / 1000);
    draw();
    if (!active) setAnimating(false);
  });
  function perform(id: number) {
    const previous = currentWorld.current;
    if (
      !running ||
      (previous.won && !previous.freeBuild) ||
      reset ||
      shelf ||
      id < 0
    )
      return;
    select(id);
    const result = act(previous, tool, id, plan);
    if (result.world !== previous) delete result.world.explorer;
    applyResult(result.world, result.say, tool, id);
  }
  function applyResult(next: Valley, say: string, tool: Tool, id: number) {
    const previous = currentWorld.current;
    const result = { world: next, say };
    if (result.say) {
      setHint(
        !map && next.crystals === 2 && next.crystals > previous.crystals
          ? "İki kristal hazır. Fenerin yanına yürü."
          : result.say,
      );
    } else setHint(hints[tool]);
    if (result.world === previous) {
      if (tool !== "walk") sounds.softWrong();
      return;
    }
    if (map && !reduced.current) {
      queueMotion(motion.current, previous, result.world, tool, id);
      setAnimating(true);
    }
    keep(result.world);
    if (result.world.won && !previous.won) {
      sounds.win();
      haptic("win");
      void submitFinal(100 + previous.level * 50, { level: previous.level });
    } else if (result.world.crystals > previous.crystals) {
      expeditionEffect("crystal", 1 + previous.crystals * 0.18);
      haptic("hit");
    } else if (tool === "dig") {
      expeditionEffect(previous.cells[id].cap === "tree" ? "timber" : "soil");
      haptic("tick");
    } else if (tool === "build") {
      playBuildSound(plan);
      haptic("tick");
    } else sounds.tap();
  }
  function newIsland(level: number) {
    motion.current = createMotion();
    setAnimating(false);
    const fresh =
      level === world.level
        ? { ...valley(level), islands: world.islands }
        : sail(world, level);
    if (fresh === world) return;
    keep(fresh);
    select(fresh.pilot);
    setHint(HELP);
    setReset(false);
    setVoyage(false);
    setShelf(false);
    setMap(false);
    setTool("walk");
    setPlan("block");
    resetMilestones();
  }
  const score = `Vadi ${world.level}. ${world.pack} blok. İki kristalden ${world.crystals} tanesini aldın.`;
  return (
    <section className={map ? "gf-valley" : "gf-valley gf-valley-trail-mode"}>
      <header aria-label={score}>
        <strong>{map ? "Vadi " + world.level : shoreName(world.level)}</strong>
        <span
          aria-label={world.freeBuild ? "Sınırsız blok" : `${world.pack} blok`}
        >
          ▰ {world.freeBuild ? "∞" : world.pack}
        </span>
        <span>◈ {world.crystals}/2</span>
      </header>
      <div className="gf-valley-land">
        {!map && ready && (
          <ValleyTrail
            key={world.level}
            world={world}
            plan={plan}
            running={
              running &&
              !shelf &&
              !reset &&
              !voyage &&
              (!world.won || !!world.freeBuild)
            }
            onVoyage={() => setVoyage(true)}
            onForest={onForest}
            onPose={keep}
            onAction={applyResult}
            onMap={() => {
              setMap(true);
              setHint(hints[tool]);
            }}
            onPlans={() => setShelf(true)}
          />
        )}
        {map && (
          <>
            <canvas
              ref={canvas}
              tabIndex={0}
              aria-label="Küp Vadisi. Basılı tutup büyüteçle sürükle. Klavyede oklarla kare seç, Enter ile uygula."
              onPointerDown={beginAim}
              onPointerMove={moveAim}
              onPointerUp={finishAim}
              onPointerCancel={cancelAim}
              onLostPointerCapture={cancelAim}
              onContextMenu={(e) => e.preventDefault()}
              onKeyDown={(e) => {
                if (!running) return;
                const d: Record<string, number> = {
                  ArrowUp: -SIZE,
                  ArrowDown: SIZE,
                  ArrowLeft: -1,
                  ArrowRight: 1,
                };
                if (e.key in d) {
                  e.preventDefault();
                  select(
                    Math.max(0, Math.min(SIZE * SIZE - 1, selected + d[e.key])),
                  );
                }
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  perform(selected);
                }
              }}
            />
            {tool === "build" &&
              !shelf &&
              !reset &&
              (!world.won || world.freeBuild) && (
                <span
                  className="gf-valley-blueprint"
                  data-short={!world.freeBuild && world.pack < plans[plan].cost}
                >
                  {plans[plan].name} · ▰{" "}
                  {world.freeBuild ? "∞" : plans[plan].cost}
                </span>
              )}
            <button
              type="button"
              className="gf-valley-turn"
              aria-label="Adayı döndür"
              onClick={() => {
                setTurn((turn + 1) % 4);
                sounds.tap();
              }}
            >
              ⟳
            </button>
            <button
              type="button"
              className="gf-valley-back-trail"
              onClick={() => {
                setMap(false);
                setHint(HELP);
              }}
            >
              3B keşif
            </button>
          </>
        )}
        {voyage && (
          <div
            className="gf-valley-dialog gf-valley-voyage"
            role="dialog"
            aria-label="Fener İskelesi"
          >
            <strong>Fener İskelesi</strong>
            <button type="button" onClick={onForest}>Orman Vadisi’ne git</button>
            {Object.keys(world.islands ?? {})
              .map(Number)
              .sort((a, b) => a - b)
              .map((level) => (
                <button
                  type="button"
                  key={level}
                  onClick={() => newIsland(level)}
                >
                  {level} · {shoreName(level)}
                </button>
              ))}
            {world.won && !world.islands?.[world.level + 1] && (
              <button type="button" onClick={() => newIsland(world.level + 1)}>
                {world.level + 1} · {shoreName(world.level + 1)} ▶
              </button>
            )}
            <button type="button" onClick={() => setVoyage(false)}>
              Vadiye dön
            </button>
          </div>
        )}
        {!voyage && ((world.won && !world.freeBuild) || reset) && (
          <div
            className="gf-valley-dialog"
            role="dialog"
            aria-label={reset ? "Vadiyi baştan kur" : "Fener yandı"}
          >
            <strong>{reset ? "Vadi seçenekleri" : "Fener yandı!"}</strong>
            <button type="button" onClick={onForest}>Orman Vadisi’ne git</button>
            {world.won && (
              <button onClick={() => newIsland(world.level + 1)}>
                Yeni vadi ▶
              </button>
            )}
            {!reset && world.won && (
              <button
                onClick={() => {
                  keep({ ...world, freeBuild: true });
                  setShelf(true);
                  setHint("Sınırsız blokla istediğini inşa et.");
                }}
              >
                Serbest inşa
              </button>
            )}
            {reset && (
              <>
                <button onClick={() => newIsland(world.level)}>
                  Baştan kur
                </button>
                {(world.won || Object.keys(world.islands ?? {}).length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setReset(false);
                      setVoyage(true);
                    }}
                  >
                    Fener İskelesi
                  </button>
                )}
                <button onClick={() => setReset(false)}>Vadiye dön</button>
              </>
            )}
          </div>
        )}
      </div>
      {shelf && running && (
        <BlueprintShelf
          selected={plan}
          pack={world.pack}
          free={!!world.freeBuild}
          close={() => setShelf(false)}
          pick={(choice) => {
            setPlan(choice);
            setTool("build");
            setShelf(false);
            setHint(
              `${plans[choice].name} · ${world.freeBuild ? "∞" : plans[choice].cost} ▰. ${plans[choice].hint}`,
            );
            sounds.tap();
          }}
        />
      )}
      {map && (
        <div className="gf-valley-tools">
          {tools.map(([value, icon, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={tool === value}
              onClick={() => {
                if (!running || reset || (world.won && !world.freeBuild))
                  return;
                if (value === "build") {
                  setShelf(true);
                  sounds.tap();
                  return;
                }
                setTool(value);
                setHint(hints[value]);
                sounds.tap();
              }}
            >
              <span aria-hidden>{icon}</span> {label}
            </button>
          ))}
          <button
            type="button"
            aria-label="Vadiyi baştan kur"
            onClick={() => setReset(true)}
          >
            ↺
          </button>
        </div>
      )}
      <p>{hint}</p>
    </section>
  );
}
