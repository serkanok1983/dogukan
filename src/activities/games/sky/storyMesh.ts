import {
  stingray,
  kingfisher,
  harborSeal,
  deliveryStation,
  deliverySignals,
  deliveryLandmark,
  isDeliveryVoyage,
} from "./deliveryMesh";
import {
  fieldMouse,
  hare,
  stork,
  isPostVoyage,
  postStation,
  mailLandmark,
  mailSignals,
} from "./postMesh";
import {
  crab,
  pearlDiverKit,
  puffin,
  tideStation,
  isTideVoyage,
  shoreSignals,
  shoreLandmark,
} from "./tideMesh";
import {
  firefly,
  treeFrog,
  bat,
  nightStation,
  nightLandmark,
  nightSignals,
  isNightVoyage,
} from "./nightMesh";
import {
  heron,
  deltaMooring,
  firstBed,
  beaver,
  bee,
  routeStation,
  seedLandmark,
  seedSignals,
} from "./seedMesh";
import {
  buoy,
  drum,
  goat,
  polarFox,
  starGong,
  turtle,
  voyageLandmark,
  voyageSignals,
} from "./voyageMesh";
import {
  beam,
  box,
  disk,
  oval,
  type Face,
  loft,
  patch,
  polygon,
  prism,
  ring,
  type Mesh,
  type Point,
} from "./geometry";
import { isStoryMarkReady, type IslandStory, type StoryMark } from "./story";
import type { SkyWorld, Stage, Vec3 } from "./world";

const TAU = Math.PI * 2;
const ferry = { x: 10, z: 50 };
const ink = "#283442";
const ivory = "#fff0c0";

function owl(mesh: Mesh, t: number, waving: boolean) {
  const bob = 0.022 * Math.sin(t * 2.3);
  for (const side of [-1, 1]) {
    box(mesh, side * 0.22, 0.06, 0.06, 0.25, 0.14, 0.39, "#e0aa50");
  }
  oval(mesh, 0, 0.74 + bob, 0, 0.57, 0.6, 0.39, "#915a43");
  oval(mesh, 0, 0.68 + bob, 0.24, 0.34, 0.38, 0.17, "#f2cc88");
  oval(mesh, 0, 1.35 + bob, 0, 0.62, 0.45, 0.37, "#a66b47");
  for (const side of [-1, 1]) {
    const x = side * 0.26;
    polygon(
      mesh,
      [
        [side * 0.34, 1.61 + bob, 0.07],
        [side * 0.6, 1.87 + bob, 0.02],
        [side * 0.51, 1.51 + bob, 0.18],
      ],
      "#805240",
    );
    oval(mesh, x, 1.4 + bob, 0.28, 0.27, 0.25, 0.15, ivory);
    oval(mesh, x, 1.41 + bob, 0.408, 0.105, 0.115, 0.055, ink);
    box(mesh, x - 0.023, 1.44 + bob, 0.455, 0.046, 0.04, 0.018, "#ffffff");
    const tip = side * ((waving ? 0.9 : 0.63) + 0.09 * Math.sin(t * 2));
    loft(
      mesh,
      ring(
        tip,
        (waving ? 1.14 + 0.23 * Math.sin(t * 3.4) : 0.46) + bob,
        -0.09,
        0.045,
        0.08,
        5,
      ),
      ring(side * 0.48, 1.04 + bob, 0, 0.18, 0.29, 5),
      "#745047",
      "#ac794f",
    );
    for (let i = 0; i < 2; i++)
      polygon(
        mesh,
        [
          [x - 0.06, 0.8 - 0.13 * i + bob, 0.38],
          [x + 0.06, 0.8 - 0.13 * i + bob, 0.38],
          [x, 0.72 - 0.13 * i + bob, 0.4],
        ],
        "#a8784f",
      );
  }
  polygon(
    mesh,
    [
      [-0.12, 1.33 + bob, 0.4],
      [0.12, 1.33 + bob, 0.4],
      [0, 1.12 + bob, 0.52],
    ],
    "#e9a13d",
  );
}

