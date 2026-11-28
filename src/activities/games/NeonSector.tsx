"use client";

import { GridCabinet } from "./gridarcade/GridCabinet";
import {
  createSector,
  ORBITS,
  steerSector,
  tickSector,
  type Sector,
} from "./gridarcade/sector";
import { drawSector, sectorPoint } from "./gridarcade/sectorArt";
import type { Cabinet } from "./gridarcade/types";

const spec: Cabinet<Sector> = {
  slug: "neon-bolge",
  title: "Neon Bölge",
  hint: "Oklarla uzaya bir çizgi çek. Mavi zemine dönüp alanı kapat. Pembe nöbetçi izine değmesin. Kar tanesini çevreleyince nöbetçiler üç saniye donar.",
  make: createSector,
  name: (g) => ORBITS[(g.level - 1) % ORBITS.length],
  status: (g) => `Alan %${g.claimed} / %${g.goal} · ${g.lives} kalkan${g.relays.length ? ` · ${g.relays.length} röle` : ""}`,
  objective: (g) =>
    g.relays.length && !g.trail.length
      ? "Altın röleleri çizginin içinde bırak."
      : g.freeze > 0
      ? "❄ Nöbetçi dondu. Yeni alan çiz!"
      : g.trail.length
        ? "İzini mavi zemine bağla."
        : g.frostCell !== null
          ? "Kar tanesini çevrele, nöbetçiyi dondur."
          : "Mavi zeminden çık, uzaya iz çiz.",
  moveDelay: 0.114,
  move: steerSector,
  tick: tickSector,
  draw: drawSector,
  point: sectorPoint,
};
export default function NeonSector() {
  return <GridCabinet spec={spec} />;
}
