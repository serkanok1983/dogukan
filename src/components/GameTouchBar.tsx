"use client";

import "./game/game-frame.css";
import {
  useEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { useGameActive } from "@/lib/gameSession";
import { dispatchGameKey } from "@/lib/gameKeys";
import { haptic } from "@/lib/haptics";

/**
 * Dokunmatik kontroller: başparmak bölgeleri (sol küme sol altta, sağ küme
 * sağ altta), ≥ 72 px düğmeler, harf yerine ikon. Düğmeler klavye olayı
 * üretir (gameKeys), böylece oyunların kodu değişmez. Sahibi S4.
 */

type Zone = "left" | "right" | "full";

type Btn = {
  id: string;
  /** Ekranda görünen ikon */
  label: string;
  /** Erişilebilirlik adı */
  aria: string;
  code: string;
  zone: Zone;
  fire?: boolean;
  span?: number;
};

type Layout = {
  className?: string;
  /** Sol kümede yön haçı (yukarı/sol/sağ/aşağı) yerleşimi */
  dpad?: boolean;
  buttons: Btn[];
};

const laneKeys: Btn[] = [
  { id: "left", label: "◀", aria: "Sol", code: "ArrowLeft", zone: "left" },
  { id: "right", label: "▶", aria: "Sağ", code: "ArrowRight", zone: "left" },
];
const LAYOUTS: Record<string, Layout> = {
  "klasik-yon": { buttons: laneKeys },
  "klasik-atis": { buttons: [...laneKeys,
    { id: "fire", label: "✦", aria: "Ateş", code: "Space", zone: "right", fire: true },
  ] },
  "super-ayi": {
    buttons: [
      {
        id: "left",
        label: "◀",
        aria: "Sola git",
        code: "ArrowLeft",
        zone: "left",
      },
      {
        id: "right",
        label: "▶",
        aria: "Sağa git",
        code: "ArrowRight",
        zone: "left",
      },
      {
        id: "punch",
        label: "👊",
        aria: "Yumruk",
        code: "Shift",
        zone: "right",
        fire: true,
      },
      { id: "jump", label: "⤒", aria: "Zıpla", code: "ArrowUp", zone: "right" },
    ],
  },
  "kosu-macera": {
    buttons: [
      {
        id: "slide",
        label: "⇣ Kay",
        aria: "Kay",
        code: "ArrowDown",
        zone: "left",
      },
      { id: "jump", label: "⤒", aria: "Zıpla", code: "Space", zone: "right" },
    ],
  },
  "flappy-bird": {
    buttons: [
      {
        id: "flap",
        label: "🐤",
        aria: "Uç",
        code: "Space",
        zone: "full",
        fire: true,
        span: 4,
      },
    ],
  },
  "dovus-arenasi": {
    className: "layout-fighting",
    buttons: [
      { id: "up", label: "▲", aria: "Zıpla", code: "ArrowUp", zone: "left" },
      { id: "down", label: "▼", aria: "Eğil", code: "ArrowDown", zone: "left" },
      {
        id: "left",
        label: "◀",
        aria: "Sola git",
        code: "ArrowLeft",
        zone: "left",
      },
      {
        id: "right",
        label: "▶",
        aria: "Sağa git",
        code: "ArrowRight",
        zone: "left",
      },
      {
        id: "lp",
        label: "✊",
        aria: "Hafif yumruk",
        code: "KeyZ",
        zone: "right",
      },
      {
        id: "hp",
        label: "👊",
        aria: "Güçlü yumruk",
        code: "KeyX",
        zone: "right",
      },
      {
        id: "lk",
        label: "🦶",
        aria: "Hafif tekme",
        code: "KeyC",
        zone: "right",
      },
      {
        id: "vk",
        label: "🦵",
        aria: "Güçlü tekme",
        code: "KeyV",
        zone: "right",
      },
      {
        id: "throw",
        label: "🤼",
        aria: "Yakala ve fırlat",
        code: "KeyB",
        zone: "right",
        fire: true,
      },
    ],
  },
  tetris: {
    className: "layout-tetris",
    buttons: [
      {
        id: "left",
        label: "◀",
        aria: "Sola kaydır",
        code: "ArrowLeft",
        zone: "left",
      },
      {
        id: "right",
        label: "▶",
        aria: "Sağa kaydır",
        code: "ArrowRight",
        zone: "left",
      },
      {
        id: "down",
        label: "▼",
        aria: "Aşağı indir",
        code: "ArrowDown",
        zone: "left",
      },
      { id: "rot", label: "↻", aria: "Döndür", code: "ArrowUp", zone: "right" },
      {
        id: "drop",
        label: "⏬",
        aria: "Hemen bırak",
        code: "Space",
        zone: "right",
        span: 4,
      },
    ],
  },
  asteroids: {
    buttons: [
      {
        id: "left",
        label: "↺",
        aria: "Sola dön",
        code: "ArrowLeft",
        zone: "left",
      },
      {
        id: "right",
        label: "↻",
        aria: "Sağa dön",
        code: "ArrowRight",
        zone: "left",
      },
      {
        id: "thrust",
        label: "🔥",
        aria: "İleri",
        code: "ArrowUp",
        zone: "right",
      },
      {
        id: "fire",
        label: "🔫",
        aria: "Ateş",
        code: "Space",
        zone: "right",
        fire: true,
      },
    ],
  },
  pong: {
    buttons: [
      { id: "up", label: "▲", aria: "Yukarı", code: "ArrowUp", zone: "left" },
      {
        id: "down",
        label: "▼",
        aria: "Aşağı",
        code: "ArrowDown",
        zone: "right",
      },
    ],
  },
  breakout: {
    buttons: [
      { id: "left", label: "◀", aria: "Sola", code: "ArrowLeft", zone: "left" },
      {
        id: "right",
        label: "▶",
        aria: "Sağa",
        code: "ArrowRight",
        zone: "right",
      },
    ],
  },
  snake: {
    className: "layout-snake",
    dpad: true,
    buttons: [
      { id: "up", label: "▲", aria: "Yukarı", code: "ArrowUp", zone: "left" },
      { id: "left", label: "◀", aria: "Sola", code: "ArrowLeft", zone: "left" },
      {
        id: "right",
        label: "▶",
        aria: "Sağa",
        code: "ArrowRight",
        zone: "left",
      },
      {
        id: "down",
        label: "▼",
        aria: "Aşağı",
        code: "ArrowDown",
        zone: "left",
      },
    ],
  },
  pinball: {
    buttons: [
      {
        id: "left",
        label: "⟪",
        aria: "Sol palet",
        code: "ArrowLeft",
        zone: "left",
      },
      {
        id: "launch",
        label: "🚀",
        aria: "Topu fırlat",
        code: "Space",
        zone: "right",
        fire: true,
        span: 2,
      },
      {
        id: "right",
        label: "⟫",
        aria: "Sağ palet",
        code: "ArrowRight",
        zone: "right",
      },
    ],
  },
};

/** Testler ve kontroller için: her düzenin bölgeleri (≤ 2 küme). */
export function touchLayoutZones(gameId: string): Zone[] {
  const layout = LAYOUTS[gameId];
  if (!layout) return [];
  return [...new Set(layout.buttons.map((b) => b.zone))];
}

export const TOUCH_LAYOUT_IDS = Object.keys(LAYOUTS);

const directions = new Set(["left", "right", "up", "down"]);

function TouchButton({ b }: { b: Btn }) {
  const cls = ["gf-touch-btn", `gf-key-${b.id}`, b.fire ? "touch-fire" : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <button
      type="button"
      className={cls}
      aria-label={b.aria}
      data-code={b.code}
      data-direction={directions.has(b.id) ? "" : undefined}
    >
      <span aria-hidden>{b.label}</span>
    </button>
  );
}

type Held = { button: HTMLButtonElement | null; slides: boolean };
type Finger = number | string;

function buttonAt(element: Element | null, bar: HTMLElement) {
  const button = element?.closest<HTMLButtonElement>("button[data-code]");
  return button && bar.contains(button) ? button : null;
}

type Props = { gameId: keyof typeof LAYOUTS; directionPad?: React.ReactNode };

export function GameTouchBar({ gameId, directionPad }: Props) {
  const layout = LAYOUTS[gameId];
  const active = useGameActive();
  const contacts = useRef(new Map<Finger, Held>());
  const repeats = useRef(
    new Map<HTMLButtonElement, ReturnType<typeof setTimeout>>(),
  );

  function changeButton(finger: Finger, next: HTMLButtonElement | null) {
    const pointers = contacts.current;
    const contact = pointers.get(finger);
    if (!contact || contact.button === next) return;
    const old = contact.button;
    contact.button = null;
    const heldByAnother = (button: HTMLButtonElement) =>
      [...pointers.values()].some((other) => other.button === button);
    if (old && !heldByAnother(old)) {
      old.removeAttribute("data-held");
      clearTimeout(repeats.current.get(old));
      repeats.current.delete(old);
      dispatchGameKey(old.dataset.code!, "keyup");
    }
    const press = next && !heldByAnother(next);
    contact.button = next;
    if (next && press) {
      const code = next.dataset.code!;
      next.setAttribute("data-held", "");
      haptic("tick");
      dispatchGameKey(code, "keydown");
      if (gameId === "tetris" && next.hasAttribute("data-direction")) {
        const repeat = () => {
          if (!repeats.current.has(next)) return;
          dispatchGameKey(code, "keydown");
          repeats.current.set(next, setTimeout(repeat, 95));
        };
        repeats.current.set(next, setTimeout(repeat, 280));
      }
    }
  }

  useEffect(() => {
    const pointers = contacts.current;
    const timers = repeats.current;
    function clear() {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
      const held = new Set([...pointers.values()].map((p) => p.button));
      pointers.clear();
      for (const button of held) {
        if (!button) continue;
        button.removeAttribute("data-held");
        dispatchGameKey(button.dataset.code!, "keyup");
      }
    }
    const onVisibility = () => {
      if (document.hidden) clear();
    };
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", onVisibility);
      clear();
    };
  }, [active, gameId]);

  function release(finger: Finger) {
    changeButton(finger, null);
    contacts.current.delete(finger);
  }
  function press(e: PointerEvent<HTMLDivElement>) {
    if (!active || e.button !== 0 || contacts.current.has(e.pointerId)) return;
    const target = e.target as Element;
    const button = buttonAt(target, e.currentTarget);
    if (!button && !target.closest(".gf-dpad")) return;
    e.preventDefault();
    const origin = button ?? e.currentTarget;
    try {
      origin.setPointerCapture?.(e.pointerId);
    } catch {
      // The contact can already have ended during capture negotiation.
    }
    contacts.current.set(e.pointerId, {
      button: null,
      slides: !button || button.hasAttribute("data-direction"),
    });
    changeButton(e.pointerId, button);
  }
  function slide(e: PointerEvent<HTMLDivElement>) {
    if (!contacts.current.get(e.pointerId)?.slides) return;
    const next = buttonAt(
      document.elementFromPoint(e.clientX, e.clientY),
      e.currentTarget,
    );
    changeButton(
      e.pointerId,
      next?.hasAttribute("data-direction") ? next : null,
    );
  }
  function activateKey(e: KeyboardEvent<HTMLDivElement>, down: boolean) {
    if ((e.key !== "Enter" && e.key !== " ") || !active) return;
    const button = buttonAt(e.target as Element, e.currentTarget);
    if (!button) return;
    e.preventDefault();
    e.stopPropagation();
    if (!down) return release(e.key);
    if (contacts.current.has(e.key)) return;
    contacts.current.set(e.key, { button: null, slides: false });
    changeButton(e.key, button);
  }
  if (!layout) return null;

  const left = layout.buttons.filter((b) => b.zone === "left");
  const right = layout.buttons.filter((b) => b.zone === "right");
  const full = layout.buttons.filter((b) => b.zone === "full");

  return (
    <div
      className={`game-touch-bar gf-touchbar ${layout.className ?? ""} is-visible`
        .replace(/\s+/g, " ")
        .trim()}
      role="group"
      aria-label="Dokunmatik kontroller"
      onPointerDown={press}
      onPointerMove={slide}
      onPointerUp={(e) => release(e.pointerId)}
      onPointerCancel={(e) => release(e.pointerId)}
      onLostPointerCapture={(e) => release(e.pointerId)}
      onPointerLeave={(e) => {
        const origin = e.target as Element;
        if (!origin.hasPointerCapture?.(e.pointerId)) release(e.pointerId);
      }}
      onKeyDown={(e) => activateKey(e, true)}
      onKeyUp={(e) => activateKey(e, false)}
      onBlur={() => {
        release("Enter");
        release(" ");
      }}
      onClick={(e) => {
        if (!active || e.detail !== 0) return;
        const button = buttonAt(e.target as Element, e.currentTarget);
        if (!button || button.hasAttribute("data-held")) return;
        dispatchGameKey(button.dataset.code!, "keydown");
        dispatchGameKey(button.dataset.code!, "keyup");
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {full.length > 0 ? (
        <div className="gf-zone gf-zone-full">
          {full.map((b) => (
            <TouchButton key={b.id} b={b} />
          ))}
        </div>
      ) : (
        <>
          <div
            className={`gf-zone gf-zone-left${layout.dpad ? " gf-dpad" : ""}`}
          >
            {directionPad ?? left.map((b) => (
              <TouchButton key={b.id} b={b} />
            ))}
          </div>
          <div className="gf-zone gf-zone-right">
            {right.map((b) => (
              <TouchButton key={b.id} b={b} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