function mole(mesh: Mesh, t: number, waving: boolean) {
  const bob = 0.016 * Math.sin(t * 2.2);
  for (const side of [-1, 1]) {
    oval(mesh, side * 0.31, 0.13, 0.06, 0.25, 0.13, 0.29, "#655666");
  }
  oval(mesh, 0, 0.63 + bob, 0, 0.57, 0.53, 0.41, "#5e5263");
  oval(mesh, 0, 0.53 + bob, 0.26, 0.36, 0.3, 0.19, "#a78d95");
  oval(mesh, 0, 1.07 + bob, 0.02, 0.47, 0.37, 0.35, "#6f6072");
  for (const side of [-1, 1]) {
    const sway =
      waving && side > 0
        ? 0.51 + 0.12 * Math.sin(t * 3.5)
        : side * 0.045 * Math.sin(t * 2.1);
    if (waving && side > 0)
      beam(
        mesh,
        [side * 0.41, 0.67, 0.07],
        [side * 0.58, 0.55 + sway, 0.15],
        0.2,
        "#675767",
      );
    oval(mesh, side * 0.58, 0.56 + sway, 0.16, 0.23, 0.2, 0.23, "#cda6a2");
    for (let i = 0; i < 3; i++)
      beam(
        mesh,
        [side * (0.43 + i * 0.1), 0.53 + sway, 0.3],
        [side * (0.44 + i * 0.1), 0.44 + sway, 0.45],
        0.055,
        ivory,
      );
    oval(mesh, side * 0.26, 1.16 + bob, 0.31, 0.07, 0.068, 0.046, ink);
  }
  oval(mesh, 0, 1.02 + bob, 0.35, 0.25, 0.15, 0.22, "#d99c93");
  oval(mesh, 0, 1.04 + bob, 0.53, 0.11, 0.075, 0.06, "#bb7576");
  prism(mesh, 0, 1.3 + bob, 0, 0.55, 0.075, 0.56, "#ffbe59", 10);
  prism(mesh, 0, 1.36 + bob, 0, 0.47, 0.2, 0.34, "#d9983d", 10);
  box(mesh, 0, 1.36 + bob, 0.414, 0.29, 0.23, 0.14, ink);
  box(mesh, 0, 1.4 + bob, 0.49, 0.2, 0.15, 0.05, "#fff1ab");
}

function otter(mesh: Mesh, t: number, waving: boolean, diver = false) {
  const bob = 0.017 * Math.sin(t * 2.1);
  const tail: Point = [0.35 + 0.13 * Math.sin(t * 1.65), 0.26, -0.98];
  beam(mesh, [0, 0.35, -0.18], [0.08, 0.18, -0.58], 0.32, "#765045");
  beam(mesh, [0.08, 0.18, -0.58], tail, 0.2, "#865a49");
  for (const side of [-1, 1])
    oval(mesh, side * 0.23, 0.13, 0.08, 0.17, 0.13, 0.31, "#694b44");
  oval(mesh, 0, 0.65 + bob, 0, 0.36, 0.53, 0.31, "#976545");
  oval(mesh, 0, 0.62 + bob, 0.19, 0.24, 0.34, 0.15, "#d4ab80");
  for (const side of [-1, 1]) {
    if (waving && side < 0) {
      const paw: Point = [-0.55 + 0.08 * Math.sin(t * 3.2), 1.21 + bob, 0.12];
      beam(mesh, [-0.27, 0.8 + bob, 0.03], paw, 0.16, "#855944");
      oval(mesh, ...paw, 0.12, 0.12, 0.12, "#986849");
    } else
      oval(mesh, side * 0.32, 0.79 + bob, 0.06, 0.12, 0.23, 0.13, "#855944");
    oval(mesh, side * 0.33, 1.36 + bob, -0.02, 0.13, 0.125, 0.11, "#805541");
  }
  oval(mesh, 0, 1.22 + bob, 0, 0.43, 0.34, 0.32, "#986849");
  for (const side of [-1, 1]) {
    oval(mesh, side * 0.15, 1.15 + bob, 0.266, 0.17, 0.12, 0.13, "#ecd0a4");
    oval(mesh, side * 0.2, 1.32 + bob, 0.263, 0.058, 0.064, 0.041, ink);
    for (const dy of [-0.04, 0.04])
      beam(
        mesh,
        [side * 0.2, 1.15 + bob, 0.36],
        [side * 0.49, 1.15 + dy + bob, 0.32],
        0.018,
        ivory,
      );
  }
  oval(mesh, 0, 1.21 + bob, 0.388, 0.105, 0.065, 0.061, ink);
  if (diver) {
    pearlDiverKit(mesh, bob);
    return;
  }
  prism(mesh, 0, 0.94 + bob, 0, 0.36, 0.105, 0.33, "#4ababe", 8);
  polygon(
    mesh,
    [
      [-0.2, 0.98 + bob, 0.28],
      [0.13, 0.98 + bob, 0.32],
      [0.02, 0.69 + bob, 0.34],
    ],
    "#68d9d0",
  );
  prism(mesh, 0, 1.48 + bob, -0.02, 0.32, 0.07, 0.35, "#364c6b", 8);
  prism(mesh, 0, 1.54 + bob, -0.05, 0.35, 0.1, 0.26, "#efe2b9", 8);
}

