import { matchGameKey } from "@/lib/gameKeys";

/** Use the same held input for keyboard and touch, independent of OS key repeat. */
export function classicSteering(fire?: () => void) {
  const held = new Set<string>();
  let holdFrames = 0;
  let lastStep = 0;
  function normalizeKey(e: KeyboardEvent): string | undefined {
    if (e.code === "KeyA" || e.key === "a" || e.key === "A") return "ArrowLeft";
    if (e.code === "KeyD" || e.key === "d" || e.key === "D") return "ArrowRight";
    const keys = fire
      ? ["ArrowLeft", "ArrowRight", "Space", "ArrowUp"]
      : ["ArrowLeft", "ArrowRight"];
    return keys.find((k) => matchGameKey(e, k));
  }
  function key(e: KeyboardEvent) {
    const code = normalizeKey(e);
    if (!code) return;
    e.preventDefault();
    if (e.type === "keyup") held.delete(code);
    else {
      held.add(code);
      if (code === "Space" || code === "ArrowUp") fire?.();
    }
  }
  const clear = () => {
    held.clear();
    holdFrames = 0;
    lastStep = 0;
  };
  const onVisibility = () => {
    if (document.hidden) clear();
  };
  window.addEventListener("keydown", key);
  window.addEventListener("keyup", key);
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", onVisibility);
  return {
    move(x: number, margin: number, dt = 1) {
      if (held.has("Space") || held.has("ArrowUp")) fire?.();
      const step =
        Number(held.has("ArrowRight")) - Number(held.has("ArrowLeft"));
      if (step === 0 || step !== lastStep) {
        holdFrames = step === 0 ? 0 : dt;
        lastStep = step;
      } else {
        holdFrames = Math.min(24, holdFrames + dt);
      }
      const speed = 0.009 + Math.min(0.0045, holdFrames * 0.00022);
      return Math.max(margin, Math.min(1 - margin, x + step * speed * dt));
    },
    dispose() {
      clear();
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}
