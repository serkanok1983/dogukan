import { matchGameKey } from "@/lib/gameKeys";

/** Use the same held input for keyboard and touch, independent of OS key repeat. */
export function classicSteering(fire?: () => void) {
  const held = new Set<string>();
  function key(e: KeyboardEvent) {
    const keys = fire
      ? ["ArrowLeft", "ArrowRight", "Space", "ArrowUp"]
      : ["ArrowLeft", "ArrowRight"];
    const code = keys.find((k) => matchGameKey(e, k));
    if (!code) return;
    e.preventDefault();
    if (e.type === "keyup") held.delete(code);
    else {
      held.add(code);
      if (code === "Space" || code === "ArrowUp") fire?.();
    }
  }
  const clear = () => held.clear();
  window.addEventListener("keydown", key);
  window.addEventListener("keyup", key);
  window.addEventListener("blur", clear);
  return {
    move(x: number, margin: number) {
      if (held.has("Space") || held.has("ArrowUp")) fire?.();
      const step =
        Number(held.has("ArrowRight")) - Number(held.has("ArrowLeft"));
      return Math.max(margin, Math.min(1 - margin, x + step * 0.009));
    },
    dispose() {
      clear();
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", clear);
    },
  };
}
