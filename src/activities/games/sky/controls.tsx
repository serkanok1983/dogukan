"use client";

import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import { wakeSkyAudio } from "./skySounds";

type Action = "jump" | "punch" | "build";
type Touch = { action: Action; element: HTMLButtonElement };
type Input = RefObject<Controls>;

class Controls {
  keys = new Set<string>();
  touches = new Map<number, Touch>();
  pending: Action[] = [];
  right = 0;
  forward = 0;
  yaw = 0;
  lookId: number | null = null;
  lookX = 0;
  stickId: number | null = null;
  knob: HTMLSpanElement | null = null;
  suspended = false;
  padIndex = -1;
  padButtons = 0;
  padBlocked = 0;
  padUnavailable = false;

  suspend(value: boolean) {
    this.suspended = value;
    if (value) clearControls(this);
  }

  grabStick(id: number, knob: HTMLSpanElement | null) {
    if (this.suspended || this.stickId !== null) return false;
    this.stickId = id;
    this.knob = knob;
    return true;
  }

  moveStick(x: number, y: number, travel: number) {
    const length = Math.hypot(x, y);
    const scale = Math.max(travel, length);
    this.right = length > 4 ? x / scale : 0;
    this.forward = length > 4 ? -y / scale : 0;
    if (this.knob) this.knob.style.transform = `translate(${this.right * travel}px, ${-this.forward * travel}px)`;
  }

  releaseStick(id: number) {
    if (this.stickId !== id) return;
    this.stickId = null;
    this.right = this.forward = 0;
    if (this.knob) this.knob.style.transform = "";
    this.knob = null;
  }
}

export function freshControls() {
  return new Controls();
}

const KEY_ACTIONS: Readonly<Record<string, Action>> = {
  KeyA: "jump", Space: "jump", KeyZ: "jump",
  KeyB: "punch", KeyX: "punch",
  KeyE: "build",
};
const GAME_KEYS = new Set([
  ...Object.keys(KEY_ACTIONS),
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "KeyI", "KeyJ", "KeyK", "KeyL", "KeyD", "KeyW", "KeyS", "KeyQ", "KeyR",
]);

function enqueue(c: Controls, action: Action) {
  // Preserve the order of a thumb roll even when both edges arrive between frames.
  if (!c.suspended && c.pending.length < 8) c.pending.push(action);
}

function clearControls(c: Controls) {
  c.keys.clear();
  c.pending.length = 0;
  for (const { element } of c.touches.values()) delete element.dataset.pressed;
  c.touches.clear();
  c.right = c.forward = 0;
  c.stickId = c.lookId = null;
  if (c.knob) c.knob.style.transform = "";
  c.knob = null;
  c.padIndex = -1;
  c.padButtons = c.padBlocked = 0;
}

export function useSkyKeyboard(input: Input, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const press = (e: KeyboardEvent) => {
      if (input.current.suspended || !GAME_KEYS.has(e.code) || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target instanceof HTMLElement && (
        e.target.isContentEditable || e.target.matches("input,textarea,select")
      )) return;
      if (!e.repeat) wakeSkyAudio();
      // Space keeps its native click on HUD and pause buttons. The face buttons
      // are handled on keydown/keyup so holding the focused A button can fly.
      if (e.code === "Space" && e.target instanceof HTMLButtonElement) {
        const action = e.target.dataset.skyAction as Action | undefined;
        if (!action) return;
        e.preventDefault();
        const key = "Space:" + action;
        if (!e.repeat && !input.current.keys.has(key)) {
          input.current.keys.add(key);
          enqueue(input.current, action);
        }
        return;
      }
      e.preventDefault();
      const c = input.current;
      if (e.repeat || c.keys.has(e.code)) return;
      c.keys.add(e.code);
      const action = KEY_ACTIONS[e.code];
      if (action) enqueue(c, action);
    };
    const release = (e: KeyboardEvent) => {
      const keys = input.current.keys;
      keys.delete(e.code);
      if (e.code === "Space") {
        keys.delete("Space:jump"); keys.delete("Space:punch"); keys.delete("Space:build");
      }
    };
    const blur = () => input.current.suspend(true);
    const focus = () => input.current.suspend(document.hidden);
    const visible = () => { if (document.hidden) blur(); else focus(); };
    focus();
    window.addEventListener("keydown", press);
    window.addEventListener("keyup", release);
    window.addEventListener("blur", blur);
    window.addEventListener("focus", focus);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.removeEventListener("keydown", press);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", blur);
      window.removeEventListener("focus", focus);
      document.removeEventListener("visibilitychange", visible);
      blur();
    };
  }, [enabled, input]);
}

