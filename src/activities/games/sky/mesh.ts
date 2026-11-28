import { isDeliveryVoyage, kelpFronds } from "./deliveryMesh";
import { isTideVoyage } from "./tideMesh";
import { fern } from "./nightMesh";
import { reeds } from "./seedMesh";
import { createTargets, GUARDIAN_RADIUS, type SkyTarget } from "./moves";
import { coralFan } from "./voyageMesh";
import { storyCharactersAndMarks, storyLandmark } from "./storyMesh";
import { healingHeart, protectiveShield } from "./encounterMesh";
import { bear, climbHolds, expeditionTargets } from "./actors";
import {
  box,
  loft,
  patch,
  polygon,
  prism,
  ring,
  type Mesh,
  type Point,
} from "./geometry";
import {
  isCrystalAvailable,
  type Platform,
  type SkyWorld,
  type Stage,
} from "./world";

type Palette = {
  turf: string;
  grass: string;
  tuft: string;
  lip: string;
  stone: string;
  dark: string;
  vein: string;
  leaf: string;
  tip: string;
  flower: string;
  sky: string;
  horizon: string;
  skyStyle?: "dusk" | "stars" | "aurora";
};
export const PALETTE: Record<Stage["biome"], Palette> = {
  kelp: {
    turf: "#98b397",
    grass: "#c6cd9f",
    tuft: "#85a58b",
    lip: "#719887",
    stone: "#849d91",
    dark: "#597b78",
    vein: "#c6b795",
    leaf: "#54886d",
    tip: "#91b887",
    flower: "#e2bb88",
    sky: "#70b0ad",
    horizon: "#d1e1bc",
  },
  falls: {
    turf: "#a9c2c8",
    grass: "#c0d1d0",
    tuft: "#8ca9b7",
    lip: "#879dac",
    stone: "#92a2b8",
    dark: "#627c94",
    vein: "#c1bed0",
    leaf: "#809eac",
    tip: "#b1cbcb",
    flower: "#e8cab4",
    sky: "#829fc4",
    horizon: "#d5d7df",
  },
  vane: {
    turf: "#8dad7e",
    grass: "#a3bc85",
    tuft: "#829c6f",
    lip: "#ad885a",
    stone: "#7b9597",
    dark: "#596f78",
    vein: "#e6b888",
    leaf: "#698e7c",
    tip: "#b8cb99",
    flower: "#d97e5a",
    sky: "#82b6bf",
    horizon: "#ffe2b5",
  },
  phosphor: {
    turf: "#7a969a",
    grass: "#90aaa6",
    tuft: "#6d888e",
    lip: "#5e7683",
    stone: "#718195",
    dark: "#4b627b",
    vein: "#9ba3ab",
    leaf: "#668d8f",
    tip: "#99c3b7",
    flower: "#e7bf91",
    sky: "#364e70",
    horizon: "#a5aec0",
    skyStyle: "stars",
  },
  meadow: {
    turf: "#a9ba7c",
    grass: "#c5ca8a",
    tuft: "#8fa677",
    lip: "#89986c",
    stone: "#ae9c7f",
    dark: "#748675",
    vein: "#cab58c",
    leaf: "#78946a",
    tip: "#b4bd81",
    flower: "#efc88a",
    sky: "#80b9bf",
    horizon: "#eee1b9",
  },
  terraces: {
    turf: "#ada67d",
    grass: "#c5b98a",
    tuft: "#9a9977",
    lip: "#93886e",
    stone: "#a78a75",
    dark: "#786f73",
    vein: "#c8aa8b",
    leaf: "#889278",
    tip: "#b8aa83",
    flower: "#e4c58f",
    sky: "#99a5bb",
    horizon: "#e7c6a5",
  },
  post: {
    turf: "#9eafa2",
    grass: "#b6c1aa",
    tuft: "#899c95",
    lip: "#7d938a",
    stone: "#929494",
    dark: "#677a83",
    vein: "#c0a493",
    leaf: "#698b80",
    tip: "#acc0a5",
    flower: "#dbb58c",
    sky: "#8da6c1",
    horizon: "#f0d0b2",
  },
  tide: {
    turf: "#b5b38f",
    grass: "#cac39a",
    tuft: "#9fa78a",
    lip: "#8b9988",
    stone: "#89948c",
    dark: "#58747a",
    vein: "#bbab8d",
    leaf: "#748b78",
    tip: "#c4b78b",
    flower: "#d8b288",
    sky: "#536f85",
    horizon: "#d1c4ac",
    skyStyle: "stars",
  },
  nacre: {
    turf: "#aba2b7",
    grass: "#beb4c4",
    tuft: "#9994ae",
    lip: "#8c889f",
    stone: "#8d889b",
    dark: "#5d697e",
    vein: "#d4b6bd",
    leaf: "#8489a9",
    tip: "#b7a4b8",
    flower: "#e3c7c5",
    sky: "#5e6b8c",
    horizon: "#c9b9c9",
    skyStyle: "dusk",
  },
  chime: {
    turf: "#a1ab98",
    grass: "#b8bba0",
    tuft: "#89998e",
    lip: "#8c938c",
    stone: "#8d9096",
    dark: "#636f81",
    vein: "#bdab99",
    leaf: "#849282",
    tip: "#bfac90",
    flower: "#dcba8b",
    sky: "#8aa7b8",
    horizon: "#ecd3b4",
  },
  glade: {
    turf: "#74977e",
    grass: "#8fa98b",
    tuft: "#658875",
    lip: "#57796b",
    stone: "#798582",
    dark: "#4a6463",
    vein: "#a6a38a",
    leaf: "#527d65",
    tip: "#759c78",
    flower: "#e3ca86",
    sky: "#334a65",
    horizon: "#aeb9a6",
    skyStyle: "stars",
  },
  dew: {
    turf: "#a0bbac",
    grass: "#bcd0b8",
    tuft: "#87a99f",
    lip: "#819e93",
    stone: "#9aa69b",
    dark: "#6b8388",
    vein: "#c6c4a1",
    leaf: "#699788",
    tip: "#9db78c",
    flower: "#a3d4d7",
    sky: "#83b9cd",
    horizon: "#e1e3c9",
  },
  orrery: {
    turf: "#9994a9",
    grass: "#afa9b9",
    tuft: "#847f97",
    lip: "#7f788e",
    stone: "#888493",
    dark: "#525873",
    vein: "#bb9d8c",
    leaf: "#686e8b",
    tip: "#aaa1ab",
    flower: "#e3c391",
    sky: "#283452",
    horizon: "#a9a2b9",
    skyStyle: "stars",
  },
  delta: {
    turf: "#91b095",
    grass: "#b1c5a0",
    tuft: "#7d9f88",
    lip: "#788e73",
    stone: "#a5977f",
    dark: "#667e75",
    vein: "#c4b48c",
    leaf: "#658667",
    tip: "#bdad76",
    flower: "#e1c88d",
    sky: "#83bebd",
    horizon: "#e8deba",
  },
  yard: {
    turf: "#a69b80",
    grass: "#bfac8d",
    tuft: "#948d7a",
    lip: "#8d806d",
    stone: "#88858a",
    dark: "#626c74",
    vein: "#bea07e",
    leaf: "#788f8e",
    tip: "#cba478",
    flower: "#e7c586",
    sky: "#81a7bd",
    horizon: "#f1d3b1",
  },
  dawn: {
    turf: "#b4ba88",
    grass: "#c8ca98",
    tuft: "#9da77e",
    lip: "#939e74",
    stone: "#bf9983",
    dark: "#8e7d7e",
    vein: "#ddbb98",
    leaf: "#799574",
    tip: "#acbd8c",
    flower: "#e6a5a4",
    sky: "#a99cb8",
    horizon: "#f8d2b0",
  },
  reef: {
    turf: "#a2c3ab",
    grass: "#c4d5b2",
    tuft: "#86afa1",
    lip: "#90aa92",
    stone: "#ab9986",
    dark: "#657f7e",
    vein: "#e1c5a1",
    leaf: "#618f83",
    tip: "#cf937e",
    flower: "#ecad92",
    sky: "#65bcbf",
    horizon: "#f1ddbd",
  },
  basalt: {
    turf: "#83827c",
    grass: "#96908a",
    tuft: "#73736e",
    lip: "#626369",
    stone: "#6a6669",
    dark: "#474d58",
    vein: "#ab8e7e",
    leaf: "#756666",
    tip: "#c3947b",
    flower: "#ffc983",
    sky: "#92838d",
    horizon: "#ebc3a4",
  },
  aurora: {
    skyStyle: "aurora",
    turf: "#b2cacf",
    grass: "#cfddd9",
    tuft: "#9ab8c4",
    lip: "#819cb3",
    stone: "#8599ab",
    dark: "#526684",
    vein: "#aab9d2",
    leaf: "#6c919c",
    tip: "#d2dedc",
    flower: "#bcc9ec",
    sky: "#293858",
    horizon: "#afbec9",
  },
  wind: {
    turf: "#a9b96a",
    grass: "#c4c77a",
    tuft: "#939f55",
    lip: "#8f9655",
    stone: "#b29a72",
    dark: "#777c68",
    vein: "#d1b880",
    leaf: "#637c4c",
    tip: "#d0af67",
    flower: "#ffdb6b",
    sky: "#72baca",
    horizon: "#f6e4b6",
  },
  echo: {
    skyStyle: "dusk",
    turf: "#8287a8",
    grass: "#9a9fc1",
    tuft: "#6f7899",
    lip: "#646b92",
    stone: "#77739b",
    dark: "#454966",
    vein: "#a396bc",
    leaf: "#686690",
    tip: "#acb7cf",
    flower: "#bdcde0",
    sky: "#56648e",
    horizon: "#bab1c8",
  },
  harbor: {
    skyStyle: "stars",
    turf: "#697f89",
    grass: "#839698",
    tuft: "#596d78",
    lip: "#546376",
    stone: "#757e89",
    dark: "#454b62",
    vein: "#a89176",
    leaf: "#536875",
    tip: "#d3ad6a",
    flower: "#ffc673",
    sky: "#26375b",
    horizon: "#b39caa",
  },
  grove: {
    turf: "#77b178",
    grass: "#a6ce82",
    tuft: "#629e68",
    lip: "#608c55",
    stone: "#ab9376",
    dark: "#63716b",
    vein: "#d2af83",
    leaf: "#34846a",
    tip: "#69b288",
    flower: "#ffbd4e",
    sky: "#63b8d0",
    horizon: "#f3e7ca",
  },
  canyon: {
    turf: "#e9ba76",
    grass: "#f3cc90",
    tuft: "#ce9b64",
    lip: "#cd8557",
    stone: "#c87d59",
    dark: "#8c6358",
    vein: "#edb078",
    leaf: "#579477",
    tip: "#9cc894",
    flower: "#f46e40",
    sky: "#86bbcc",
    horizon: "#ffe0af",
  },
  frost: {
    turf: "#d0ebef",
    grass: "#ebf3ef",
    tuft: "#9acbd3",
    lip: "#92c5cb",
    stone: "#8299ad",
    dark: "#596e89",
    vein: "#b6cdda",
    leaf: "#568e9d",
    tip: "#c4e4df",
    flower: "#ffb655",
    sky: "#82a7d4",
    horizon: "#edf0db",
  },
};

