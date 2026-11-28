import { CIRCUITS, ROAD, type CircuitId } from "./circuit";

type Vertex = [number, number, number];
type Detail = { color: string; points: Vertex[]; light?: number };
type Face = Detail & { details?: Detail[] };
type TrackObject = {
  distance: number;
  center: Vertex;
  radius: number;
  faces: Face[];
};
type Palette = [front: string, side: string, top: string];
const steel: Palette = ["#415863", "#2a414e", "#afbdba"];
const concrete: Palette = ["#a19885", "#8e877a", "#d2c9af"];
const ivory: Palette = ["#e8e1c8", "#beb7a6", "#fff2d3"];
const navy: Palette = ["#23485a", "#193541", "#477582"];
const orange: Palette = ["#db6837", "#af492d", "#f58e47"];
function makeTrackside(id: CircuitId) {
  const { roadAt, length } = CIRCUITS[id];
  const trackside: TrackObject[] = [];

  // Build the scenery in track coordinates once. Each short section follows the slope of the road.
  function station(
    distance: number,
    offset: number,
    height: number,
    radius: number,
  ) {
    function at([x, y, z]: Vertex): Vertex {
      const row = roadAt(distance + z);
      return [row.x + x * row.nx, row.y + y, row.z + x * row.nz];
    }
    const object: TrackObject = {
      distance,
      center: at([offset, height, 0]),
      radius,
      faces: [],
    };
    trackside.push(object);
    function face(color: string, ...points: Vertex[]) {
      const panel: Face = { color, points: points.map(at) };
      object.faces.push(panel);
      return panel;
    }
    function detail(panel: Face, color: string, ...points: Vertex[]) {
      const paint: Detail = { color, points: points.map(at) };
      (panel.details ??= []).push(paint);
      return paint;
    }
    function box(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      colors: Palette,
    ) {
      const x1 = x + w,
        y1 = y + h,
        z1 = z + d;
      const front = face(
        colors[0],
        [x, y, z],
        [x1, y, z],
        [x1, y1, z],
        [x, y1, z],
      );
      face(colors[0], [x1, y, z1], [x, y, z1], [x, y1, z1], [x1, y1, z1]);
      const left = face(
        colors[1],
        [x, y, z1],
        [x, y, z],
        [x, y1, z],
        [x, y1, z1],
      );
      face(colors[1], [x1, y, z], [x1, y, z1], [x1, y1, z1], [x1, y1, z]);
      face(colors[2], [x, y1, z], [x1, y1, z], [x1, y1, z1], [x, y1, z1]);
      return { front, left };
    }
    function lamp(panel: Face, x: number, y: number, z: number, index: number) {
      const points: Vertex[] = [
        [x - 0.15, y - 0.14, z],
        [x + 0.15, y - 0.14, z],
        [x + 0.15, y + 0.14, z],
        [x - 0.15, y + 0.14, z],
      ];
      detail(panel, "#39454b", ...points).light = index;
    }
    return { face, box, lamp, detail };
  }

  function gantry() {
    const { box, detail } = station(0, 0, 3.2, 13);
    for (const x of [-ROAD - 2.5, ROAD + 2.5]) {
      box(x - 0.52, 0, -0.65, 1.04, 0.52, 1.3, concrete);
      box(x - 0.25, 0.52, -0.36, 0.5, 6.2, 0.72, steel);
    }
    const width = ROAD + 2.9;
    const sign = box(-width, 5.65, -0.58, width * 2, 1.05, 1.16, navy);
    box(-width, 6.64, -0.66, width * 2, 0.13, 1.32, ivory);
    for (let i = 0; i < 8; i++) {
      const x = -1.84 + i * 0.46;
      for (let j = 0; j < 2; j++)
        detail(
          sign.front,
          (i + j) % 2 ? "#f5ebd5" : "#172c38",
          [x, 5.72 + j * 0.43, -0.59],
          [x + 0.46, 5.72 + j * 0.43, -0.59],
          [x + 0.46, 6.15 + j * 0.43, -0.59],
          [x, 6.15 + j * 0.43, -0.59],
        );
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const x = side * (5 + j * 0.95);
        detail(
          sign.front,
          "#eb9252",
          [x, 5.86, -0.6],
          [x + side * 0.44, 5.86, -0.6],
          [x + side * 0.82, 6.5, -0.6],
          [x + side * 0.38, 6.5, -0.6],
        );
      }
    }
  }
  gantry();

  // Staggered roof sections run down the outside of the grid. The seats face the racing line.
  const shirts = [
    "#e99a4e",
    "#edce88",
    "#45869a",
    "#c65c45",
    "#599184",
    "#bdd1c0",
  ];
  for (let bay = 0; bay < 5; bay++) {
    const { face, box } = station(23 + bay * 8.6, -15.5, 2, 8);
    for (let row = 0; row < 3; row++) {
      const x = -13.3 - row * 0.96,
        y = 0.84 + row * 0.65;
      box(x - 0.96, 0, -4.23, 0.96, y, 8.46, row % 2 ? steel : navy);
      for (let seat = 0; seat < 7; seat++) {
        const z = -3.61 + seat * 1.1 + 0.14 * ((bay + row) % 2);
        const top = y + 0.44 + ((seat + bay) % 3) * 0.08;
        face(
          shirts[(seat * 5 + row + bay) % shirts.length],
          [x - 0.28, y, z - 0.26],
          [x - 0.28, y, z + 0.26],
          [x - 0.38, top, z + 0.19],
          [x - 0.38, top, z - 0.19],
        );
        face(
          "#71574c",
          [x - 0.39, top, z - 0.12],
          [x - 0.39, top, z + 0.12],
          [x - 0.42, top + 0.18, z + 0.12],
          [x - 0.42, top + 0.18, z - 0.12],
        );
      }
    }
    box(-16.4, 0, 3.5, 0.24, 4.37, 0.24, steel);
    box(-16.4, 4.32, -4.32, 3.96, 0.18, 8.64, ivory);
    box(-12.48, 4.21, -4.32, 0.13, 0.26, 8.64, orange);
  }

  for (let bay = 0; bay < 6; bay++) {
    const { box, detail } = station(9 + bay * 12, 16, 1.8, 9);
    box(ROAD + 3.85, 0, -5.98, 0.45, 0.92, 11.96, concrete);
    box(ROAD + 3.81, 0.84, -5.98, 0.52, 0.16, 11.96, ivory);
    const garage = box(15.1, 0, -5.85, 5.2, 2.7, 11.7, navy);
    box(14.52, 2.68, -5.96, 5.92, 0.22, 11.92, ivory);
    for (const z of [-3.9, 0, 3.9]) {
      function shutter(y: number, h: number, color: string) {
        detail(
          garage.left,
          color,
          [15.08, y, z - 1.65],
          [15.08, y, z + 1.65],
          [15.08, y + h, z + 1.65],
          [15.08, y + h, z - 1.65],
        );
      }
      shutter(0.14, 1.95, "#40606b");
      shutter(2.1, 0.28, "#e68045");
      for (const y of [0.5, 0.88, 1.26, 1.64]) shutter(y, 0.075, "#76919a");
    }
  }

  const starter = station(37, ROAD + 1, 3.6, 6.2);
  starter.box(ROAD + 2.65, 0, -0.32, 0.4, 5.46, 0.64, steel);
  starter.box(1.66, 5.28, -0.32, ROAD + 1.4, 0.28, 0.64, steel);
  const lampPanel = starter.box(1.88, 4.4, -0.28, 2.45, 0.89, 0.58, navy);
  for (let i = 0; i < 5; i++)
    starter.lamp(lampPanel.front, 2.15 + 0.48 * i, 4.87, -0.3, i);

  // Paired distance boards mark the approach to the three tightest corner complexes.
  const digits: Record<string, string[]> = {
    "1": ["010", "110", "010", "010", "111"],
    "5": ["111", "100", "111", "001", "111"],
    "0": ["111", "101", "101", "101", "111"],
  };
  function board(distance: number, side: number, metres: number) {
    const x = side * (ROAD + 2.45);
    const { detail, box } = station(distance, x, 1.5, 2.25);
    box(x - 0.07, 0, -0.09, 0.14, 1.72, 0.18, steel);
    const panel = box(x - 1.07, 1.28, -0.11, 2.14, 1.26, 0.19, ivory);
    detail(
      panel.front,
      "#b74d34",
      [x - 1.07, 1.28, -0.12],
      [x + 1.07, 1.28, -0.12],
      [x + 1.07, 1.44, -0.12],
      [x - 1.07, 1.44, -0.12],
    );
    const label = String(metres),
      size = 0.157,
      left = x - ((label.length * 4 - 1) * size) / 2;
    for (let i = 0; i < label.length; i++) {
      digits[label[i]].forEach((line, row) => {
        for (let col = 0; col < 3; col++) {
          if (line[col] !== "1") continue;
          const a = left + (i * 4 + col) * size,
            b = 2.38 - row * size;
          detail(
            panel.front,
            "#203844",
            [a, b, -0.123],
            [a + size, b, -0.123],
            [a + size, b - size, -0.123],
            [a, b - size, -0.123],
          );
        }
      });
    }
  }
  for (const [corner, side] of [
    [id === "fener" ? 334 : length * 0.31, -1],
    [id === "fener" ? 533 : length * 0.58, -1],
    [id === "fener" ? 778 : length * 0.83, 1],
  ]) {
    board(corner - 100, side, 100);
    board(corner - 50, side, 50);
  }

  for (const fraction of [0.14, 0.38, 0.71, 0.87]) {
    const { box, face } = station(length * fraction, 0, 4, 25);
    if (id === "kemer") {
      // Stone viaduct with a large central span over the road.
      for (const side of [-1, 1]) {
        const x = side * (ROAD + 3);
        box(x - 1.3, 0, -1.8, 2.6, 8, 3.6, concrete);
        box(x - 1.6, 7.7, -1.92, 3.2, 0.45, 3.84, ivory);
        face(
          "#bba985",
          [x, 5, -1.77],
          [x, 8.7, -1.77],
          [x - side * 5, 8.7, -1.77],
          [x - side * 3.2, 8.1, -1.77],
          [x - side * 1.5, 7, -1.77],
        );
      }
      box(-19, 8.65, -1.79, 38, 1.45, 3.58, concrete);
      box(-19, 10.1, -1.85, 38, 0.33, 3.7, ivory);
    } else if (id === "tuz") {
      for (const side of [-1, 1]) {
        const x = side * (ROAD + 9);
        box(x, 0.1, -1, 0.65, 11, 0.65, ivory);
        const z = -0.38,
          h = 11.4;
        for (let i = 0; i < 3; i++) {
          const a = (i * 2 * Math.PI) / 3 + fraction * 10;
          face(
            "#f3eddb",
            [x, h, z],
            [x + Math.cos(a) * 5, h + Math.sin(a) * 5, z],
            [
              x + Math.cos(a) * 2.9 - Math.sin(a) * 0.58,
              h + Math.sin(a) * 2.9 + Math.cos(a) * 0.58,
              z,
            ],
          );
        }
      }
    }
  }
  return trackside;
}
const sceneryByTrack = new Map<CircuitId, TrackObject[]>();
export type TrackPixel = { x: number; y: number; depth: number };
type Project = (x: number, y: number, z: number) => TrackPixel;
type SceneItem = { depth: number; draw: () => void };
export function addTrackside(
  objects: SceneItem[],
  distance: number,
  lights: number,
  time: number,
  focal: number,
  width: number,
  project: Project,
  paint: (color: string, points: TrackPixel[]) => void,
  id: CircuitId,
) {
  const LENGTH = CIRCUITS[id].length;
  let trackside = sceneryByTrack.get(id);
  if (!trackside) {
    trackside = makeTrackside(id);
    sceneryByTrack.set(id, trackside);
  }
  const lapDistance = distance % LENGTH;
  for (const item of trackside) {
    const gap = (item.distance - lapDistance + LENGTH) % LENGTH;
    if (gap > 163 && gap < LENGTH - 20) continue;
    const center = project(...item.center);
    if (center.depth < -item.radius || center.depth > 180) continue;
    const radius =
      (item.radius * focal) / Math.max(1, center.depth - item.radius);
    if (center.x < -radius || center.x > width + radius) continue;
    objects.push({
      depth: center.depth,
      draw() {
        const faces = item.faces.map((face) => {
          const points = face.points.map((v) => project(...v));
          const depth =
            points.reduce((sum, p) => sum + p.depth, 0) / points.length;
          return { points, depth, face };
        });
        faces.sort((a, b) => b.depth - a.depth);
        for (const { face, points } of faces) {
          paint(face.color, points);
          // Paint the markings with their own panel so a broad face cannot hide half a digit.
          if (!face.details) continue;
          const [a, b, c] = points;
          if (
            points.every((p) => p.depth > 0.25) &&
            (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) >= 0
          )
            continue;
          for (const ink of face.details) {
            let color = ink.color;
            if (ink.light !== undefined) {
              if (lights > 0 && ink.light <= (2.4 - lights) * 2.4)
                color = "#f36543";
              else if (lights <= 0 && time < 3) color = "#65dfa1";
            }
            paint(
              color,
              ink.points.map((v) => project(...v)),
            );
          }
        }
      },
    });
  }
}
