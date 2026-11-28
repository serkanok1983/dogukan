import { disk, polygon, type Face, type Mesh } from "./geometry";
import { routeActionAt, type RouteAction, type StoryMark } from "./story";

const moon = "#f9eac1";
const mint = "#89efd1";
const amber = "#ffda85";

export function cue(
  mesh: Mesh,
  face: Face,
  action: RouteAction,
  color: string,
) {
  if (action === "step") {
    const toe: Face = (x, y) => face(x * 0.56 + 0.11, y * 0.74 + 0.22),
      heel: Face = (x, y) => face(x * 0.45 - 0.08, y * 0.33 - 0.52);
    disk(mesh, toe, 0.72, color, 8);
    disk(mesh, heel, 0.64, color, 7);
  } else {
    polygon(
      mesh,
      [
        face(-0.45, -0.26),
        face(0.46, -0.26),
        face(0.49, 0.28),
        face(-0.42, 0.28),
      ],
      color,
    );
    for (let i = 0; i < 3; i++) {
      const x = -0.42 + i * 0.32;
      polygon(
        mesh,
        [
          face(x, 0.19),
          face(x + 0.26, 0.19),
          face(x + 0.26, 0.54),
          face(x, 0.54),
        ],
        color,
      );
    }
    polygon(
      mesh,
      [
        face(-0.68, 0.2),
        face(-0.4, 0.12),
        face(-0.28, -0.16),
        face(-0.53, -0.24),
      ],
      color,
    );
    polygon(
      mesh,
      [
        face(-0.3, -0.43),
        face(0.35, -0.43),
        face(0.35, -0.27),
        face(-0.3, -0.27),
      ],
      color,
    );
  }
}

export function routeArrow(
  mesh: Mesh,
  face: Face,
  symbol: StoryMark["symbol"],
  hex: string,
) {
  const p = (u: number, v: number) => {
    if (symbol === "forward") return face(-v, u);
    if (symbol === "back") return face(v, -u);
    return face(symbol === "left" ? -u : u, v);
  };
  polygon(
    mesh,
    [p(-0.42, -0.07), p(0.09, -0.07), p(0.09, 0.07), p(-0.42, 0.07)],
    hex,
  );
  polygon(mesh, [p(0.045, -0.19), p(0.42, 0), p(0.045, 0.19)], hex);
}

export function inset(face: Face, x: number, y: number, scale: number): Face {
  return (u, v) => face(x + u * scale, y + v * scale);
}

export function stationPlate(
  mesh: Mesh,
  face: Face,
  mark: StoryMark,
  filled: number,
  done: boolean,
  outwardZ = -1,
) {
  const route = mark.route!;
  const active = filled > 0 && !done;
  const vertical = mark.symbol === "forward" || mark.symbol === "back";
  routeArrow(
    mesh,
    inset(face, 0, vertical ? 0.225 : 0.2, vertical ? 0.7 : 1.1),
    mark.symbol,
    done ? mint : moon,
  );
  for (let i = 0; i < route.count; i++) {
    const x = (i - (route.count - 1) / 2) * 0.35;
    const token = inset(face, x, -0.2, 1);
    // One token per action, read from left to right. The current token only lights after a first input.
    const action = routeActionAt(route, i);
    const lit = i < filled || done;
    const border = lit ? mint : active && i === filled ? amber : "#b6bbad";
    disk(mesh, token, 0.157, border, action === "step" ? 12 : 8);
    const middle: Face = (a, b) => {
      const p = token(a, b);
      return [p[0], p[1] + 0.004, p[2] + outwardZ * 0.008];
    };
    disk(
      mesh,
      middle,
      0.122,
      lit ? "#438978" : "#455366",
      action === "step" ? 12 : 8,
    );
    const imprint: Face = (a, b) => {
      const p = middle(a * 0.136, b * 0.136);
      return [p[0], p[1] + 0.003, p[2] + outwardZ * 0.008];
    };
    cue(mesh, imprint, action, lit ? "#c3fae3" : moon);
  }
}