function scatter(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function pine(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  h: number,
  p: Palette,
  yaw: number,
) {
  patch(
    mesh,
    x + h * 0.075,
    y + 0.016,
    z + h * 0.04,
    h * 0.25,
    h * 0.2,
    p.tuft,
  );
  box(mesh, x, y, z, h * 0.14, h * 0.44, h * 0.14, "#896747", yaw);
  prism(mesh, x, y + h * 0.19, z, h * 0.34, h * 0.42, h * 0.08, p.leaf, 5, yaw);
  prism(
    mesh,
    x,
    y + h * 0.42,
    z,
    h * 0.28,
    h * 0.31,
    h * 0.08,
    p.leaf,
    5,
    yaw + 0.4,
  );
  prism(mesh, x, y + h * 0.61, z, h * 0.2, h * 0.39, 0.008, p.tip, 5, yaw);
}

function cairn(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  h: number,
  p: Palette,
  yaw: number,
) {
  prism(mesh, x, y, z, h * 0.33, h * 0.2, h * 0.38, p.dark, 6, yaw);
  prism(
    mesh,
    x,
    y + h * 0.2,
    z,
    h * 0.28,
    h * 0.6,
    h * 0.16,
    p.stone,
    5,
    yaw + 0.4,
  );
  prism(mesh, x, y + h * 0.8, z, h * 0.35, h * 0.27, h * 0.25, p.vein, 6, yaw);
}

function terrain(
  mesh: Mesh,
  stage: Stage,
  b: Platform,
  index: number,
  guardian?: SkyTarget,
) {
  const { x, y, z, w, d, h } = b;
  const p = PALETTE[stage.biome];
  const rand = scatter(729 + index * 835 + w * 38 + d * 40);
  const topY = y - 0.22;
  // The complete rectangular top is walkable. The faceted rim tapers strictly below it.
  box(mesh, x, topY, z, w, 0.22, d, p.lip, 0, p.turf);
  const outline = (scale: number, altitude: number, jitter: number): Point[] =>
    [
      [-1, -1],
      [-1, 0],
      [-1, 1],
      [0, 1],
      [1, 1],
      [1, 0],
      [1, -1],
      [0, -1],
    ].map(([a, c]) => [
      x + a * w * 0.5 * scale + (jitter ? (rand() - 0.5) * jitter : 0),
      altitude,
      z + c * d * 0.5 * scale + (jitter ? (rand() - 0.5) * jitter : 0),
    ]);
  const rim = outline(1, topY, 0);
  const seam = outline(
    0.99,
    topY - Math.min(h * 0.16, 0.55),
    Math.min(w, d) * 0.055,
  );
  const lower = outline(0.84, topY - h * 0.54, Math.min(w, d) * 0.1);
  const base = outline(0.42, topY - h, Math.min(w, d) * 0.14);
  loft(mesh, seam, rim, p.vein);
  loft(mesh, lower, seam, p.stone);
  loft(mesh, base, lower, p.dark);
  if (index % 2 === 1 && b.kind === "island") {
    const fx = x - w * 0.3,
      fz = z - d / 2 - 0.035;
    if (stage.biome === "grove") {
      patch(mesh, fx, y + 0.019, fz + 0.52, 0.55, 0.82, "#70beb4");
      for (let k = 0; k < 5; k++) {
        const width = 0.18,
          px = fx + (k - 2) * width,
          height = h * 1.5 - (k % 2) * 0.63;
        polygon(
          mesh,
          [
            [px - width / 2, y + 0.018, fz],
            [px + width / 2, y + 0.018, fz],
            [px + width / 2 + 0.09, y - height, fz - 0.4],
            [px - width / 2 + 0.09, y - height - 0.17, fz - 0.4],
          ],
          k % 2 ? "#b9eadb" : "#72ccc7",
        );
      }
    }
  }
  if (stage.biome === "frost" || stage.biome === "aurora") {
    for (let i = 0; i < Math.ceil(w); i++) {
      const px = x - w / 2 + ((i + 0.4) * w) / Math.ceil(w),
        iz = z - d / 2;
      loft(
        mesh,
        ring(px, y - 0.28 - rand() * 0.9, iz, 0.01, 0.01, 4),
        ring(px, y - 0.12, iz, 0.16, 0.15, 4),
        "#9ddbe2",
      );
    }
  }
  const patches = Math.min(150, Math.ceil(w * d * 0.52));
  for (let i = 0; i < patches; i++) {
    const px = x + (rand() - 0.5) * (w - 0.4),
      pz = z + (rand() - 0.5) * (d - 0.4);
    const sx = Math.min(w * 0.09, 0.1 + rand() * 0.24),
      sz = Math.min(d * 0.09, 0.07 + rand() * 0.18);
    patch(mesh, px, y + 0.009, pz, sx, sz, i % 3 === 0 ? p.tuft : p.grass, 4);
  }
  if (b.kind === "rock" || w < 3.4 || d < 3.4) return;
  // Place tall props near the outer edges; reserve the route and every collectible.
  const reserved = [
    stage.spawn,
    stage.beacon,
    stage.station,
    stage.heart,
    ...stage.crystals,
  ];
  if (stage.story) reserved.push(stage.story.friendAt, ...stage.story.marks);
  const free = (px: number, pz: number) =>
    (!guardian ||
      guardian.bank !== b ||
      Math.hypot(guardian.x - px, guardian.z - pz) > GUARDIAN_RADIUS + 0.75) &&
    stage.walls.every(
      (wall) =>
        Math.abs(wall.x - px) > wall.w / 2 + 1 ||
        Math.abs(wall.z - pz) > wall.d / 2 + 1.6,
    ) &&
    reserved.every((q) => Math.hypot(q.x - px, q.z - pz) > 2.3);
  const count = Math.min(9, Math.floor((d + w) * 0.35));
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const px = x + side * (w * 0.5 - Math.min(0.75, w * 0.12));
    const pz = z + (rand() - 0.5) * d * 0.82;
    if (!free(px, pz)) continue;
    const height = 1.4 + rand() * 1.9;
    if (stage.biome === "vane") {
      const mast = height * 0.74;
      prism(mesh, px, y, pz, 0.13, mast, 0.06, "#866b4f", 6);
      polygon(
        mesh,
        [
          [px, y + mast, pz],
          [px + side * 0.83, y + mast - 0.15, pz + 0.21],
          [px + side * 0.54, y + mast - 0.5, pz + 0.15],
          [px, y + mast - 0.34, pz],
        ],
        i % 2 ? "#e6be69" : "#ba6353",
      );
    } else if (stage.biome === "kelp") {
      kelpFronds(mesh, px, y, pz, height * 0.45);
    } else if (stage.biome === "falls") {
      for (let k = 0; k < 2; k++) {
        const h = height * (0.26 + 0.11 * k),
          cx = px + k * 0.23;
        prism(mesh, cx, y, pz + k * 0.14, 0.21, h, 0.145, p.vein, 5);
        prism(mesh, cx, y + h, pz + k * 0.14, 0.145, 0.17, 0.012, "#c8dadd", 5);
      }
    } else if (stage.biome === "phosphor") {
      patch(mesh, px, y + 0.035, pz, 0.48, 0.31, "#648d96");
      for (let k = 0; k < 3; k++)
        patch(
          mesh,
          px + (k - 1) * 0.17,
          y + 0.046,
          pz + 0.08 * (k % 2),
          0.065,
          0.065,
          "#bbdfc8",
          6,
        );
    } else if (stage.biome === "meadow") {
      for (let j = 0; j < 3; j++) {
        const h = 0.3 + height * 0.13 + j * 0.06;
        prism(
          mesh,
          px + j * 0.17,
          y,
          pz + (j % 2) * 0.2,
          0.029,
          h,
          0.022,
          p.leaf,
          5,
        );
        prism(
          mesh,
          px + j * 0.17,
          y + h,
          pz + (j % 2) * 0.2,
          0.12,
          0.08,
          0.105,
          j % 2 ? "#f0d4a1" : "#e6a494",
          6,
        );
      }
    } else if (stage.biome === "terraces") {
      for (let j = 0; j < 3; j++)
        box(
          mesh,
          px,
          y + j * 0.15,
          pz,
          0.8 - j * 0.16,
          0.15,
          0.72 - j * 0.15,
          j % 2 ? p.stone : p.vein,
        );
    } else if (stage.biome === "post") {
      box(mesh, px, y, pz, 0.14, 0.68, 0.14, "#8e7968");
      box(mesh, px, y + 0.68, pz, 0.31, 0.09, 0.27, "#b89b79");
    } else if (stage.biome === "tide") {
      reeds(mesh, px, y, pz, height * 0.31);
    } else if (stage.biome === "nacre") {
      for (let j = 0; j < 3; j++) {
        const h = height * (0.18 + j * 0.1);
        prism(
          mesh,
          px + j * 0.19,
          y,
          pz + j * 0.1,
          0.19,
          h,
          0.08,
          j % 2 ? p.vein : p.stone,
          6,
        );
      }
    } else if (stage.biome === "chime") {
      for (let j = 0; j < 2; j++)
        prism(
          mesh,
          px + j * 0.28,
          y,
          pz + j * 0.15,
          0.35 - j * 0.06,
          height * (0.15 - j * 0.04),
          0.3 - j * 0.05,
          j ? p.dark : p.stone,
          6,
        );
    } else if (stage.biome === "glade" || stage.biome === "dew") {
      fern(mesh, px, y, pz, height * 0.65);
    } else if (stage.biome === "orrery") {
      prism(mesh, px, y, pz, 0.24, 0.42, 0.24, p.stone, 6);
      prism(mesh, px, y + 0.42, pz, 0.17, 0.08, 0.17, "#bdac90", 6);
    } else if (stage.biome === "delta") {
      reeds(mesh, px, y, pz, height * 0.68);
    } else if (stage.biome === "yard") {
      for (let k = -1; k <= 1; k++) {
        box(
          mesh,
          px,
          y + 0.13 * (k + 1),
          pz,
          0.76,
          0.13,
          1.05,
          k % 2 ? "#af916e" : "#a08363",
          0.11 * k,
        );
      }
    } else if (stage.biome === "dawn") {
      for (let k = -1; k <= 1; k++) {
        const h = 0.35 + k * 0.09;
        prism(mesh, px + k * 0.22, y, pz, 0.03, h, 0.03, p.leaf, 5);
        prism(
          mesh,
          px + k * 0.22,
          y + h,
          pz,
          0.14,
          0.095,
          0.09,
          k % 2 ? "#d4a0ac" : "#e9c78d",
          6,
        );
      }
    } else if (stage.biome === "reef") {
      coralFan(mesh, px, y, pz, height * 0.55, i % 2 ? "#cf867a" : "#ae83a0");
    } else if (stage.biome === "basalt") {
      for (let j = 0; j < 3; j++) {
        const column = height * (0.22 + 0.13 * j);
        prism(
          mesh,
          px + (j - 1) * 0.35,
          y,
          pz + 0.12 * (j % 2),
          0.26,
          column,
          0.26,
          p.dark,
          6,
        );
        prism(
          mesh,
          px + (j - 1) * 0.35,
          y + column - 0.08,
          pz + 0.12 * (j % 2),
          0.26,
          0.08,
          0.26,
          p.stone,
          6,
        );
      }
    } else if (stage.biome === "harbor") {
      prism(mesh, px, y, pz, 0.17, 0.7, 0.18, "#8b6e53", 7);
      prism(mesh, px, y + 0.52, pz, 0.23, 0.14, 0.22, "#ddb982", 7);
    } else if (stage.biome === "echo") {
      prism(
        mesh,
        px,
        y,
        pz,
        height * 0.24,
        height * 0.47,
        height * 0.15,
        p.dark,
        5,
      );
      prism(
        mesh,
        px,
        y + height * 0.47,
        pz,
        height * 0.15,
        height * 0.26,
        0.025,
        p.vein,
        5,
      );
    } else if (stage.biome === "wind") {
      for (let k = -1; k <= 1; k++) {
        const stem = px + k * 0.17;
        box(mesh, stem, y, pz, 0.035, 0.53 + 0.1 * k, 0.035, p.leaf);
        prism(
          mesh,
          stem,
          y + 0.43 + 0.1 * k,
          pz,
          0.095,
          0.27,
          0.025,
          "#e6c879",
          4,
        );
      }
    } else if (stage.biome === "canyon")
      cairn(mesh, px, y, pz, height, p, rand() * 2);
    else pine(mesh, px, y, pz, height, p, rand() * 2);
  }
  for (let i = 0; i < Math.min(25, Math.ceil(w * d * 0.09)); i++) {
    const px = x + (rand() - 0.5) * (w - 0.4),
      pz = z + (rand() - 0.5) * (d - 0.4);
    if (i % 4 === 0) {
      box(mesh, px, y, pz, 0.055, 0.18, 0.055, p.leaf);
      box(mesh, px, y + 0.17, pz, 0.15, 0.1, 0.13, p.flower);
    } else {
      polygon(
        mesh,
        [
          [px - 0.12, y, pz],
          [px - 0.06, y + 0.16, pz],
          [px, y, pz],
        ],
        p.tuft,
      );
      polygon(
        mesh,
        [
          [px - 0.04, y, pz],
          [px + 0.05, y + 0.22, pz + 0.04],
          [px + 0.12, y, pz],
        ],
        p.tuft,
      );
    }
  }
}