function albatross(mesh: Mesh, t: number) {
  const rise = 0.06 * Math.sin(t * 2.3);
  oval(mesh, 0, 0.95 + rise, 0, 0.37, 0.47, 0.36, "#f6edcf");
  oval(mesh, 0, 1.46 + rise, 0.12, 0.31, 0.29, 0.29, "#fff5d8");
  box(mesh, 0, 1.35 + rise, 0.43, 0.16, 0.12, 0.43, "#dda15f");
  for (const side of [-1, 1]) {
    oval(mesh, side * 0.22, 1.49 + rise, 0.32, 0.044, 0.05, 0.035, "#334750");
    const tip: Point = [
      side * 1.25,
      0.89 + rise + 0.18 * Math.sin(2 * t),
      -0.16,
    ];
    polygon(
      mesh,
      [
        [side * 0.19, 1.24 + rise, -0.12],
        tip,
        [side * 0.93, 0.84 + rise, 0.11],
        [side * 0.27, 0.83 + rise, 0.16],
      ],
      "#728188",
    );
    polygon(
      mesh,
      [tip, [side * 0.88, 0.9 + rise, -0.12], [side * 0.93, 0.84 + rise, 0.11]],
      "#3b5158",
    );
    box(mesh, side * 0.18, 0.39, -0.01, 0.18, 0.09, 0.28, "#d1975c");
  }
}

function friend(
  mesh: Mesh,
  name: IslandStory["friend"],
  { x, y, z }: Vec3,
  player: Vec3,
  time: number,
  waving = false,
) {
  const bearing = Math.atan2(player.x - x, player.z - z);
  const yaw = Math.atan2(
    0.52 * Math.sin(bearing),
    0.52 * Math.cos(bearing) - 0.66,
  );
  patch(mesh, x, y + 0.026, z, 0.61, 0.41, "#54656a", 8);
  const start = mesh.length;
  if (name === "pera") owl(mesh, time, waving);
  else if (name === "tikir") mole(mesh, time, waving);
  else if (name === "kopuk") otter(mesh, time, waving);
  else if (name === "lila") turtle(mesh, time);
  else if (name === "gumbur") goat(mesh, time);
  else if (name === "poyraz") polarFox(mesh, time);
  else if (name === "mavi") heron(mesh, time);
  else if (name === "talas") beaver(mesh, time);
  else if (name === "polen") bee(mesh, time);
  else if (name === "kivil") firefly(mesh, time);
  else if (name === "damla") treeFrog(mesh, time);
  else if (name === "hilal") bat(mesh, time);
  else if (name === "kiskac") crab(mesh, time);
  else if (name === "inci") otter(mesh, time, waving, true);
  else if (name === "yel") puffin(mesh, time);
  else if (name === "puskul") fieldMouse(mesh, time);
  else if (name === "seksek") hare(mesh, time);
  else if (name === "zarf") stork(mesh, time);
  else if (name === "ipek") stingray(mesh, time);
  else if (name === "cise") kingfisher(mesh, time);
  else if (name === "cakil") harborSeal(mesh, time);
  else if (name === "pupa") albatross(mesh, time);
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  for (let i = start; i < mesh.length; i += 6) {
    const px = mesh[i],
      pz = mesh[i + 2];
    mesh[i] = x + px * c + pz * s;
    mesh[i + 1] += y;
    mesh[i + 2] = z + pz * c - px * s;
  }
}

