"use client";
import { useEffect, useRef } from "react";
import { creek, finds } from "./island";

const estuary = Array.from({ length: 36 }, (_, i) => {
  const x = i - 17.5;
  return `${x},${-creek(x)}`;
}).join(" ");
const names = [
  "Kabuklar",
  "Kayık",
  "Kemer",
  "Güneş saati",
  "Palmiyeler",
  "Köprü",
  "Çark",
  "Fener",
];
export function Chart({
  x,
  z,
  yaw,
  count,
  close,
}: {
  x: number;
  z: number;
  yaw: number;
  count: number;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      className="gf-hunt-chart"
      ref={dialog}
      aria-labelledby="hunt-chart-title"
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        close();
      }}
    >
      <header>
        <h2 id="hunt-chart-title">Sedef Koyu</h2>
        <button type="button" onClick={close}>
          Adaya dön
        </button>
      </header>
      <svg
        role="img"
        aria-label="Kuzey yukarıda. Turuncu halka arama alanı, lacivert ok senin yerin."
        viewBox="-21 -22 42 44"
      >
        <defs>
          <clipPath id="hunt-shore">
            <ellipse rx="16.85" ry="18.9" />
          </clipPath>
        </defs>
        <ellipse rx="17.4" ry="19.6" fill="#abd2ba" />
        <ellipse rx="16.85" ry="18.9" fill="#e6cc91" />
        <path
          d="M-14 -5Q-12 -17 -2 -17Q9 -20 13 -8Q9 -5 4 -8Q-3 -11 -9 -3Z"
          fill="#8aa578"
        />
        <polyline
          clipPath="url(#hunt-shore)"
          fill="none"
          stroke="#65afb1"
          strokeWidth="2.3"
          points={estuary}
        />
        <path d="M-5 3.6v-7.7" stroke="#916b48" strokeWidth="1.5" />
        <path d="M-18 -20.2l-.9 1.8.9-.3.9.3z" fill="#243d40" />
        {finds.map((t, i) => (
          <g key={t.mark} aria-hidden>
            <circle
              cx={t.x}
              cy={-t.z}
              r={i === count ? 2 : 1.26}
              fill={i < count ? "#427359" : i === count ? "#a94f2f" : "#a29172"}
              stroke="#eee1bb"
              strokeWidth=".3"
            />
            {i === count && (
              <path
                transform={`translate(${t.x} ${-t.z})`}
                d="M-.78 -.78L.78 .78M-.78 .78L.78 -.78"
                fill="none"
                stroke="#fff3d5"
                strokeWidth=".44"
              />
            )}
          </g>
        ))}
        <path
          transform={`translate(${x} ${-z}) rotate(${(yaw * 180) / Math.PI})`}
          d="M0 -1.85L1.15 1.05 0 .69 -1.15 1.05z"
          fill="#193f59"
          stroke="#fff4cc"
          strokeWidth=".33"
        />
      </svg>
      <p>
        <span aria-label="Kuzey yukarıda">↑ Kuzey</span>
        {count < finds.length
          ? `${count + 1}. işaret · ${names[count]}`
          : "Sekiz emanet çantanda."}
      </p>
      {count > 0 && (
        <details>
          <summary>
            Çantam · {count}/{finds.length}
          </summary>
          <ul>
            {finds.slice(0, count).map((t) => (
              <li key={t.mark}>{t.name}</li>
            ))}
          </ul>
        </details>
      )}
    </dialog>
  );
}