function flag(mesh: Mesh, x: number, y: number, z: number) {
  box(mesh, x, y, z, 0.12, 1.65, 0.12, "#795647");
  box(mesh, x, y + 1.62, z, 0.18, 0.11, 0.18, "#eab569");
  polygon(
    mesh,
    [
      [x, y + 1.55, z],
      [x + 0.77, y + 1.41, z - 0.08],
      [x + 0.5, y + 1.21, z],
      [x, y + 1.17, z],
    ],
    "#ef7246",
  );
  polygon(
    mesh,
    [
      [x + 0.22, y + 1.49, z - 0.004],
      [x + 0.36, y + 1.39, z - 0.03],
      [x + 0.22, y + 1.29, z - 0.002],
    ],
    "#ffe6a2",
  );
}

function station(mesh: Mesh, stage: Stage) {
  const { x, y, z } = stage.station;
  const width = stage.bridge[0].w;
  box(
    mesh,
    x,
    y + 0.018,
    z,
    Math.min(2.3, width),
    0.065,
    1.3,
    "#5d776f",
    0,
    "#8c9f89",
  );
  for (const side of [-1, 1]) {
    const px = x + side * (Math.min(2.3, width) * 0.5);
    box(mesh, px, y + 0.06, z, 0.15, 0.15, 1.3, "#f6b64e");
  }
  for (const advance of [-0.27, 0.13]) {
    const cy = y + 0.092,
      az = z + advance;
    polygon(
      mesh,
      [
        [x - 0.3, cy, az - 0.19],
        [x, cy, az + 0.04],
        [x + 0.3, cy, az - 0.19],
        [x + 0.3, cy, az - 0.03],
        [x, cy, az + 0.2],
        [x - 0.3, cy, az - 0.03],
      ],
      "#ffdf83",
    );
  }
  flag(mesh, x - width / 2 - 0.24, y, z);
}

