"use client";

import { useEffect, useRef } from "react";
import { isCrystalAvailable, type SkyWorld, type Vec3 } from "./world";

type Props = {
  world: SkyWorld;
  target: Pick<Vec3, "x" | "z">;
  title: string;
  details: string[];
  onClose: () => void;
};

export function SkyFieldMap({ world, target, title, details, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  const { stage, player } = world;
  const minX =
    Math.min(...stage.platforms.map((p) => p.x - p.w / 2), player.x) - 2;
  const maxX =
    Math.max(...stage.platforms.map((p) => p.x + p.w / 2), player.x) + 2;
  const minZ =
    Math.min(...stage.platforms.map((p) => p.z - p.d / 2), player.z) - 2;
  const maxZ =
    Math.max(...stage.platforms.map((p) => p.z + p.d / 2), player.z) + 2;
  // Keep the island proportions while fitting a short, wide field notebook.
  const scale = Math.min(264 / (maxX - minX), 116 / (maxZ - minZ));
  const x = (value: number) => 144 + (value - (minX + maxX) / 2) * scale;
  const z = (value: number) => 66 - (value - (minZ + maxZ) / 2) * scale;
  return (
    <dialog
      ref={ref}
      className="gf-sky-field"
      aria-label="Görev haritası"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <header>
        <h2>{title}</h2>
        <button type="button" onClick={onClose} autoFocus>
          Oyuna dön
        </button>
      </header>
      <div className="gf-sky-map-body">
        <div className="gf-sky-atlas">
          <svg
            viewBox="0 0 288 132"
            role="img"
            aria-label="Beyaz nokta ayının yerini, altın halka hedefi gösterir"
          >
            {stage.platforms.map((p, i) => (
              <rect
                key={i}
                x={x(p.x - p.w / 2)}
                y={z(p.z + p.d / 2)}
                width={p.w * scale}
                height={p.d * scale}
                rx="3"
                fill={p.kind === "island" ? "#507e67" : "#688389"}
                stroke="#a2c995"
              />
            ))}
            {stage.bridge.slice(0, world.built).map((b, i) => (
              <rect
                key={i}
                x={x(b.x - b.w / 2)}
                y={z(b.z + b.d / 2)}
                width={b.w * scale}
                height={b.d * scale}
                fill="#ddad71"
              />
            ))}
            {stage.crystals.map(
              (p, i) =>
                isCrystalAvailable(world, i) && (
                  <path
                    key={i}
                    transform={`translate(${x(p.x)} ${z(p.z)})`}
                    d="M0 -3 2.5 0 0 3 -2.5 0Z"
                    fill="#ffc477"
                  />
                ),
            )}
            <line
              x1={x(player.x)}
              y1={z(player.z)}
              x2={x(target.x)}
              y2={z(target.z)}
              stroke="#fbd793"
              strokeWidth="1.6"
              strokeDasharray="3 3"
            />
            <circle
              cx={x(target.x)}
              cy={z(target.z)}
              r="6"
              fill="none"
              stroke="#ffcf6e"
              strokeWidth="2.5"
            />
            <circle
              cx={x(player.x)}
              cy={z(player.z)}
              r="3.7"
              fill="#fff"
              stroke="#17373f"
              strokeWidth="1.8"
            />
          </svg>
          <span>
            ● Ayı &nbsp; <b>◎ Hedef</b>
          </span>
        </div>
        <div className="gf-sky-map-notes">
          {details.filter(Boolean).map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      </div>
    </dialog>
  );
}
