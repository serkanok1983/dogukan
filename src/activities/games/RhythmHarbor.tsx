"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { useGameBoot, useRegisterRestart } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { harborBand } from "./ritim/audio";
import {
  advance,
  castOff,
  hitWindow,
  PADS,
  PASSAGES,
  strike,
  type Grade,
  type Lane,
  type Voyage,
} from "./ritim/chart";
import { buildHarbor, paint } from "./ritim/harbor";
import "./ritim/harbor.css";

const instructions = "Şekil çizgiye gelince aynı tuşa dokun.";
const feedback: Record<Grade, string> = {
  perfect: "Tam vuruş",
  hit: "İsabet",
  early: "Çizgiyi bekle",
  other: "Diğer şekil",
  miss: "Işık geçti",
};
function dashboard(v: Voyage) {
  const stage = PASSAGES[v.passage];
  const cue = stage.notes.find(
    (n, i) =>
      v.notes[i] === null &&
      Math.abs(n.at - v.elapsed) < hitWindow(v.passage) * 0.85,
  );
  const label =
    v.last && v.elapsed - v.last.at < 0.85 ? feedback[v.last.grade] : "";
  return {
    passage: v.passage,
    hits: v.hits,
    combo: v.combo,
    score: v.score,
    end: v.end,
    cue: cue?.lane ?? null,
    label,
  };
}
const keys: Record<string, Lane | undefined> = {
  KeyA: 0,
  ArrowLeft: 0,
  KeyS: 1,
  ArrowDown: 1,
  KeyD: 2,
  ArrowRight: 2,
};

export default function RhythmHarbor() {
  const running = useGameRunning();
  const { resetMilestones, reportLevel, submitFinal } =
    useGameScore("ritim-rihtimi");
  const canvas = useRef<HTMLCanvasElement>(null);
  const bg = useRef<{ stage: number; image: HTMLCanvasElement } | null>(null);
  const voyage = useRef<Voyage | null>(null);
  const band = useRef<ReturnType<typeof harborBand> | null>(null);
  const reduce = useRef(false);
  const [hud, setHud] = useState(() => dashboard(castOff()));
  const seen = useRef(hud);

  function sync(v: Voyage) {
    const next = dashboard(v),
      previous = seen.current;
    if (
      next.score === previous.score &&
      next.hits === previous.hits &&
      next.combo === previous.combo &&
      next.label === previous.label &&
      next.end === previous.end &&
      next.passage === previous.passage &&
      next.cue === previous.cue
    )
      return;
    seen.current = next;
    setHud(next);
  }
  function restart() {
    const previous = voyage.current;
    const run = castOff(previous?.end === "retry" ? previous.passage : 0);
    voyage.current = run;
    band.current?.close();
    band.current = null;
    sync(run);
    resetMilestones();
  }
  useGameBoot(restart);
  useRegisterRestart(restart);

  useEffect(() => {
    reduce.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!running || hud.end) return;
    return () => {
      const current = band.current;
      if (current && voyage.current) voyage.current.elapsed = current.time();
      current?.close();
      band.current = null;
    };
  }, [running, hud.end]);

  function update(v: Voyage, time: number) {
    const before = v.passage;
    const wasOver = v.end !== null;
    advance(v, time);
    if (v.passage !== before || (!wasOver && v.end === "complete")) {
      reportLevel(before + 1);
      sounds.levelUp();
    }
    if (!wasOver && v.end) {
      band.current?.close();
      band.current = null;
      void submitFinal(v.score, { level: v.passage + 1 });
    }
  }
  function pad(lane: Lane) {
    const v = voyage.current,
      clock = band.current;
    if (!running || !v || v.end || !clock) return;
    const time = clock.time();
    update(v, time);
    const grade = strike(v, lane, time);
    if (grade) {
      const good = grade === "hit" || grade === "perfect";
      clock.strike(lane, good, good && v.combo % 5 === 0);
      if (grade === "perfect") haptic("hit");
      else if (good) haptic("tick");
    }
    sync(v);
  }
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const lane = keys[event.code];
    if (
      lane === undefined ||
      event.repeat ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey
    )
      return;
    event.preventDefault();
    pad(lane);
  });
  useEffect(() => {
    if (!running || hud.end) return;
    const handle = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [running, hud.end]);

  useGameLoop(running && !hud.end, () => {
    const v = voyage.current,
      el = canvas.current;
    if (!v || v.end || !el) return;
    if (!band.current) band.current = harborBand(v.elapsed);
    const time = band.current.time();
    update(v, time);
    sync(v);
    const density = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(el.clientWidth * density)),
      h = Math.max(1, Math.round(el.clientHeight * density));
    if (
      !bg.current ||
      bg.current.stage !== v.passage ||
      el.width !== w ||
      el.height !== h
    ) {
      el.width = w;
      el.height = h;
      bg.current = { stage: v.passage, image: buildHarbor(w, h, v.passage) };
    }
    const c = el.getContext("2d");
    if (c) paint(c, bg.current.image, v, time, reduce.current);
  });

  const passage = PASSAGES[hud.passage];
  return (
    <section className="gf-rhythm" aria-label="Ritim Rıhtımı">
      <header className="gf-rhythm-hud">
        <div>
          <strong>{passage.name}</strong>
          <span>{hud.score} puan</span>
        </div>
        <div className="gf-rhythm-tally">
          <span aria-label={`${hud.hits} isabet, hedef ${passage.quota}`}>
            ♫ {hud.hits}/{passage.quota}
          </span>
          <span>{hud.combo} seri</span>
        </div>
      </header>
      <div className="gf-rhythm-view">
        <canvas
          ref={canvas}
          role="img"
          aria-label="Üç raydaki renkli şekiller yaklaşırken vuruş çizgisi parlar."
          onPointerDown={(e) => {
            if (e.button !== 0 || !running || hud.end) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const lane = Math.min(
              2,
              Math.max(0, Math.floor(((e.clientX - rect.left) / Math.max(1, rect.width)) * 3)),
            ) as Lane;
            pad(lane);
          }}
        />
        <div className="gf-rhythm-readout">{hud.label || instructions}</div>
      </div>
      <div className="gf-rhythm-pads" aria-label="Ritim tuşları">
        {PADS.map((p, i) => (
          <button
            key={p.name}
            type="button"
            aria-label={p.name}
            data-cue={hud.cue === i}
            onPointerDown={(e) => {
              if (e.button === 0) pad(i as Lane);
            }}
            onClick={(e) => {
              if (e.detail === 0) pad(i as Lane);
            }}
            disabled={!running || !!hud.end}
          >
            <b aria-hidden>{p.mark}</b>
            <span>{p.name}</span>
          </button>
        ))}
      </div>
      {hud.end && (
        <div className="gf-rhythm-finish game-over">
          <h2>{hud.end === "complete" ? "Vapur rıhtımda!" : "Şarkı bitti"}</h2>
          <p>
            {hud.score} puan · {hud.hits} isabet
          </p>
          <button type="button" onClick={restart}>
            Yeniden çal
          </button>
        </div>
      )}
    </section>
  );
}