function portal(mesh: Mesh, stage: Stage) {
  const { x, y, z } = stage.beacon;
  const trim = "#e8ad65",
    stone = "#657d7d",
    face = "#acb6a1",
    metal = "#384f55";
  prism(mesh, x, y + 0.012, z, 1.13, 0.12, 1.12, stone, 8, Math.PI / 8);
  prism(mesh, x, y + 0.135, z, 0.81, 0.05, 0.81, trim, 8, Math.PI / 8);
  prism(mesh, x, y + 0.19, z, 0.65, 0.03, 0.65, metal, 8, Math.PI / 8);
  // Stepped copper-and-stone arch, readable in silhouette across the gap.
  for (const side of [-1, 1]) {
    const px = x + side * 1.05;
    box(mesh, px, y, z, 0.7, 0.36, 0.86, stone);
    box(mesh, px, y + 0.36, z, 0.5, 1.95, 0.6, face);
    for (const band of [0.43, 1.74, 2.18])
      box(mesh, px, y + band, z, 0.57, 0.14, 0.68, trim);
    box(mesh, px - side * 0.13, y + 2.3, z, 0.7, 0.43, 0.68, stone);
    box(mesh, px - side * 0.38, y + 2.72, z, 0.81, 0.35, 0.7, face);
  }
  box(mesh, x, y + 2.98, z, 1.55, 0.35, 0.73, stone);
  box(mesh, x, y + 3.23, z, 0.47, 0.22, 0.79, trim);
  // A lantern hangs above the walk-through space, fixed to the lintel.
  box(mesh, x, y + 2.67, z, 0.1, 0.32, 0.1, metal);
  prism(mesh, x, y + 2.41, z, 0.49, 0.29, 0.14, metal, 4, Math.PI / 4);
  box(mesh, x, y + 1.74, z, 0.66, 0.11, 0.66, metal);
  for (const dx of [-0.27, 0.27]) {
    for (const dz of [-0.27, 0.27])
      box(mesh, x + dx, y + 1.83, z + dz, 0.055, 0.59, 0.055, metal);
  }
}

