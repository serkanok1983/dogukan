export type Position = { x: number; z: number };
const plans = [
  {
    name: "Fenerli Eyvan",
    color: "#eab956",
    masonry: ["#765542", "#94715b", "#b28968"],
    rows: [
      "#########",
      "#S..a#..#",
      "#..#.#.X#",
      "#....A..#",
      "#..###..#",
      "#########",
    ],
  },
  {
    name: "Sütunlu Galeri",
    color: "#67d6c0",
    masonry: ["#4f6661", "#668079", "#89a39b"],
    rows: [
      "#############",
      "#S...#.#..X.#",
      "#.#....#.##.#",
      "#.#.##.#....#",
      "#...#a.#.##.#",
      "###....A....#",
      "#...##.#....#",
      "#############",
    ],
  },
  {
    name: "Güneş Haznesi",
    color: "#e5a979",
    masonry: ["#64536c", "#877087", "#a58b91"],
    rows: [
      "###############",
      "#S...#..b.#.X.#",
      "#.##.#.##.##..#",
      "#....#....#...#",
      "#.##.A.##.#.#.#",
      "#.#..#....B...#",
      "#.#.##.#..###.#",
      "#a...#....#...#",
      "###############",
    ],
  },
  {
    name: "Üç Savak Geçidi",
    color: "#e19578",
    masonry: ["#4b6674", "#667b80", "#809791"],
    rows: [
      "#################",
      "#S...#..b#...#.X#",
      "#.#..#.#.#...#..#",
      "#.#..A.#.#.#.C..#",
      "#....#...#.#.#.##",
      "#..#.#.#.B...#..#",
      "#a.#.#...#.#.#..#",
      "#....#...#..c#..#",
      "#################",
    ],
  },
];
export const WHEELS = [
  { name: "Altın", color: "#e7ae43" },
  { name: "Mavi", color: "#62c8cc" },
  { name: "Mercan", color: "#ec815e" },
];
export const FLOORS = plans.map((plan) => {
  let spawn = { x: 1.5, z: 1.5 },
    exit = spawn;
  const wheels: Position[] = [],
    grates: Position[] = [];
  plan.rows.forEach((row, z) =>
    Array.from(row).forEach((cell, x) => {
      const point = { x: x + 0.5, z: z + 0.5 };
      if (cell === "S") spawn = point;
      if (cell === "X") exit = point;
      const wheel = "abc".indexOf(cell),
        gate = "ABC".indexOf(cell);
      if (wheel >= 0) wheels[wheel] = point;
      if (gate >= 0) grates[gate] = point;
    }),
  );
  return { ...plan, spawn, exit, wheels, grates };
});
export type Floor = (typeof FLOORS)[number];
export function startFloor(level = 0, elapsed = 0) {
  const floor = FLOORS[level];
  return {
    level,
    floor,
    hero: { ...floor.spawn },
    yaw: Math.PI / 2,
    pitch: 0,
    elapsed,
    opened: floor.wheels.map(() => false),
    lift: floor.wheels.map(() => 0),
    time: 0,
    walked: 0,
    done: false,
  };
}
export type Cistern = ReturnType<typeof startFloor>;
export const distance = (a: Position, b: Position) =>
  Math.hypot(b.x - a.x, b.z - a.z);
const cell = (w: Cistern, x: number, z: number) =>
  w.floor.rows[Math.floor(z)]?.[Math.floor(x)] ?? "#";
export function solid(w: Cistern, x: number, z: number) {
  const mark = cell(w, x, z);
  const gate = "ABC".indexOf(mark);
  return mark === "#" || (gate >= 0 && w.lift[gate] < 0.73);
}
export function stepWalk(
  w: Cistern,
  forward: number,
  side: number,
  turn: number,
  dt: number,
) {
  if (w.done) return;
  w.elapsed += dt;
  w.time += dt;
  w.lift = w.lift.map((amount, i) =>
    w.opened[i] ? Math.min(1, amount + dt * 1.7) : amount,
  );
  w.yaw += turn * dt * 2.2;
  const length = Math.max(1, Math.hypot(forward, side));
  const dx =
    ((Math.sin(w.yaw) * forward + Math.cos(w.yaw) * side) * dt * 1.55) / length;
  const dz =
    ((Math.cos(w.yaw) * forward - Math.sin(w.yaw) * side) * dt * 1.55) / length;
  const clear = (x: number, z: number) =>
    !solid(w, x - 0.16, z - 0.16) &&
    !solid(w, x + 0.16, z - 0.16) &&
    !solid(w, x - 0.16, z + 0.16) &&
    !solid(w, x + 0.16, z + 0.16);
  const x = w.hero.x,
    z = w.hero.z;
  if (clear(x + dx, z)) w.hero.x += dx;
  if (clear(w.hero.x, z + dz)) w.hero.z += dz;
  w.walked += Math.hypot(w.hero.x - x, w.hero.z - z);
}
export function nextMark(w: Cistern) {
  return w.floor.wheels.find((_, i) => !w.opened[i]) ?? w.floor.exit;
}
export function nearAction(w: Cistern) {
  // A thick partition can separate two nearby tiles. Reach only through open space.
  const target = nextMark(w);
  const close = distance(w.hero, target) < 0.87;
  if (!close || solid(w, (w.hero.x + target.x) / 2, (w.hero.z + target.z) / 2))
    return null;
  return w.floor.wheels.indexOf(target) === -1 ? "exit" : "wheel";
}
export function interactWithFixture(w: Cistern) {
  if (w.done) return null;
  const action = nearAction(w);
  if (action === "wheel") w.opened[w.opened.indexOf(false)] = true;
  if (action === "exit") w.done = true;
  return action;
}
/** Shortest currently walkable route for the fold-out floor plan. */
export function routeTo(w: Cistern, target: Position): Position[] {
  const key = (x: number, z: number) =>
    Math.floor(z) * w.floor.rows[0].length + Math.floor(x);
  const queue: Position[] = [
    { x: Math.floor(w.hero.x) + 0.5, z: Math.floor(w.hero.z) + 0.5 },
  ];
  const previous = new Map<number, number>([[key(queue[0].x, queue[0].z), -1]]);
  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    if (key(current.x, current.z) === key(target.x, target.z)) {
      const path: Position[] = [];
      for (let n = index; n >= 0;) {
        const p = queue[n];
        path.push(p);
        n = previous.get(key(p.x, p.z)) ?? -1;
      }
      return path.reverse();
    }
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = current.x + dx,
        z = current.z + dz,
        id = key(x, z);
      if (solid(w, x, z) || previous.has(id)) continue;
      previous.set(id, index);
      queue.push({ x, z });
    }
  }
  return [];
}
