"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { SayButton } from "@/components/SayButton";
import { useGameLoop, FRAME_MS } from "@/hooks/useGameLoop";
import { advanceMotion, createMotion, queueMotion } from "./voxel/motion";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { getPlayerId } from "@/lib/auth";
import { useGameBoot } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { speak } from "@/lib/speech";
import { readJSON, valleyKey, writeJSON } from "@/lib/storage";
import {
  act,
  SIZE,
  validSave,
  valley,
  type Tool,
  type Valley,
} from "./voxel/valley";
import { drawLens, paint, pickCell } from "./voxel/render";
import "./voxel/valley.css";

const HELP =
  "Kaz ile iki mavi kristali çıkar. Kur ile suya blok koy. Yürü ile altın fenere git.";
const AIM = "Küçük kare için basılı tut. Büyüteçte sürükleyip bırak.";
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
  dig: "Kazmak istediğin bloğa dokun.",
  build: "Çantandaki bloğu koyacağın kareye dokun.",
};
export default function CubeValley() {
  const running = useGameRunning(),
    { resetMilestones, submitFinal } = useGameScore("kup-vadisi");
  const [world, setWorld] = useState<Valley>(() => valley(1));
  const [tool, setTool] = useState<Tool>("walk"),
    [turn, setTurn] = useState(0),
    [selected, select] = useState(29);
  const [hint, setHint] = useState(HELP),
    [reset, setReset] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null),
    hits = useRef<ReturnType<typeof paint>>([]);
  const aim = useRef<Aim | null>(null);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentWorld = useRef(world);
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
    resetMilestones();
    speak(HELP + " " + AIM);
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
      hits.current = paint(
        c,
        currentWorld.current,
        turn,
        selected,
        0,
        motion.current,
      );
      const active = aim.current;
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
      currentWorld.current.won ||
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
  }, []);
  useEffect(() => {
    onPaint();
  }, [world, turn, selected]);
  useEffect(() => {
    if (!running || reset) {
      clearAim();
      onPaint();
    }
  }, [running, reset]);
  useGameLoop(running && animating && !reset, (dt) => {
    const active = advanceMotion(motion.current, (dt * FRAME_MS) / 1000);
    draw();
    if (!active) setAnimating(false);
  });
  function perform(id: number) {
    const previous = currentWorld.current;
    if (!running || previous.won || reset || id < 0) return;
    select(id);
    const result = act(previous, tool, id);
    if (result.say) {
      setHint(result.say);
      speak(result.say);
    } else setHint(hints[tool]);
    if (result.world === previous) {
      sounds.softWrong();
      return;
    }
    if (!reduced.current) {
      queueMotion(motion.current, previous, result.world, tool, id);
      setAnimating(true);
    }
    keep(result.world);
    if (result.world.won) {
      sounds.win();
      haptic("win");
      void submitFinal(100 + previous.level * 50, { level: previous.level });
    } else if (result.world.crystals > previous.crystals) {
      sounds.coin();
      haptic("hit");
    } else if (tool === "dig") {
      sounds.pop();
      haptic("tick");
    } else if (tool === "build") {
      sounds.drum(2);
      haptic("tick");
    } else sounds.tap();
  }
  function newIsland(level: number) {
    motion.current = createMotion();
    setAnimating(false);
    const fresh = valley(level);
    keep(fresh);
    select(fresh.pilot);
    setHint(HELP);
    setReset(false);
    setTool("walk");
    resetMilestones();
    speak(HELP + " " + AIM);
  }
  const score = `Vadi ${world.level}. ${world.pack} blok. İki kristalden ${world.crystals} tanesini aldın.`;
  return (
    <section className="gf-valley">
      <header>
        <strong>Vadi {world.level}</strong>
        <span>▰ {world.pack}</span>
        <span>◈ {world.crystals}/2</span>
        <SayButton
          label="Vadiyi dinle"
          text={`${score} ${hint} ${HELP} ${AIM}`}
        />
      </header>
      <div className="gf-valley-land">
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
        <button
          type="button"
          className="gf-valley-turn"
          aria-label="Adayı döndür"
          onClick={() => {
            setTurn((turn + 1) % 4);
            sounds.tap();
            speak("Ada döndü.");
          }}
        >
          ⟳
        </button>
        {(world.won || reset) && (
          <div
            className="gf-valley-dialog"
            role="dialog"
            aria-label={world.won ? "Fener yandı" : "Vadiyi baştan kur"}
          >
            <strong>
              {world.won ? "Fener yandı!" : "Bu vadiyi baştan kur?"}
            </strong>
            {world.won ? (
              <button onClick={() => newIsland(world.level + 1)}>
                Yeni vadi ▶
              </button>
            ) : (
              <>
                <button onClick={() => newIsland(world.level)}>
                  Baştan kur
                </button>
                <button
                  onClick={() => {
                    setReset(false);
                    speak("Vadiye dön.");
                  }}
                >
                  Vadiye dön
                </button>
              </>
            )}
          </div>
        )}
      </div>
      <div className="gf-valley-tools">
        {tools.map(([value, icon, label]) => (
          <button
            type="button"
            key={value}
            aria-pressed={tool === value}
            onClick={() => {
              setTool(value);
              setHint(hints[value]);
              speak(label + ". " + hints[value]);
              sounds.tap();
            }}
          >
            <span aria-hidden>{icon}</span> {label}
          </button>
        ))}
        <button
          type="button"
          aria-label="Vadiyi baştan kur"
          onClick={() => {
            setReset(true);
            speak("Bu vadiyi baştan kur?");
          }}
        >
          ↺
        </button>
      </div>
      <p>{hint}</p>
    </section>
  );
}
