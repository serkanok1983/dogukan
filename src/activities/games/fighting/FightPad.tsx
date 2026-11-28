"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useGameRunning } from "@/hooks/useGameRunning";
import { dispatchGameKey } from "@/lib/gameKeys";

const directions = [
  ["ArrowUp", "Zıpla", "▲"],
  ["ArrowLeft", "Sola git", "◀"],
  ["ArrowRight", "Sağa git", "▶"],
  ["ArrowDown", "Eğil", "▼"],
] as const;

export function FightPad() {
  const running = useGameRunning();
  const finger = useRef<number | null>(null);
  const held = useRef<string[]>([]);
  const [lit, setLit] = useState<string[]>([]);

  function change(next: string[]) {
    if (held.current.join() === next.join()) return;
    for (const code of held.current) if (!next.includes(code)) dispatchGameKey(code, "keyup");
    for (const code of next) if (!held.current.includes(code)) dispatchGameKey(code, "keydown");
    held.current = next;
    setLit(next);
  }
  useEffect(() => {
    const clear = () => { finger.current = null; change([]); };
    if (!running) clear();
    window.addEventListener("blur", clear);
    return () => { window.removeEventListener("blur", clear); clear(); };
  }, [running]);

  function point(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    const next: string[] = [];
    if (Math.abs(x) > Math.max(.09, Math.abs(y) * .45)) next.push(x < 0 ? "ArrowLeft" : "ArrowRight");
    if (Math.abs(y) > Math.max(.09, Math.abs(x) * .45)) next.push(y < 0 ? "ArrowUp" : "ArrowDown");
    change(next);
  }
  function release(id: number) { if (id === finger.current) { finger.current = null; change([]); } }
  return <div className="gf-fight-pad" role="group" aria-label="Yön tuşları"
    onPointerDown={e => {
      if (!running || e.button !== 0 || finger.current !== null) return;
      e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId);
      finger.current = e.pointerId; point(e);
    }}
    onPointerMove={e => { if (e.pointerId === finger.current) point(e); }}
    onPointerUp={e => release(e.pointerId)} onPointerCancel={e => release(e.pointerId)}
    onLostPointerCapture={e => release(e.pointerId)}>
    {directions.map(([code, label, arrow]) => <button key={code} type="button" className="gf-touch-btn"
      data-axis={code} aria-label={label} aria-pressed={lit.includes(code)}
      onClick={e => {
        if (!running || e.detail) return;
        dispatchGameKey(code, "keydown");
        requestAnimationFrame(() => requestAnimationFrame(() => dispatchGameKey(code, "keyup")));
      }}><span aria-hidden>{arrow}</span></button>)}
  </div>;
}