function seal(
  mesh: Mesh,
  face: Face,
  symbol: "moon" | "sun",
  radius: number,
  color: string,
) {
  if (symbol === "sun") {
    disk(mesh, face, radius * 0.52, color);
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      polygon(
        mesh,
        [
          face(
            radius * 0.61 * Math.cos(a - 0.21),
            radius * 0.61 * Math.sin(a - 0.21),
          ),
          face(radius * Math.cos(a), radius * Math.sin(a)),
          face(
            radius * 0.61 * Math.cos(a + 0.21),
            radius * 0.61 * Math.sin(a + 0.21),
          ),
        ],
        color,
      );
    }
    return;
  }
  // Tessellate the crescent between two circular arcs sharing both endpoints.
  const tipX = 0.42,
    tipY = Math.sqrt(1 - tipX * tipX),
    offset = 0.56;
  const innerR = Math.hypot(tipX - offset, tipY);
  const outerA = Math.atan2(tipY, tipX),
    innerA = Math.atan2(tipY, tipX - offset);
  const edge = (i: number, inner: boolean) => {
    const begin = inner ? innerA : outerA,
      a = begin + ((TAU - 2 * begin) * i) / 14,
      r = inner ? innerR : 1;
    return face(
      radius * ((inner ? offset : 0) + r * Math.cos(a)),
      radius * r * Math.sin(a),
    );
  };
  for (let i = 0; i < 14; i++)
    polygon(
      mesh,
      [edge(i, false), edge(i + 1, false), edge(i + 1, true), edge(i, true)],
      color,
    );
}

function vanes(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  radius: number,
  spin: number,
  blade: string,
  trim: string,
) {
  for (let i = 0; i < 4; i++) {
    const a = spin + i * Math.PI * 0.5,
      s = Math.sin(a) * radius,
      c = Math.cos(a) * radius;
    const v = (r: number, w: number): Point => [
      x + c * r - s * w,
      y + s * r + c * w,
      z,
    ];
    beam(mesh, v(0, 0), v(0.99, 0), 0.05 * radius, "#754e39");
    polygon(
      mesh,
      [v(0.22, 0.02), v(0.88, 0.02), v(1, 0.35), v(0.44, 0.23)],
      blade,
    );
    polygon(
      mesh,
      [v(0.73, 0.02), v(0.84, 0.02), v(0.94, 0.33), v(0.83, 0.3)],
      trim,
    );
  }
  box(
    mesh,
    x,
    y - 0.09 * radius,
    z - 0.05 * radius,
    0.19 * radius,
    0.18 * radius,
    0.13 * radius,
    trim,
  );
}

function markBase(mesh: Mesh, mark: StoryMark, done: boolean, ready: boolean) {
  const { x, y, z } = mark;
  const radius = mark.symbol === "moon" || mark.symbol === "sun" ? 0.93 : 0.65;
  prism(mesh, x, y + 0.028, z, radius, 0.09, radius, "#374d5c", 10);
  prism(
    mesh,
    x,
    y + 0.115,
    z,
    radius,
    0.047,
    radius * 0.94,
    done ? "#67dcd0" : ready ? "#ffe48f" : "#7f8e9c",
    10,
  );
  prism(
    mesh,
    x,
    y + 0.158,
    z,
    radius * 0.81,
    0.035,
    radius * 0.8,
    done ? "#3b8d85" : "#536572",
    10,
  );
}