function axis(value = 0) {
  const magnitude = Math.abs(value);
  return magnitude <= 0.16 ? 0 : Math.sign(value) * (Math.min(magnitude, 1) - 0.16) / 0.84;
}

function connectedPad(c: Controls) {
  if (c.padUnavailable || typeof navigator === "undefined" || !navigator.getGamepads) return null;
  try {
    const pads = navigator.getGamepads();
    const current = pads[c.padIndex];
    if (current?.connected && current.mapping === "standard") return current;
    for (const pad of pads) if (pad?.connected && pad.mapping === "standard") return pad;
    return null;
  } catch {
    // Some embedded browsers disallow the API even when it is exposed.
    c.padUnavailable = true;
    return null;
  }
}

const PAD_ACTIONS: readonly Action[] = ["jump", "punch", "build"];

export function readSkyInput(c: Controls, seconds: number) {
  const key = (...codes: string[]) => Number(codes.some(code => c.keys.has(code)));
  const pad = c.suspended ? null : connectedPad(c);
  let padJump = false;
  if (pad) {
    let mask = 0;
    for (let i = 0; i < PAD_ACTIONS.length; i++) if (pad.buttons[i]?.pressed) mask |= 1 << i;
    if (pad.index !== c.padIndex) {
      c.padIndex = pad.index;
      // A key held across a pause/reconnect needs a fresh press in the game.
      c.padBlocked = mask;
      c.padButtons = 0;
    }
    c.padBlocked &= mask;
    const usable = mask & ~c.padBlocked;
    const fresh = usable & ~c.padButtons;
    if (fresh) wakeSkyAudio();
    for (let i = 0; i < PAD_ACTIONS.length; i++) if (fresh & (1 << i)) enqueue(c, PAD_ACTIONS[i]);
    c.padButtons = usable;
    padJump = !!(usable & 1);
  } else {
    c.padIndex = -1;
    c.padBlocked = c.padButtons = 0;
  }
  c.yaw += (Number(c.keys.has("KeyR")) - Number(c.keys.has("KeyQ")) + axis(pad?.axes[2])) * seconds * 2.4;
  const right = c.right + key("ArrowRight", "KeyL", "KeyD") - key("ArrowLeft", "KeyJ") + axis(pad?.axes[0]);
  const forward = c.forward + key("ArrowUp", "KeyI", "KeyW") - key("ArrowDown", "KeyK", "KeyS") - axis(pad?.axes[1]);
  const edge = c.pending.shift();
  let jumpHeld = padJump || !!key("KeyA", "KeyZ") || !!key("Space", "Space:jump");
  for (const touch of c.touches.values()) if (touch.action === "jump") jumpHeld = true;
  return { right, forward, yaw: c.yaw, jump: edge === "jump", jumpHeld, punch: edge === "punch", build: edge === "build" };
}

