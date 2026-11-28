type Dot = { x: number; y: number };
export const ORBIT = [
  { x: 670, y: 78, r: 28, color: "#8debf1" },
  { x: 192, y: 287, r: 34, color: "#b4e29a" },
  { x: 452, y: 363, r: 32, color: "#ffbe79" },
] as const;

export function newRescue() {
  return { index: 0, rescued: 0, shield: false };
}
export type Rescue = ReturnType<typeof newRescue>;

// Rollover gates read the swept ball path: fast flipper hits cannot skip a ring.
type Gate = Dot & { r: number; color: string };
export function crossOrbit(state: Rescue, from: Dot, to: Dot, radius: number, gates: readonly Gate[] = ORBIT) {
  const gate = gates[state.index],
    dx = to.x - from.x,
    dy = to.y - from.y;
  const t = Math.max(
    0,
    Math.min(
      1,
      ((gate.x - from.x) * dx + (gate.y - from.y) * dy) /
        (dx * dx + dy * dy || 1),
    ),
  );
  if (
    Math.hypot(from.x + dx * t - gate.x, from.y + dy * t - gate.y) >
    gate.r + radius * 0.5
  )
    return 0;
  state.index++;
  if (state.index < ORBIT.length) return 100;
  state.index = 0;
  state.rescued++;
  state.shield = true;
  return 500;
}
export function saveDrain(state: Rescue) {
  if (!state.shield) return false;
  state.shield = false;
  return true;
}

export function showOrbit(c: CanvasRenderingContext2D, state: Rescue, gates: readonly Gate[] = ORBIT) {
  const active = gates[state.index];
  for (const gate of gates) {
    const live = gate === active;
    c.strokeStyle = live ? gate.color : "#56707e";
    c.lineWidth = live ? 3.4 : 1.6;
    c.beginPath();
    c.ellipse(gate.x, gate.y, gate.r, gate.r * 0.66, 0, 0, 2 * Math.PI);
    c.stroke();
    if (!live) continue;
    const { x, y } = gate;
    c.fillStyle = "#254052";
    c.beginPath();
    c.arc(x, y, 10, 0, 2 * Math.PI);
    c.fill();
    c.fillStyle = gate.color;
    c.beginPath();
    c.moveTo(x + 7, y);
    c.lineTo(x - 1, y - 7);
    c.lineTo(x - 8, y - 6);
    c.lineTo(x - 3, y);
    c.lineTo(x - 8, y + 6);
    c.lineTo(x - 1, y + 7);
    c.fill();
    for (const sign of [-1, 1]) {
      c.beginPath();
      c.moveTo(x + sign * gate.r, y - 8);
      c.lineTo(x + sign * (gate.r + 5), y);
      c.lineTo(x + sign * gate.r, y + 8);
      c.stroke();
    }
  }
}