function instrument(
  mesh: Mesh,
  mark: StoryMark,
  who: IslandStory["friend"],
  biome: Stage["biome"],
  routeCount: number,
  index: number,
  done: boolean,
  ready: boolean,
  time: number,
) {
  const { x, y, z, symbol } = mark;
  const night = isNightVoyage(biome),
    coast = isTideVoyage(biome),
    mail = isPostVoyage(biome),
    delivery = isDeliveryVoyage(biome) || biome === "vane";
  markBase(
    mesh,
    mark,
    done,
    ready && ((!night && !coast && !mail && !delivery) || routeCount > 0),
  );
  if (mark.route && (night || coast || mail || delivery)) {
    const completed = done ? mark.route.count : ready ? routeCount : 0;
    if (delivery) deliveryStation(mesh, mark, biome, completed, done, time);
    else if (mail) postStation(mesh, mark, biome, completed, done, time, index);
    else
      (coast ? tideStation : nightStation)(
        mesh,
        mark,
        biome,
        completed,
        done,
        time,
      );
  } else if (mark.route) {
    routeStation(
      mesh,
      mark,
      biome,
      done,
      ready,
      done ? mark.route.count : ready ? routeCount : 0,
      time,
    );
  } else if (who === "lila" && (symbol === "left" || symbol === "right")) {
    buoy(mesh, mark, symbol, done, ready, time);
  } else if (symbol === "one" || symbol === "two" || symbol === "three") {
    drum(mesh, mark, symbol, done, ready);
  } else if (symbol === "star") {
    starGong(mesh, mark, done, ready, time);
  } else if (symbol === "left" || symbol === "right") {
    prism(mesh, x, y + 0.18, z, 0.16, 0.97, 0.11, "#8d6c47", 7);
    vanes(
      mesh,
      x,
      y + 1.45,
      z - 0.06,
      0.78,
      done ? time * 1.9 : 0.6,
      done ? "#76ded0" : ready ? ivory : "#b9ad8f",
      done ? "#278d86" : "#deab54",
    );
    const signY = y + 0.57,
      signZ = z - 0.17,
      direction = symbol === "left" ? -1 : 1;
    box(mesh, x, signY - 0.19, z - 0.09, 0.85, 0.39, 0.12, "#415965");
    const sign: Face = (u, v) => [x + u * direction, signY + v, signZ];
    polygon(
      mesh,
      [
        sign(-0.29, -0.05),
        sign(0.09, -0.05),
        sign(0.09, 0.05),
        sign(-0.29, 0.05),
      ],
      ivory,
    );
    polygon(mesh, [sign(0.04, -0.14), sign(0.28, 0), sign(0.04, 0.14)], ivory);
  } else if (symbol === "bell") {
    const r = [0.48, 0.4, 0.32][index] ?? 0.4;
    const metal = done
      ? "#8addd0"
      : (["#d9935d", "#e6bc69", "#c9b6e9"][index] ?? ivory);
    for (const side of [-1, 1])
      beam(
        mesh,
        [x + side * 0.68, y + 0.12, z + 0.12],
        [x + side * 0.61, y + 1.85, z + 0.12],
        0.14,
        "#554b65",
      );
    box(mesh, x, y + 1.78, z + 0.12, 1.53, 0.15, 0.22, "#867495");
    const top = y + 1.72,
      h = r * 1.45;
    beam(mesh, [x, top + 0.08, z + 0.12], [x, top - 0.19, z], 0.066, "#6d6168");
    prism(mesh, x, top - 0.18 - h, z, r, h * 0.32, r * 0.69, metal, 10);
    prism(
      mesh,
      x,
      top - 0.18 - h * 0.68,
      z,
      r * 0.69,
      h * 0.68,
      r * 0.49,
      metal,
      10,
    );
    prism(
      mesh,
      x,
      top - 0.22 - h,
      z,
      r * 1.04,
      0.075,
      r,
      done ? "#b4efe0" : ivory,
      10,
    );
    const sway = done ? Math.sin(time * 2.1 + index) * 0.08 : 0;
    beam(
      mesh,
      [x, top - 0.16 - h, z],
      [x + sway, top - 0.32 - h, z],
      0.065,
      "#493e55",
    );
    oval(mesh, x + sway, top - 0.32 - h, z, 0.09, 0.09, 0.09, metal);
  } else if (symbol === "moon" || symbol === "sun") {
    // A low, angled ship's dial can be walked onto and read from the approach.
    const plate: Face = (u, v) => [x + u, y + 0.39 + v * 0.53, z + v * 0.85];
    disk(mesh, plate, 0.78, done ? "#43877f" : ready ? "#c8a465" : "#7c8191");
    const inset: Face = (u, v) => [x + u, y + 0.411 + v * 0.53, z + v * 0.85];
    disk(mesh, inset, 0.67, done ? "#27635e" : "#273c56");
    const glyph: Face = (u, v) => [x + u, y + 0.426 + v * 0.53, z + v * 0.85];
    seal(
      mesh,
      glyph,
      symbol,
      0.51,
      done ? "#b5f5d8" : ready ? "#ffe7a0" : "#b2bac5",
    );
  }
  if (done) {
    // A physical tick is visible even where lit and unlit metal have similar values.
    const cy = y + 0.22,
      cz = z - 0.44;
    beam(
      mesh,
      [x - 0.16, cy + 0.02, cz],
      [x - 0.04, cy + 0.02, cz - 0.12],
      0.068,
      "#cdffe5",
    );
    beam(
      mesh,
      [x - 0.04, cy + 0.02, cz - 0.12],
      [x + 0.18, cy + 0.02, cz + 0.12],
      0.068,
      "#cdffe5",
    );
  }
}