export function useCameraDrag(input: Input, enabled: boolean) {
  const release = (e: PointerEvent<HTMLCanvasElement>) => {
    if (input.current.lookId === e.pointerId) input.current.lookId = null;
  };
  return {
    onPointerDown(e: PointerEvent<HTMLCanvasElement>) {
      if (!enabled || input.current.suspended || input.current.lookId !== null || e.button !== 0) return;
      input.current.lookId = e.pointerId;
      input.current.lookX = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e: PointerEvent<HTMLCanvasElement>) {
      if (!enabled || input.current.lookId !== e.pointerId) return;
      input.current.yaw += (e.clientX - input.current.lookX) * 0.009;
      input.current.lookX = e.clientX;
    },
    onPointerUp: release, onPointerCancel: release, onLostPointerCapture: release,
  };
}

export function SkyStick({ input }: { input: Input }) {
  const knob = useRef<HTMLSpanElement>(null);
  const bounds = useRef<DOMRect | null>(null);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = bounds.current;
    const c = input.current;
    if (!r || c.stickId !== e.pointerId) return;
    const x = e.clientX - r.left - r.width / 2;
    const y = e.clientY - r.top - r.height / 2;
    c.moveStick(x, y, r.width * 0.32);
  };
  const release = (e: PointerEvent<HTMLDivElement>) => input.current.releaseStick(e.pointerId);
  return (
    <div className="gf-sky-stick" role="group" aria-label="Yürü"
      onPointerDown={e => {
        if (e.button !== 0 || !input.current.grabStick(e.pointerId, knob.current)) return;
        bounds.current = e.currentTarget.getBoundingClientRect();
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move} onLostPointerCapture={release} onPointerCancel={release} onPointerUp={release}>
      <span aria-hidden className="gf-sky-stick-axes">✥</span>
      <span aria-hidden ref={knob} className="gf-sky-knob" />
    </div>
  );
}

function releaseTouch(c: Controls, id: number) {
  const touch = c.touches.get(id);
  if (!touch) return;
  c.touches.delete(id);
  for (const other of c.touches.values()) if (other.element === touch.element) return;
  delete touch.element.dataset.pressed;
}

export function SkyActionPad({ input, canBuild, jumpLabel = "Zıpla", attackLabel = "Vur" }: {
  input: Input;
  canBuild: boolean;
  jumpLabel?: string;
  attackLabel?: string;
}) {
  const touch = (e: PointerEvent<HTMLDivElement>, button: HTMLButtonElement) => {
    const action = button.dataset.skyAction as Action;
    const c = input.current;
    if (c.suspended || c.touches.get(e.pointerId)?.element === button) return;
    releaseTouch(c, e.pointerId);
    c.touches.set(e.pointerId, { action, element: button });
    button.dataset.pressed = "true";
    enqueue(c, action);
  };
  const release = (e: PointerEvent<HTMLDivElement>) => releaseTouch(input.current, e.pointerId);
  return (
    <div className="gf-sky-actions"
      onPointerDown={e => {
        const button = (e.target as Element).closest("button");
        if (!button || e.button !== 0 || input.current.suspended) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        touch(e, button);
      }}
      onPointerMove={e => {
        if (!input.current.touches.has(e.pointerId)) return;
        const next = document.elementFromPoint(e.clientX, e.clientY)?.closest("button");
        if (next && e.currentTarget.contains(next)) touch(e, next);
      }}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
      onClick={e => {
        // Assistive activation and Enter produce a click without a pointer press.
        if (e.detail === 0) {
          const action = (e.target as Element).closest("button")?.dataset.skyAction as Action | undefined;
          if (action) {
            wakeSkyAudio();
            enqueue(input.current, action);
          }
        }
      }}>
      {canBuild && <button type="button" className="gf-sky-action gf-sky-build" data-sky-action="build" aria-label="Kur">
        <span aria-hidden>▰</span> Kur
      </button>}
      <button type="button" className="gf-sky-action gf-sky-punch" data-sky-action="punch" aria-label={attackLabel}>
        <span aria-hidden>B</span> {attackLabel}
      </button>
      <button type="button" className="gf-sky-action gf-sky-jump" data-sky-action="jump" aria-label={jumpLabel}>
        <span aria-hidden>A</span> {jumpLabel}
      </button>
    </div>
  );
}
