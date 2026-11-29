"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { useGameScore } from "@/hooks/useGameScore";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameBoot } from "@/lib/gameSession";
import { getPlayerId } from "@/lib/auth";
import { gardenKey, readJSON, writeJSON } from "@/lib/storage";
import { flushProgress } from "@/lib/progress/store";
import { haptic } from "@/lib/haptics";
import { playActionCue } from "../actionAudio";
import {
  LANTERN,
  MOTIFS,
  gardenHint,
  gardenPlan,
  neighbours,
  newGarden,
  nextGarden,
  playGarden,
  restoreGarden,
  SIDE,
  type Garden,
} from "./garden";
import {
  BOARD_SIZE,
  boardBed,
  center,
  drawPiece,
  gleam,
  icePane,
  INKS,
  paintGarden,
  paintMoonCourt,
} from "./art";
import "./garden.css";

type Frame = {
  board: number[];
  moss: number[];
  ice: number[];
  time: number;
  kind: "swap" | "spark" | "fall";
  pair?: [number, number];
  cleared?: number[];
  blasted?: number[];
  fall?: number[];
  combo?: number;
  lit?: number[];
  melted?: number[];
};
type Animation = { frames: Frame[]; elapsed: number; cue: number };
const ICONS = ["🌷", "🍃", "☀️", "💧", "🍇"];
const CELL = BOARD_SIZE / SIDE;
const ICE_TIP = "Buzlu taşı aynı renkle eşleştir.";
const LANTERN_TIP = "Fenerin yanında taş eşleştir.";

function drawFrame(
  c: CanvasRenderingContext2D,
  world: Garden,
  frame: Frame | undefined,
  t: number,
  selected: number | null,
  hint: number[],
  night: boolean,
) {
  const board = frame?.board ?? world.board;
  const ice = frame?.ice ?? world.ice;
  boardBed(
    c,
    board,
    frame?.moss ?? world.moss,
    selected,
    hint,
    night,
    frame?.lit ?? [],
    t,
  );
  const eased = t * t * (3 - 2 * t);
  for (let i = 0; i < board.length; i++) {
    if (board[i] < 0) continue;
    let [x, y] = center(i),
      scale = 1;
    if (frame?.kind === "swap" && frame.pair?.includes(i)) {
      const other = frame.pair[0] === i ? frame.pair[1] : frame.pair[0],
        [ox, oy] = center(other);
      x += (ox - x) * eased;
      y += (oy - y) * eased;
    }
    if (frame?.kind === "spark" && frame.cleared?.includes(i))
      scale = Math.max(0, 1 + 0.22 * Math.sin(t * Math.PI) - t);
    if (frame?.kind === "fall" && frame.fall?.[i]) {
      y -= frame.fall[i] * CELL * (1 - t * t);
      c.save();
      const col = i % SIDE;
      let upper = i;
      while (
        upper >= SIDE &&
        board[upper - SIDE] >= 0 &&
        !ice.includes(upper - SIDE)
      )
        upper -= SIDE;
      c.beginPath();
      c.rect(
        col * CELL,
        Math.floor(upper / SIDE) * CELL,
        CELL,
        (SIDE - Math.floor(upper / SIDE)) * CELL,
      );
      c.clip();
      drawPiece(c, board[i], x, y, scale);
      c.restore();
    } else drawPiece(c, board[i], x, y, scale);
  }
  for (const i of ice) icePane(c, i, frame?.melted?.includes(i) ? t : 0);
  if (frame?.kind === "spark") {
    frame.cleared?.forEach((i) => gleam(c, i, t, INKS[board[i] % 5][0]));
    frame.melted?.forEach((i) => gleam(c, i, t, "#a6eaff"));
    frame.lit?.forEach((i) => gleam(c, i, t, "#ffc159"));
    for (const i of frame.blasted ?? []) {
      const kind = Math.floor(board[i] / 5),
        [x, y] = center(i);
      c.save();
      c.globalAlpha = (1 - t) * 0.82;
      c.fillStyle = "#fff3a6";
      if (kind === 1) c.fillRect(0, y - 5, BOARD_SIZE, 10);
      if (kind === 2) c.fillRect(x - 5, 0, 10, BOARD_SIZE);
      if (kind === 3) {
        c.strokeStyle = "#ffe7aa";
        c.lineWidth = 6 * (1 - t) + 2;
        c.beginPath();
        c.arc(x, y, 15 + 70 * t, 0, Math.PI * 2);
        c.stroke();
      }
      c.restore();
    }
  }
}

