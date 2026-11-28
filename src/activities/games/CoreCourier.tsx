"use client";

import { GridCabinet } from "./gridarcade/GridCabinet";
import { createCave, moveCave, tickCave, type Cave } from "./gridarcade/cave";
import { cavePoint, drawCave } from "./gridarcade/caveArt";
import type { Cabinet } from "./gridarcade/types";

const spec: Cabinet<Cave> = {
  slug: "cekirdek-kuryesi",
  title: "Çekirdek Kuryesi",
  hint: "Toprağı kaz, ışıklı çekirdekleri topla ve asansöre gir. Kayaları yana itebilirsin. Düşen kayanın altındaki kehribar oktan yana sıyrılırsan ek puan alırsın. Sıkışırsan mağarayı baştan kaz.",
  name: (g) => g.name,
  status: (g) =>
    g.cores === g.needed
      ? `${g.cores} çekirdek · Asansör açık`
      : `${g.cores} / ${g.needed} çekirdek`,
  objective: (g) =>
    g.switches ? `Altın kolları indir. Kalan ${g.switches}.` : g.cores === g.needed
      ? "Işıklı asansöre gir."
      : "Turkuaz çekirdekleri topla. Düşüş okuna dikkat.",
  make: createCave,
  moveDelay: 0.155,
  move: moveCave,
  tick: tickCave,
  draw: drawCave,
  point: cavePoint,
};
export default function CoreCourier() {
  return <GridCabinet spec={spec} />;
}
