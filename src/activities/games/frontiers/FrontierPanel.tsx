"use client";

import {
  useEffect,
  useRef,
  type ReactNode,
  type RefObject,
  type PointerEventHandler,
} from "react";
import { SayButton } from "@/components/SayButton";
import "./frontiers.css";

export function useMotionPreference() {
  const reduced = useRef(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      reduced.current = query.matches;
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}
type PanelProps = {
  theme: "prism" | "command";
  name: string;
  status: string;
  help: string;
  hint: string;
  canvas: RefObject<HTMLCanvasElement | null>;
  controls: ReactNode;
  end: string;
  restart: () => void;
  onDown?: PointerEventHandler<HTMLCanvasElement>;
  onMove?: PointerEventHandler<HTMLCanvasElement>;
  onUp?: PointerEventHandler<HTMLCanvasElement>;
};
export function FrontierPanel({
  theme,
  name,
  status,
  help,
  hint,
  canvas,
  controls,
  end,
  restart,
  onDown,
  onMove,
  onUp,
}: PanelProps) {
  return (
    <section className={`gf-frontier gf-frontier-${theme}`} aria-label={name}>
      <header className="gf-frontier-dash">
        <div>
          <h2>{name}</h2>
          <p>{status}</p>
        </div>
        <SayButton size={72} text={`${name}. ${status}. ${hint}. ${help}`} />
      </header>
      <div className="gf-frontier-view">
        <canvas
          ref={canvas}
          width={480}
          height={352}
          aria-label={help}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onLostPointerCapture={onUp}
        />
        {end && (
          <div className="gf-frontier-result game-over">
            <p>{end}</p>
            <button type="button" onClick={restart}>
              Tekrar oyna
            </button>
          </div>
        )}
      </div>
      <div className="gf-frontier-console">
        <p className="gf-frontier-hint">{hint}</p>
        <div className="gf-frontier-controls">{controls}</div>
      </div>
    </section>
  );
}