function Pavilion({
  plan,
  won,
}: {
  plan: ReturnType<typeof gardenPlan>;
  won: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const done = plan.stageInCourt + (won ? 1 : 0);
  const { courtNumber, night } = plan;
  useEffect(() => {
    const canvas = ref.current,
      c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    c.setTransform(2, 0, 0, 2, 0, 0);
    if (night) paintMoonCourt(c, done);
    else paintGarden(c, done, courtNumber - 1);
  }, [done, courtNumber, night]);
  return (
    <canvas
      className="gf-garden-painting"
      ref={ref}
      width={1360}
      height={364}
      role="img"
      aria-label={`${courtNumber}. avlu, dört yapıdan ${done} tanesi onarıldı`}
    />
  );
}

export default function GardenGame() {
  const running = useGameRunning();
  const { resetMilestones, reportLevel, submitFinal } =
    useGameScore("royal-match");
  const [world, setWorld] = useState(newGarden);
  const plan = gardenPlan(world.level, world.expansionStart);
  const [selected, setSelected] = useState<number | null>(null);
  const [hint, setHint] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const model = useRef(world);
  const animation = useRef<Animation | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const finger = useRef<{
    id: number;
    x: number;
    y: number;
    cell: number;
  } | null>(null);
  const readout = useRef("");
  const load = useCallback(() => {
    const id = getPlayerId();
    const saved = id
      ? restoreGarden(readJSON(gardenKey(id), null))
      : newGarden();
    model.current = saved;
    setWorld(saved);
    if (saved.status === "play") resetMilestones();
  }, [resetMilestones]);
  useGameBoot(load);
  const save = (game: Garden) => {
    model.current = game;
    setWorld(game);
    const id = getPlayerId();
    if (id) writeJSON(gardenKey(id), game);
  };

  useEffect(() => {
    const el = canvas.current,
      c = el?.getContext("2d");
    if (!el || !c) return;
    let raf = 0,
      last = 0,
      stopped = false;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const size = () => {
      const rect = el.getBoundingClientRect(),
        dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.max(1, Math.round(rect.width * dpr));
      el.height = Math.max(1, Math.round(rect.height * dpr));
      c.setTransform(el.width / BOARD_SIZE, 0, 0, el.height / BOARD_SIZE, 0, 0);
    };
    const render = (ts: number) => {
      if (stopped) return;
      const anim = animation.current;
      let frame: Frame | undefined,
        t = 0;
      if (anim) {
        if (running && last)
          anim.elapsed += Math.min(80, ts - last) * (reduced ? 4 : 1);
        frame = anim.frames[0];
        if (running && frame && anim.cue !== anim.frames.length) {
          anim.cue = anim.frames.length;
          if (frame.kind === "spark") {
            const combo = frame.combo ?? 1;
            playActionCue(
              frame.blasted?.length
                ? "overload"
                : frame.lit?.length
                  ? "checkpoint"
                  : frame.melted?.length
                    ? "prism"
                    : "glassBrick",
              Math.min(1.5, 0.94 + combo * 0.09),
            );
            haptic(
              frame.blasted?.length || frame.lit?.length || frame.melted?.length
                ? "hit"
                : "tick",
            );
            if (combo > 1) setMessage(`${combo} zincir!`);
          }
        }
        if (frame && anim.elapsed >= frame.time) {
          anim.elapsed -= frame.time;
          anim.frames.shift();
          frame = anim.frames[0];
          if (!frame) {
            animation.current = null;
            setBusy(false);
            setMessage(readout.current);
            if (model.current.status === "won") {
              playActionCue("jackpot");
              haptic("win");
            }
          }
        }
        if (frame) t = Math.min(1, anim.elapsed / frame.time);
      }
      drawFrame(c, model.current, frame, t, selected, hint, plan.night);
      last = ts;
      if (animation.current && running) raf = requestAnimationFrame(render);
    };
    const resize = () => {
      size();
      drawFrame(c, model.current, undefined, 0, selected, hint, plan.night);
    };
    size();
    raf = requestAnimationFrame(render);
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [world, selected, hint, busy, running, plan.night]);

  const doMove = (a: number, b: number) => {
    if (
      !running ||
      animation.current ||
      model.current.status !== "play" ||
      !neighbours(a, b)
    )
      return;
    const current = model.current;
    if (
      [a, b].some(
        (i) => current.ice.includes(i) || current.board[i] === LANTERN,
      )
    ) {
      setMessage(
        [a, b].some((i) => current.ice.includes(i)) ? ICE_TIP : LANTERN_TIP,
      );
      setSelected(null);
      setHint([]);
      return;
    }
    if (current.board[a] < 0 || current.board[b] < 0) return;
    setHint([]);
    setSelected(null);
    setMessage("");
    const turn = playGarden(current, a, b);
    const frames: Frame[] = [
      {
        board: current.board,
        moss: current.moss,
        ice: current.ice,
        kind: "swap",
        pair: [a, b],
        time: 130,
      },
    ];
    let note = "";
    if (!turn.waves.length) {
      frames.push({
        board: turn.swapped,
        moss: current.moss,
        ice: current.ice,
        kind: "swap",
        pair: [a, b],
        time: 150,
      });
      playActionCue("paddle", 0.8);
      note = "Üç aynı taşı yan yana getir.";
    } else {
      playActionCue("flipper", 1.1);
      for (const [index, wave] of turn.waves.entries()) {
        frames.push({
          board: wave.before,
          moss: wave.moss,
          ice: wave.ice,
          lit: wave.lit,
          melted: wave.melted,
          kind: "spark",
          time: 210,
          cleared: wave.cleared,
          blasted: wave.blasted,
          combo: index + 1,
        });
        frames.push({
          board: wave.after,
          moss: wave.mossAfter,
          ice: wave.iceAfter,
          kind: "fall",
          time: 245,
          fall: wave.fall,
        });
      }
      note = turn.shuffled
        ? "Taşlar yeniden dizildi."
        : turn.waves.some((w) => w.lit.length)
          ? "Fener yandı!"
          : turn.waves.some((w) => w.melted.length)
            ? "Buz kırıldı!"
            : turn.waves.length > 1
              ? `${turn.waves.length} zincir!`
              : turn.waves.some((w) => w.made.length)
                ? "Özel taşı bir komşusuyla kaydır."
                : "";
      if (turn.state.status !== "play") {
        if (turn.state.status === "won") reportLevel(turn.state.level);
        void submitFinal(turn.state.score, { level: turn.state.level });
        flushProgress();
      }
      save(turn.state);
    }
    readout.current = note;
    animation.current = { frames, elapsed: 0, cue: 0 };
    setBusy(true);
  };
  const tap = (i: number) => {
    if (!running || busy || model.current.status !== "play") return;
    if (model.current.ice.includes(i) || model.current.board[i] === LANTERN) {
      setMessage(model.current.ice.includes(i) ? ICE_TIP : LANTERN_TIP);
      setSelected(null);
      return;
    }
    if (model.current.board[i] < 0) return;
    if (selected !== null && neighbours(selected, i)) {
      doMove(selected, i);
      return;
    }
    setSelected(selected === i ? null : i);
    setHint([]);
    haptic("tick");
  };
  const cellAt = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - box.left) * SIDE) / box.width),
      y = Math.floor(((e.clientY - box.top) * SIDE) / box.height);
    return x >= 0 && y >= 0 && x < SIDE && y < SIDE ? y * SIDE + x : -1;
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (
      !running ||
      busy ||
      finger.current ||
      !e.isPrimary ||
      model.current.status !== "play"
    )
      return;
    const cell = cellAt(e);
    if (
      cell < 0 ||
      (model.current.board[cell] < 0 && model.current.board[cell] !== LANTERN)
    )
      return;
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY, cell };
  };
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    const start = finger.current;
    if (!start || start.id !== e.pointerId) return;
    finger.current = null;
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    const threshold =
      (e.currentTarget.getBoundingClientRect().width / SIDE) * 0.3;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) {
      tap(start.cell);
      return;
    }
    const delta =
      Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * SIDE;
    doMove(start.cell, start.cell + delta);
  };
  const key = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const delta = (
      {
        ArrowRight: 1,
        ArrowLeft: -1,
        ArrowUp: -SIDE,
        ArrowDown: SIDE,
      } as Record<string, number>
    )[e.key];
    if (!running || busy || model.current.status !== "play") return;
    if (e.key === "Escape") {
      setSelected(null);
      setHint([]);
      return;
    }
    if (delta === undefined) return;
    e.preventDefault();
    if (selected === null) {
      setSelected(model.current.board.findIndex((n) => n >= 0));
      return;
    }
    const next = selected + delta;
    if (!neighbours(selected, next) || model.current.board[next] < 0) return;
    if (e.shiftKey) doMove(selected, next);
    else setSelected(next);
  };
  // 7 sn hamle yapılmazsa yumuşak otomatik ipucu taşları parlatır (çocuk takılmasın).
  useEffect(() => {
    if (!running || busy || world.status !== "play" || hint.length > 0) return;
    const timer = window.setTimeout(() => {
      const pair =
        gardenHint(world.board, world.targets, world.moss, world.ice) ?? [];
      if (pair.length) setHint(pair);
    }, 7000);
    return () => window.clearTimeout(timer);
  }, [running, busy, world, selected, hint.length]);

  const showHint = () => {
    if (!running || busy || world.status !== "play") return;
    const pair =
      gardenHint(world.board, world.targets, world.moss, world.ice) ?? [];
    setSelected(null);
    setHint(pair);
    setMessage("İşaretli taşları kaydır.");
    playActionCue("checkpoint", 0.87);
  };
  const next = () => {
    if (!running || busy || model.current.status === "play") return;
    setSelected(null);
    setHint([]);
    setMessage("");
    save(nextGarden(model.current));
    resetMilestones();
    playActionCue("checkpoint");
  };
  const done = world.status !== "play" && !busy;
  const lanterns = world.board.filter((tile) => tile === LANTERN).length;
  return (
    <section
      className="gf-garden"
      aria-label="Saray Bahçesi"
      data-level={world.level}
      data-court={plan.night ? "ay" : "saray"}
    >
      <header className="gf-garden-header">
        <div>
          <span className="gf-garden-level">Bölüm {world.level}</span>
          <h2>{plan.repair}</h2>
        </div>
        <div className="gf-garden-moves">
          <b>{world.moves}</b>
          <span>hamle</span>
        </div>
      </header>
      <div className="gf-garden-panorama">
        <Pavilion plan={plan} won={world.status === "won" && !busy} />
        <span>
          {plan.night ? "Ay Işığı Avlusu" : `${plan.courtNumber}. avlu`}
        </span>
      </div>
      <div className="gf-garden-targets" aria-label="Bölüm hedefleri">
        {plan.targets.map(
          (target, i) =>
            target > 0 && (
              <span
                key={i}
                aria-label={`${MOTIFS[i]} hedefi, kalan ${world.targets[i]}`}
              >
                <i aria-hidden="true">{ICONS[i]}</i>
                {world.targets[i] || "✓"}
              </span>
            ),
        )}
        {plan.moss.length > 0 && (
          <span aria-label={`Yosun hedefi, kalan ${world.moss.length}`}>
            <i aria-hidden="true">🌿</i>
            {world.moss.length || "✓"}
          </span>
        )}
        {plan.lanterns.length > 0 && (
          <span aria-label={`Fener hedefi, kalan ${lanterns}`}>
            <i aria-hidden="true">🏮</i>
            {lanterns || "✓"}
          </span>
        )}
        {plan.ice.length > 0 && (
          <span aria-label={`Buz hedefi, kalan ${world.ice.length}`}>
            <i aria-hidden="true">🧊</i>
            {world.ice.length || "✓"}
          </span>
        )}
        <strong>{world.score} puan</strong>
      </div>
      <div className="gf-garden-table">
        <canvas
          className="gf-garden-board"
          ref={canvas}
          width={480}
          height={480}
          role="application"
          tabIndex={0}
          aria-label="Eşleştirme tahtası. İki komşu taşı seç veya kaydır. Ok tuşlarıyla gezin, Shift ve okla taşı kaydır."
          onKeyDown={key}
          onPointerDown={down}
          onPointerUp={up}
          onPointerCancel={() => {
            finger.current = null;
          }}
          onLostPointerCapture={() => {
            finger.current = null;
          }}
        />
        {done && (
          <div className="gf-garden-result" role="status">
            <strong>
              {world.status === "won"
                ? `${plan.repair} onarıldı!`
                : "Hamleler bitti."}
            </strong>
            <button type="button" onClick={next}>
              {world.status === "won" ? "Sonraki bölüm" : "Yeniden dene"}{" "}
              <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </div>
      <footer className="gf-garden-footer">
        <p aria-live="polite">
          {message ||
            (lanterns
              ? LANTERN_TIP
              : world.ice.length
                ? ICE_TIP
                : world.moss.length
                  ? "Yosunlu karelerde taş eşleştir."
                  : "Üç aynı taşı yan yana getir.")}
        </p>
        {!done && (
          <button
            type="button"
            aria-label="Hamle ipucu"
            disabled={busy}
            onClick={showHint}
          >
            İpucu <span aria-hidden="true">✧</span>
          </button>
        )}
      </footer>
    </section>
  );
}
