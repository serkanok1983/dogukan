"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

export type PrismAction = "left" | "right" | "forward" | "back" | "fire";
const DIRECTIONS = [
  { action: "forward", label: "İleri", icon: "↑" },
  { action: "left", label: "Sol", icon: "↶" },
  { action: "back", label: "Geri", icon: "↓" },
  { action: "right", label: "Sağ", icon: "↷" },
] as const;

type Props = {
  active: boolean;
  hold: (id: string, actions: PrismAction[]) => void;
  tap: (action: PrismAction) => void;
  aim: (dx: number) => void;
};

export function PrismControls({ active, hold, tap, aim }: Props) {
  const fingers = useRef(new Map<number, PrismAction[]>());
  const trigger = useRef<{ id: number; x: number } | null>(null);
  const [pressed, setPressed] = useState<PrismAction[]>([]);
  const paint = () => setPressed([...new Set([...fingers.current.values()].flat())]);

  useEffect(() => {
    const clear = () => {
      fingers.current.clear();
      trigger.current = null;
      setPressed([]);
    };
    if (!active) clear();
    window.addEventListener("blur", clear);
    return () => window.removeEventListener("blur", clear);
  }, [active]);

  function update(id: number, next: PrismAction[]) {
    const current = fingers.current.get(id);
    if (current && current.length === next.length && current.every((v, i) => v === next[i])) return;
    fingers.current.set(id, next);
    hold(String(id), next);
    paint();
  }
  function release(id: number) {
    if (!fingers.current.delete(id)) return;
    hold(String(id), []);
    if (trigger.current?.id === id) trigger.current = null;
    paint();
  }
  function direction(e: PointerEvent<HTMLDivElement>): PrismAction[] {
    const r = e.currentTarget.getBoundingClientRect();
    if (e.clientX < r.left - 10 || e.clientX > r.right + 10 ||
        e.clientY < r.top - 10 || e.clientY > r.bottom + 10) return [];
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    const keys: PrismAction[] = [];
    if (Math.abs(y) > 0.14) keys.push(y < 0 ? "forward" : "back");
    if (Math.abs(x) > 0.16) keys.push(x < 0 ? "left" : "right");
    return keys;
  }
  return <>
    <div className="gf-prism-pad" role="group" aria-label="Hareket ve dönüş"
      onPointerDown={e => {
        if (!active || e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        // A deliberate tap anywhere on a labelled key starts that direction.
        const start = (e.target as Element).closest<HTMLButtonElement>("button")?.dataset.action as PrismAction | undefined;
        const next = start ? [start] : direction(e);
        update(e.pointerId, next);
        next.forEach(tap);
      }}
      onPointerMove={e => { if (active && fingers.current.has(e.pointerId)) update(e.pointerId, direction(e)); }}
      onPointerUp={e => release(e.pointerId)} onPointerCancel={e => release(e.pointerId)}
      onLostPointerCapture={e => release(e.pointerId)} onContextMenu={e => e.preventDefault()}>
      {DIRECTIONS.map(({ action, label, icon }) => <button key={action} type="button"
        data-action={action} aria-label={label} aria-pressed={pressed.includes(action)}
        onClick={e => { if (!e.detail && active) tap(action); }}>
        <span aria-hidden>{icon}</span>{label}
      </button>)}
    </div>
    <button className="gf-prism-fire" type="button" aria-label="Atış" aria-pressed={pressed.includes("fire")}
      onPointerDown={e => {
        if (!active || e.button !== 0 || trigger.current) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        trigger.current = { id: e.pointerId, x: e.clientX };
        update(e.pointerId, ["fire"]);
        tap("fire");
      }}
      onPointerMove={e => {
        if (!active || trigger.current?.id !== e.pointerId) return;
        aim(e.clientX - trigger.current.x);
        trigger.current.x = e.clientX;
      }}
      onPointerUp={e => release(e.pointerId)} onPointerCancel={e => release(e.pointerId)}
      onLostPointerCapture={e => release(e.pointerId)}
      onClick={e => { if (!e.detail && active) tap("fire"); }}>
      <span aria-hidden>✧</span>Atış
    </button>
  </>;
}