export function bridgeMesh(mesh: Mesh, b: Platform) {
  const { x, y, z, w, d } = b;
  for (const side of [-1, 1]) {
    box(mesh, x + side * w * 0.37, y - 0.32, z, 0.2, 0.25, d, "#695d52");
    box(mesh, x + side * w * 0.48, y - 0.2, z, 0.1, 0.17, d, "#d3944c");
  }
  const boards = Math.max(3, Math.ceil(d / 0.45));
  for (let i = 0; i < boards; i++) {
    const pz = z - d / 2 + ((i + 0.5) * d) / boards;
    box(
      mesh,
      x,
      y - 0.14,
      pz,
      w,
      0.14,
      (d / boards) * 0.95,
      i % 2 ? "#ce9561" : "#dba674",
    );
    for (const side of [-1, 1])
      box(
        mesh,
        x + side * w * 0.38,
        y + 0.003,
        pz,
        0.085,
        0.012,
        0.085,
        "#816e53",
      );
  }
}

function distantWorld(mesh: Mesh, stage: Stage) {
  const rand = scatter(903);
  const p = PALETTE[stage.biome];
  const starry = p.skyStyle === "stars" || p.skyStyle === "aurora";
  // Painted floating mesas form a continuous horizon when the camera rotates.
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2 + rand() * 0.14;
    const dist = 57 + rand() * 56;
    const x = Math.sin(angle) * dist,
      z = 17 + Math.cos(angle) * dist;
    const y = -5 + rand() * 7,
      r = 2 + rand() * 5;
    loft(
      mesh,
      ring(x, y - r * 1.45, z, r * 0.26, r * 0.3, 6, angle),
      ring(x, y - 1, z, r * 1.1, r * 0.7, 6, angle),
      p.dark,
    );
    loft(
      mesh,
      ring(x, y - 1, z, r * 1.1, r * 0.7, 6, angle),
      ring(x, y, z, r, r * 0.65, 6, angle),
      p.stone,
      p.grass,
    );
    const n = 2 + Math.floor(rand() * 4);
    for (let j = 0; j < n; j++) {
      const px = x + (rand() - 0.5) * r,
        pz = z + (rand() - 0.5) * r * 0.6,
        height = 2 + rand() * 4;
      if (isTideVoyage(stage.biome) || isDeliveryVoyage(stage.biome)) {
        prism(mesh, px, y, pz, height * 0.21, height * 0.75, 0.19, p.stone, 6);
      } else if (stage.biome === "reef")
        coralFan(mesh, px, y, pz, height * 0.66, j % 2 ? "#c48b90" : "#dba28e");
      else if (stage.biome === "basalt")
        prism(
          mesh,
          px,
          y,
          pz,
          height * 0.24,
          height,
          height * 0.24,
          p.stone,
          6,
        );
      else pine(mesh, px, y, pz, height, p, angle + j);
    }
  }
  if (starry) {
    for (let i = 0; i < 150; i++) {
      const az = rand() * Math.PI * 2,
        dx = Math.sin(az),
        dz = Math.cos(az),
        r = 46 + rand() * 24;
      const x = dx * r,
        y = 8 + rand() * 46,
        z = 17 + dz * r,
        size = 0.08 + rand() * 0.16;
      polygon(
        mesh,
        [
          [x, y + size, z],
          [x + dz * size * 0.68, y, z - dx * size * 0.68],
          [x, y - size, z],
          [x - dz * size * 0.68, y, z + dx * size * 0.68],
        ],
        i % 3 ? "#f6dfb0" : "#d4e4f7",
      );
    }
  }
  for (let i = 0; i < 47; i++) {
    const angle = rand() * Math.PI * 2,
      dist = 20 + rand() * 60;
    const x = Math.sin(angle) * dist,
      z = 17 + Math.cos(angle) * dist,
      y = -10 - rand() * 4,
      r = 1.6 + rand() * 3;
    for (let j = 0; j < 3; j++) {
      const px = x + (j - 1) * r * 0.92,
        py = y + (j === 1 ? 0.55 : 0);
      loft(
        mesh,
        ring(px, py - 0.4, z, r * 0.78, r * 0.68, 6, angle),
        ring(px, py + 0.32, z, r * 1.2, r, 6, angle),
        starry ? "#77768b" : "#b9d9dd",
      );
      loft(
        mesh,
        ring(px, py + 0.32, z, r * 1.2, r, 6, angle),
        ring(px, py + 0.85, z, r * 0.76, r * 0.64, 6, angle),
        starry ? "#9c96a8" : "#e6efdf",
        starry ? "#c2b5bb" : "#fff5e5",
      );
    }
  }
}