export function storyCharactersAndMarks(
  mesh: Mesh,
  world: SkyWorld,
  time: number,
  finaleElapsed = 30,
) {
  const story = world.stage.story;
  if (!story) return;
  const active = world.storyDone.filter(Boolean).length;
  if (story.friend === "kopuk" && active === story.marks.length) {
    const { x, y, z } = world.stage.beacon;
    friend(
      mesh,
      "pera",
      { x: x - 2.65, y, z: z + 0.73 },
      world.player,
      time,
      true,
    );
    friend(
      mesh,
      "tikir",
      { x: x + 3.6, y, z: z + 0.13 },
      world.player,
      time + 0.75,
      true,
    );
    friend(
      mesh,
      "kopuk",
      { x: x + 1.93, y, z: z - 0.85 },
      world.player,
      time + 1.43,
      true,
    );
  } else if (active === story.marks.length && story.friend === "mavi") {
    const p = deltaMooring(world.stage);
    friend(
      mesh,
      story.friend,
      { x: p.x - 0.47, y: p.y + 0.41, z: p.z + 0.1 },
      world.player,
      time,
    );
  } else if (active === story.marks.length && story.friend === "polen") {
    const p = firstBed(world.stage);
    friend(
      mesh,
      story.friend,
      { x: p.x, y: p.y + 0.93, z: p.z },
      world.player,
      time,
    );
  } else if (
    active === story.marks.length &&
    (isNightVoyage(world.stage.biome) ||
      isTideVoyage(world.stage.biome) ||
      isPostVoyage(world.stage.biome) ||
      isDeliveryVoyage(world.stage.biome))
  ) {
    const { x, y, z } = world.stage.beacon;
    friend(
      mesh,
      story.friend,
      { x: x + (story.friend === "yel" ? 2.5 : -2.5), y, z: z - 0.3 },
      world.player,
      time,
    );
  } else friend(mesh, story.friend, story.friendAt, world.player, time);
  if (world.stage.biome === "vane") {
    const { x, y, z } = world.stage.beacon;
    const progress =
      world.storyDone.filter(Boolean).length / story.marks.length;
    const mastX = x + 3,
      mastZ = z + 1.3;
    prism(mesh, mastX, y, mastZ, 0.13, 5.3, 0.08, "#81725d", 8);
    const flagY = y + 1.12 + 3.8 * progress;
    const end: Point = [
      mastX + 1.7,
      flagY - 0.09 + 0.12 * Math.sin(time * 3.1),
      mastZ + 0.32 * Math.sin(time * 2.6),
    ];
    polygon(
      mesh,
      [
        [mastX, flagY, mastZ],
        end,
        [mastX + 1.34, flagY - 0.48, end[2] * 0.7 + mastZ * 0.3],
        [mastX, flagY - 0.64, mastZ],
      ],
      "#de654c",
    );
  }
  if (isDeliveryVoyage(world.stage.biome)) {
    const { x, y, z } = world.stage.beacon;
    const recipient =
      world.stage.biome === "kelp"
        ? "kiskac"
        : world.stage.biome === "falls"
          ? "inci"
          : "hilal";
    friend(
      mesh,
      recipient,
      { x: x + 2.3, y, z: z + 0.46 },
      world.player,
      time + 0.6,
      active === story.marks.length,
    );
  }
  story.marks.forEach((mark, i) =>
    instrument(
      mesh,
      mark,
      story.friend,
      world.stage.biome,
      world.routeCount,
      i,
      world.storyDone[i],
      isStoryMarkReady(world, i),
      time,
    ),
  );
  if (story.friend === "pera") {
    vanes(
      mesh,
      9,
      6.8,
      26.5,
      4,
      time * (0.25 * active) + 0.64,
      ivory,
      "#d9a449",
    );
  } else if (story.friend === "tikir") {
    world.storyDone.forEach((on, i) => {
      const x = 1.15 + 1.65 * i;
      prism(
        mesh,
        x,
        6.35,
        46.1,
        0.08,
        0.68,
        0.3,
        on ? "#9ee8f5" : "#736d91",
        5,
      );
    });
  } else if (story.friend === "kopuk") {
    // Each harbor seal powers one cabin window; the engine starts after the last.
    world.storyDone.forEach((on, i) => {
      box(
        mesh,
        ferry.x - 1.4 + i * 0.97,
        1.24,
        ferry.z - 1.16,
        0.72,
        0.52,
        0.06,
        on ? "#ffdf92" : "#455366",
      );
    });
    if (active === story.marks.length) {
      for (let i = 0; i < 4; i++) {
        const progress = (time * 0.26 + i / 4) % 1,
          radius = 0.23 + 0.38 * progress;
        oval(
          mesh,
          ferry.x + 0.9 + progress * 1.6,
          4.5 + 2.3 * progress,
          ferry.z - 0.2,
          radius,
          radius * 0.7,
          radius * 0.75,
          "#c6bad0",
        );
      }
    }
  } else if (isDeliveryVoyage(world.stage.biome))
    deliverySignals(mesh, world, time, finaleElapsed);
  else if (isPostVoyage(world.stage.biome))
    mailSignals(mesh, world, time, finaleElapsed);
  else if (isTideVoyage(world.stage.biome))
    shoreSignals(mesh, world, time, finaleElapsed);
  else if (isNightVoyage(world.stage.biome)) nightSignals(mesh, world, time);
  else if (story.marks[0]?.route) seedSignals(mesh, world, time);
  else voyageSignals(mesh, world, active, time);
}

