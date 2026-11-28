"use client";

import { useEffect, useRef, useState } from "react";
import {
  MATERIALS,
  PARTS,
  TOOLS,
  canAfford,
  type FrontierState,
  type Material,
  type ToolId,
} from "./craft";
import {
  BUILD_GRID,
  LANDMARKS,
  RESOURCE_NODES,
  WORLD_LIMIT,
  gridCenter,
  riverX,
  type PartKind,
  type ResourceKind,
} from "./terrain";

export const DESTINATIONS = {
  tree: { icon: "🌲", name: "Çamlık" },
  stone: { icon: "🪨", name: "Taş ocağı" },
  copper: { icon: "🟠", name: "Bakır damarı" },
  iron: { icon: "⚙", name: "Demir damarı" },
  bridge: { icon: "🌉", name: "Dere köprüsü" },
  plot: { icon: "🏠", name: "Ev arsası" },
};
export type Destination = keyof typeof DESTINATIONS;
type Position = { x: number; z: number };
export function locate(
  place: Destination,
  player: Position,
  world: FrontierState,
): Position {
  if (place === "bridge" || place === "plot") return LANDMARKS[place];
  let nearest,
    best = Infinity;
  for (const n of RESOURCE_NODES) {
    if (n.kind !== place || world.depleted.includes(n.id)) continue;
    const d = Math.hypot(n.x - player.x, n.z - player.z);
    if (d < best) {
      best = d;
      nearest = n;
    }
  }
  return (
    nearest ??
    (place === "tree"
      ? LANDMARKS.grove
      : place === "stone"
        ? LANDMARKS.quarry
        : LANDMARKS.mine)
  );
}
const inks: Record<ResourceKind, string> = {
  tree: "#486b45",
  stone: "#79828a",
  copper: "#b86f37",
  iron: "#525b6a",
};
function Atlas({
  world,
  player,
  place,
}: {
  world: FrontierState;
  player: Position & { yaw: number };
  place: Destination | null;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    const width = 680,
      height = 330;
    // Keep all near-valley landmarks together, and follow expeditions into the outer hills.
    const halfW = 33,
      halfH = (halfW * height) / width;
    const cx = Math.max(
      -WORLD_LIMIT + halfW,
      Math.min(WORLD_LIMIT - halfW, (player.x + 4) * 0.55),
    );
    const cz = Math.max(
      -WORLD_LIMIT + halfH,
      Math.min(WORLD_LIMIT - halfH, player.z * 0.6 + 7),
    );
    const X = (x: number) => ((x - cx + halfW) * width) / (halfW * 2);
    const Z = (z: number) => ((cz + halfH - z) * height) / (halfH * 2);
    c.fillStyle = "#b6b57d";
    c.fillRect(0, 0, width, height);
    c.strokeStyle = "#d6c99a";
    c.lineWidth = 1;
    c.beginPath();
    for (let x = -WORLD_LIMIT; x <= WORLD_LIMIT; x += 4) {
      c.moveTo(X(x), 0);
      c.lineTo(X(x), height);
    }
    for (let z = -WORLD_LIMIT; z <= WORLD_LIMIT; z += 4) {
      c.moveTo(0, Z(z));
      c.lineTo(width, Z(z));
    }
    c.stroke();
    function water(ink: string, size: number) {
      if (!c) return;
      c.strokeStyle = ink;
      c.lineWidth = size;
      c.beginPath();
      for (let z = -WORLD_LIMIT; z <= WORLD_LIMIT; z++) {
        if (z === -WORLD_LIMIT) c.moveTo(X(riverX(z)), Z(z));
        else c.lineTo(X(riverX(z)), Z(z));
      }
      c.stroke();
    }
    water("#e2d49e", 65);
    water("#67a4a0", 47);
    c.fillStyle = "#d7b473";
    c.fillRect(X(-24), Z(12), X(-8) - X(-24), Z(-6) - Z(12));
    c.setLineDash([8, 5]);
    c.strokeStyle = "#866c42";
    c.lineWidth = 3;
    c.strokeRect(X(-24), Z(12), X(-8) - X(-24), Z(-6) - Z(12));
    c.setLineDash([]);
    c.fillStyle = "#745641";
    c.fillRect(X(10), Z(9.3), X(18) - X(10), Z(6.7) - Z(9.3));
    for (const n of RESOURCE_NODES) {
      if (world.depleted.includes(n.id)) continue;
      c.fillStyle = inks[n.kind];
      const x = X(n.x),
        z = Z(n.z);
      c.beginPath();
      if (n.kind === "tree") {
        c.moveTo(x, z - 9);
        c.lineTo(x + 7, z + 6);
        c.lineTo(x - 7, z + 6);
      } else {
        c.moveTo(x, z - 7);
        c.lineTo(x + 7, z);
        c.lineTo(x, z + 6);
        c.lineTo(x - 7, z);
      }
      c.closePath();
      c.fill();
    }
    for (const p of world.parts) {
      const pos = gridCenter(p.gx, p.gz);
      c.fillStyle = "#694635";
      c.fillRect(
        X(pos.x - 1),
        Z(pos.z + 1),
        (BUILD_GRID * width) / (2 * halfW),
        (BUILD_GRID * width) / (2 * halfW),
      );
    }
    if (place) {
      const to = locate(place, player, world);
      c.beginPath();
      c.arc(X(to.x), Z(to.z), 10, 0, 2 * Math.PI);
      c.strokeStyle = "#fff5bd";
      c.lineWidth = 4;
      c.stroke();
    }
    c.save();
    c.translate(X(player.x), Z(player.z));
    c.rotate(player.yaw);
    c.fillStyle = "#123f46";
    c.strokeStyle = "#fff1b1";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, -14);
    c.lineTo(9, 9);
    c.lineTo(0, 5);
    c.lineTo(-9, 9);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  }, [world, player, place]);
  return (
    <canvas
      className="gf-fr-atlas"
      width="680"
      height="330"
      ref={ref}
      aria-label="Vadinin haritası. Ok bulunduğun yeri gösterir."
    />
  );
}
export type BuildMode = PartKind | "remove" | null;
function Cost({
  value,
  world,
}: {
  value: Partial<Record<Material, number>>;
  world: FrontierState;
}) {
  return (
    <span className="gf-fr-cost">
      {(Object.keys(value) as Material[]).map((m) => (
        <span
          key={m}
          data-short={world.bag[m] < (value[m] ?? 0)}
          aria-label={`${value[m]} ${MATERIALS[m].name}`}
        >
          <i aria-hidden>{MATERIALS[m].icon}</i> {value[m]}
        </span>
      ))}
    </span>
  );
}
type Props = {
  page: "bag" | "map";
  world: FrontierState;
  player: Position & { yaw: number };
  place: Destination | null;
  mode: BuildMode;
  notice: string;
  close: () => void;
  coast: () => void;
  craft: (id: ToolId) => void;
  choosePart: (id: BuildMode) => void;
  guide: (id: Destination) => void;
};
export default function FrontierBook({
  page,
  world,
  player,
  place,
  mode,
  notice,
  close,
  coast,
  craft,
  choosePart,
  guide,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null),
    [tab, setTab] = useState<"tools" | "parts">(mode ? "parts" : "tools");
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      className="gf-fr-book"
      ref={dialog}
      aria-labelledby="gf-fr-book-name"
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        close();
      }}
    >
      <header>
        <h2 id="gf-fr-book-name">
          {page === "map" ? "Vadi haritası" : "Çanta"}
        </h2>
        <button type="button" aria-label="Vadiye dön" onClick={close}>
          ↩
        </button>
      </header>
      {page === "map" ? (
        <>
          <Atlas world={world} player={player} place={place} />
          <p>Gitmek istediğin yeri seç. Pusuladaki oku izle.</p>
          <div className="gf-fr-places">
            {(Object.keys(DESTINATIONS) as Destination[]).map((id) => (
              <button
                type="button"
                key={id}
                onClick={() => guide(id)}
                aria-pressed={place === id}
              >
                <i aria-hidden>{DESTINATIONS[id].icon}</i>
                {DESTINATIONS[id].name}
              </button>
            ))}
            <button className="gf-fr-coast" type="button" onClick={coast}>
              ⛵ Fener Koyu’na git
            </button>
          </div>
        </>
      ) : (
        <>
          <ul className="gf-fr-inventory">
            {(Object.keys(MATERIALS) as Material[]).map((m) => (
              <li
                key={m}
                aria-label={`${world.bag[m]} ${MATERIALS[m].name}`}
                title={MATERIALS[m].name}
              >
                <i aria-hidden>{MATERIALS[m].icon}</i>
                <b>{world.bag[m]}</b>
                <span>{MATERIALS[m].name}</span>
              </li>
            ))}
          </ul>
          <nav aria-label="Çanta bölümleri">
            <button
              type="button"
              aria-pressed={tab === "tools"}
              onClick={() => setTab("tools")}
            >
              ⚒ Aletler
            </button>
            <button
              type="button"
              aria-pressed={tab === "parts"}
              onClick={() => setTab("parts")}
            >
              ⌂ Yapılar
            </button>
          </nav>
          {notice && <p role="status">{notice}</p>}
          <div className="gf-fr-recipes">
            {tab === "tools" ? (
              (Object.keys(TOOLS) as ToolId[]).map((id) => {
                const recipe = TOOLS[id],
                  owned = world.tools.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => craft(id)}
                    aria-label={recipe.name}
                    disabled={owned}
                    data-available={canAfford(world.bag, recipe.cost)}
                  >
                    <i aria-hidden>{recipe.icon}</i>
                    <span>
                      <strong>{recipe.name}</strong>
                      <small>{recipe.hint}</small>
                      {owned ? (
                        <b>✓ Çantanda</b>
                      ) : (
                        <Cost value={recipe.cost} world={world} />
                      )}
                    </span>
                  </button>
                );
              })
            ) : (
              <>
                {(Object.keys(PARTS) as PartKind[]).map((id) => {
                  const recipe = PARTS[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-label={recipe.name}
                      onClick={() => choosePart(id)}
                      data-available={canAfford(world.bag, recipe.cost)}
                    >
                      <i aria-hidden>{recipe.icon}</i>
                      <span>
                        <strong>{recipe.name}</strong>
                        <Cost value={recipe.cost} world={world} />
                      </span>
                    </button>
                  );
                })}
                <button type="button" onClick={() => choosePart("remove")}>
                  ↶ Yapı sök
                </button>
                <button type="button" onClick={() => choosePart(null)}>
                  🌲 Kaynak topla
                </button>
              </>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