export function scenery(stage: Stage): Mesh {
  const mesh: Mesh = [];
  distantWorld(mesh, stage);
  storyLandmark(mesh, stage);
  const guardian = createTargets(stage).find((t) => t.kind === "guardian");
  stage.platforms.forEach((platform, index) => {
    if (!stage.walls.includes(platform))
      terrain(mesh, stage, platform, index, guardian);
  });
  stage.walls.forEach((wall) => climbHolds(mesh, wall, stage.biome));
  station(mesh, stage);
  portal(mesh, stage);
  return mesh;
}

function pickupCrystal(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  yaw: number,
) {
  const size = 1.1;
  const belt = ring(x, y - 0.03 * size, z, size * 0.33, size * 0.33, 5, yaw);
  const shoulder = ring(
    x,
    y + size * 0.22,
    z,
    size * 0.25,
    size * 0.25,
    5,
    yaw,
  );
  const colors = ["#ff9e27", "#fff1a1", "#ffc74c"];
  loft(mesh, belt, shoulder, colors[0]);
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    polygon(
      mesh,
      [shoulder[i], shoulder[j], [x, y + size * 0.57, z]],
      i % 2 ? colors[1] : colors[2],
    );
    polygon(
      mesh,
      [belt[j], belt[i], [x, y - size * 0.52, z]],
      i % 2 ? colors[2] : colors[0],
      i % 2 ? 1 : 0.92,
    );
  }
}