export function storyLandmark(mesh: Mesh, stage: Stage) {
  if (!stage.story) return;
  if (stage.biome === "wind") {
    loft(
      mesh,
      ring(9, -6, 29, 1.3, 1.6, 7),
      ring(9, 0.7, 29, 4.8, 4.2, 7),
      "#938568",
      "#b0be72",
    );
    prism(mesh, 9, 0.7, 29, 2.12, 6.0, 1.45, "#e1ce9b", 8);
    prism(mesh, 9, 6.7, 29, 1.78, 2.5, 0.2, "#96624c", 8);
    box(mesh, 9.1, 3.4, 27.26, 0.55, 1, 0.28, "#536e6a");
    beam(mesh, [9, 6.8, 29], [9, 6.8, 26.5], 0.32, "#7b6450");
  } else if (stage.biome === "echo") {
    // The pillars frame an open cave mouth off the traversable chain of islands.
    for (const s of [-1, 1]) {
      const x = 3 + s * 5.5;
      loft(
        mesh,
        ring(x, -8, 48, 2.8, 3.4, 6),
        ring(x, 1, 48, 3.7, 3.5, 6),
        "#424a70",
      );
      loft(
        mesh,
        ring(x, 1, 48, 3.7, 3.5, 6),
        ring(x - s * 1.4, 7.3, 48, 2.7, 3, 6),
        "#666187",
        "#8f83a1",
      );
    }
    loft(
      mesh,
      ring(3, 7.2, 48, 5.4, 2.3, 8),
      ring(3.3, 9.4, 48, 5.1, 1.8, 8),
      "#726b99",
      "#9992be",
    );
    for (let i = 0; i < 5; i++) {
      const x = -0.1 + i * 1.5,
        h = [2.5, 1.4, 2.0, 1.2, 2.4][i];
      prism(
        mesh,
        x,
        7.5 - h,
        47,
        0.045,
        h,
        0.55,
        i % 2 ? "#a2a2da" : "#837da6",
        5,
      );
    }
  } else if (stage.biome === "harbor") {
    // The ship floats beyond the docks. Its masts and sails stay above the route.
    const { x, z } = ferry;
    loft(
      mesh,
      ring(x, -2.7, z, 2.8, 1.1, 8),
      ring(x, 0.9, z, 6.6, 2.2, 8),
      "#5e4e57",
      "#b79064",
    );
    loft(
      mesh,
      ring(x, 0.5, z, 6.55, 2.16, 8),
      ring(x, 0.79, z, 6.6, 2.22, 8),
      "#dda756",
    );
    box(mesh, x, 0.91, z - 0.15, 4.2, 1.18, 1.93, "#996c53");
    box(mesh, x, 2.09, z - 0.15, 4.36, 0.18, 2.06, "#45546b");
    prism(mesh, x + 0.9, 2.27, z - 0.2, 0.5, 1.56, 0.48, "#ba7953", 8);
    prism(mesh, x + 0.9, 3.7, z - 0.2, 0.52, 0.31, 0.55, "#49475b", 8);
    for (const [dx, height] of [
      [-1.8, 8.5],
      [2.7, 6.25],
    ]) {
      const mast = x + dx,
        width = height * 0.29;
      beam(mesh, [mast, 0.9, z], [mast, height + 1, z], 0.22, "#c5965d");
      beam(
        mesh,
        [mast - width, height, z],
        [mast + width, height, z],
        0.14,
        "#c5965d",
      );
      const top = height - 0.12,
        bottom = height * 0.52;
      polygon(
        mesh,
        [
          [mast - width, top, z],
          [mast + width, top, z],
          [mast + width * 0.8, bottom + 0.32, z - 0.3],
          [mast, bottom, z - 0.63],
          [mast - width * 0.9, bottom + 0.16, z - 0.3],
        ],
        "#e5c591",
      );
      const face: Face = (u, v) => [
        mast + u,
        (top + bottom) * 0.5 + v,
        z - 0.67,
      ];
      seal(mesh, face, "moon", width * 0.46, "#485775");
      for (const s of [-1, 1])
        beam(
          mesh,
          [mast, height + 0.3, z],
          [mast + s * width * 1.4, 1, z],
          0.047,
          "#aa916c",
        );
    }
  } else if (isDeliveryVoyage(stage.biome)) deliveryLandmark(mesh, stage);
  else if (isPostVoyage(stage.biome)) mailLandmark(mesh, stage);
  else if (isTideVoyage(stage.biome)) shoreLandmark(mesh, stage);
  else if (isNightVoyage(stage.biome)) nightLandmark(mesh, stage);
  else if (stage.story.marks[0]?.route) seedLandmark(mesh, stage);
  else voyageLandmark(mesh, stage);
}
