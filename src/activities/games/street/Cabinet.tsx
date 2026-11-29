"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { VIEW_H, VIEW_W } from "./art";
import "./street.css";

type ScreenProps = {
  canvas: RefObject<HTMLCanvasElement | null>;
  title: string;
  readout: string;
  records?: string;
  headerAction?: ReactNode;
  stats: ReactNode;
  instruction: string;
  children: ReactNode;
  result: string;
  restart: () => void;
  onSwipe?: (side: number) => void;
  onScreenTap?: () => void;
};

export function Cabinet({
  canvas,
  title,
  readout,
  records,
  headerAction,
  stats,
  instruction,
  children,
  result,
  restart,
  onSwipe,
  onScreenTap,
}: ScreenProps) {
  const swipe = useRef<{ x: number; y: number; id: number; moved: boolean } | null>(null);
  const steerDrag = (event: PointerEvent<HTMLCanvasElement>) => {
    const touch = swipe.current;
    if (!onSwipe || !touch || touch.id !== event.pointerId) return;
    const dx = event.clientX - touch.x;
    const dy = event.clientY - touch.y;
    if (Math.abs(dx) < Math.max(26, Math.abs(dy) * 1.15)) return;
    // Each thumb-width of travel crosses a lane, even during one continuous drag.
    const steps = Math.min(2, Math.floor(Math.abs(dx) / 26));
    for (let i = 0; i < steps; i++) onSwipe(Math.sign(dx));
    touch.x += steps * 26 * Math.sign(dx);
    touch.y = event.clientY;
    touch.moved = true;
  };
  return (
    <section className="game-panel canvas-game gf-street">
      <header className="gf-street-head">
        <div>
          <h2>{title}</h2>
          <p>{readout}</p>
        </div>
        {headerAction}
      </header>
      <div className="gf-street-display">
        <canvas
          className="game-canvas gf-street-canvas"
          ref={canvas}
          width={VIEW_W}
          height={VIEW_H}
          aria-label={`${title}. ${instruction}`}
          onPointerDown={(e) => {
            if ((!onSwipe && !onScreenTap) || swipe.current) return;
            swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={steerDrag}
          onLostPointerCapture={(e) => {
            if (swipe.current?.id === e.pointerId) swipe.current = null;
          }}
          onPointerUp={(e) => {
            const touch = swipe.current;
            if (touch?.id !== e.pointerId) return;
            steerDrag(e);
            const wasTap =
              !touch.moved &&
              Math.hypot(e.clientX - touch.x, e.clientY - touch.y) < 12;
            swipe.current = null;
            if (wasTap) onScreenTap?.();
          }}
          onPointerCancel={(e) => {
            if (swipe.current?.id === e.pointerId) swipe.current = null;
          }}
        />
        {result && (
          <div className="game-over gf-street-result">
            <p>{result}</p>
            <button className="btn-primary" type="button" onClick={restart}>
              Tekrar oyna
            </button>
          </div>
        )}
      </div>
      <div className="gf-street-console">
        <div className="gf-street-stats">{stats}</div>
        <div className="gf-street-controls">{children}</div>
        {records && <p className="gf-street-records">{records}</p>}
      </div>
    </section>
  );
}

export function Action({
  label,
  glyph,
  onPress,
  accent,
}: {
  label: string;
  glyph: string;
  onPress: () => void;
  accent?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`gf-street-key${accent ? " gf-street-accent" : ""}`}
      onPointerDown={(e) => {
        if (e.button === 0) {
          e.preventDefault();
          onPress();
        }
      }}
      onClick={(e) => {
        if (!e.detail) onPress();
      }}
    >
      <b aria-hidden>{glyph}</b>
      <span>{label}</span>
    </button>
  );
}

export function Stick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const pointer = useRef<number | null>(null);
  const [knob, setKnob] = useState([0, 0]);
  const update = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - r.left - r.width / 2) / (r.width * 0.39),
      dy = (e.clientY - r.top - r.height / 2) / (r.height * 0.39);
    const length = Math.max(1, Math.hypot(dx, dy));
    const x = Math.abs(dx) < 0.16 ? 0 : dx / length,
      y = Math.abs(dy) < 0.16 ? 0 : dy / length;
    onMove(x, y);
    setKnob([x, y]);
  };
  const release = (e: PointerEvent<HTMLDivElement>) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    onMove(0, 0);
    setKnob([0, 0]);
  };
  return (
    <div
      className="gf-street-stick"
      role="group"
      aria-label="Yön pedi. Ok tuşlarıyla da hareket edebilirsin."
      onPointerDown={(e) => {
        if (pointer.current !== null) return;
        e.preventDefault();
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => {
        if (pointer.current === e.pointerId) update(e);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <span aria-hidden className="gf-street-directions">
        ✥
      </span>
      <span
        aria-hidden
        className="gf-street-knob"
        style={{ transform: `translate(${knob[0] * 22}px,${knob[1] * 20}px)` }}
      />
    </div>
  );
}

export function useStreetKeys(
  running: boolean,
  codes: readonly string[],
  onKey: (code: string, down: boolean) => void,
  clear: () => void,
) {
  const handle = useEffectEvent(onKey),
    release = useEffectEvent(clear);
  useEffect(() => {
    if (!running) return;
    const listener = (e: KeyboardEvent) => {
      if (!codes.includes(e.code) || e.altKey || e.ctrlKey || e.metaKey) return;
      if (
        e.code === "Space" &&
        e.target instanceof HTMLButtonElement &&
        !e.target.closest(".gf-street-controls")
      )
        return;
      e.preventDefault();
      if (!e.repeat) handle(e.code, e.type === "keydown");
    };
    const blur = () => release();
    window.addEventListener("keydown", listener);
    window.addEventListener("keyup", listener);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", listener);
      window.removeEventListener("keyup", listener);
      window.removeEventListener("blur", blur);
      release();
    };
  }, [running, codes]);
}