// The broad, flat crown distinguishes the finish diamond from the narrow
// orange bridge crystals. Its centre stays above the beacon contact point.
function finishDiamond(
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  time: number,
) {
  const middle = y + 0.97 + Math.sin(time * 2.1) * 0.05;
  const angle = time * 0.93;
  const rim = ring(x, middle, z, 0.59, 0.59, 8, angle);
  const top = ring(x, middle + 0.26, z, 0.36, 0.36, 8, angle + Math.PI / 8);
  const point: Point = [x, middle - 0.52, z];
  const gold = ["#fff191", "#ffd54a", "#f7b728", "#ffdf64"];
  for (let i = 0; i < rim.length; i++) {
    const next = (i + 1) % rim.length;
    polygon(
      mesh,
      [rim[i], top[i], top[next]],
      i % 3 === 0 ? "#fffbd3" : gold[next % 4],
    );
    polygon(mesh, [rim[i], top[next], rim[next]], gold[i % 4]);
    polygon(mesh, [rim[next], rim[i], point], gold[(i + 2) % 4], 0.93);
  }
  polygon(mesh, top, "#fff5b1");
}

export function movingWorld(
  world: SkyWorld,
  time: number,
  cameraYaw: number,
  finaleElapsed = 30,
): Mesh {
  const mesh: Mesh = [];
  const s = world.stage,
    p = world.player;
  let floor = -Infinity;
  for (const b of [...s.platforms, ...s.bridge.slice(0, world.built)]) {
    if (
      Math.abs(p.x - b.x) <= b.w / 2 &&
      Math.abs(p.z - b.z) <= b.d / 2 &&
      b.y <= p.y + 0.08
    )
      floor = Math.max(floor, b.y);
  }
  if (Number.isFinite(floor)) {
    const size = Math.max(0.17, 0.4 - (p.y - floor) * 0.08);
    patch(
      mesh,
      p.x,
      floor + 0.028,
      p.z,
      size,
      size * 0.75,
      PALETTE[s.biome].lip,
      9,
    );
  }
  s.crystals.forEach((crystal, index) => {
    if (!isCrystalAvailable(world, index)) return;
    const y = crystal.y + Math.sin(time * 2 + index) * 0.075;
    prism(
      mesh,
      crystal.x,
      crystal.y - 0.94,
      crystal.z,
      0.41,
      0.1,
      0.32,
      "#bf9a59",
      7,
    );
    pickupCrystal(mesh, crystal.x, y, crystal.z, time * 1.45 + index);
  });
  if (world.built < s.bridge.length) {
    const b = s.bridge[world.built];
    for (const side of [-1, 1]) {
      box(
        mesh,
        b.x + side * (b.w / 2 - 0.05),
        b.y - 0.06,
        b.z,
        0.035,
        0.04,
        b.d * 0.82,
        "#ecbb79",
      );
    }
  }
  const q = s.beacon;
  const ready = world.built === s.bridge.length;
  if (!world.beaconCollected) finishDiamond(mesh, q.x, q.y, q.z, time);
  const glass = world.won
    ? "#fffbd0"
    : world.beaconCollected
      ? "#ffce73"
      : ready
        ? "#68c8bb"
        : "#536c72";
  box(mesh, q.x, q.y + 1.85, q.z, 0.51, 0.56, 0.51, glass);
  if (ready || world.beaconCollected)
    patch(
      mesh,
      q.x,
      q.y + 0.227,
      q.z,
      0.49,
      0.49,
      world.won ? "#fff3a4" : world.beaconCollected ? "#e7b979" : "#6eaea2",
      8,
    );
  storyCharactersAndMarks(mesh, world, time, finaleElapsed);
  healingHeart(mesh, world, time, cameraYaw);
  expeditionTargets(mesh, world, time, cameraYaw);
  bear(mesh, world, time);
  protectiveShield(mesh, world, cameraYaw);
  return mesh;
}
