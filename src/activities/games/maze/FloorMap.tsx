import { useEffect, useRef } from "react";
import { nextMark, routeTo, type Cistern } from "./cistern";

export function FloorMap({
  world,
  close,
}: {
  world: Cistern;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const path = routeTo(world, nextMark(world));
  const { rows, wheels, grates, exit } = world.floor;
  return (
    <dialog
      ref={ref}
      aria-label="Sarnıç planı"
      className="gf-cistern-plan"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header>
        <h2>{world.floor.name}</h2>
        <button type="button" onClick={close}>
          Geri ↩
        </button>
      </header>
      <svg
        role="img"
        aria-label="Bulunduğun yer ve izlenecek yol"
        viewBox={`0 0 ${rows[0].length} ${rows.length}`}
      >
        <rect width="100%" height="100%" rx=".3" fill="#192a30" />
        {rows.flatMap((row, z) =>
          Array.from(row).map(
            (c, x) =>
              c !== "#" && (
                <rect
                  key={x + "-" + z}
                  x={x}
                  y={z}
                  width={1.01}
                  height={1.01}
                  fill="#82928e"
                />
              ),
          ),
        )}
        <polyline
          aria-label="Yol"
          points={path.map((p) => `${p.x},${p.z}`).join(" ")}
          fill="none"
          stroke="#fff3ae"
          strokeWidth=".12"
          strokeDasharray=".18 .13"
        />
        {wheels.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.z}
            r=".31"
            strokeWidth=".16"
            stroke={i ? "#97e7ec" : "#ffcb68"}
            fill={world.opened[i] ? "#8a9d8d" : "#334647"}
          />
        ))}
        {grates.map(
          (p, i) =>
            !world.opened[i] && (
              <path
                key={i}
                d={`M${p.x} ${p.z - 0.46}v.92`}
                stroke="#402d29"
                strokeWidth=".23"
              />
            ),
        )}
        <path
          d={`M${exit.x} ${exit.z - 0.4}l.39 .4-.39 .4-.39-.4z`}
          fill="#c6f4aa"
          stroke="#164641"
          strokeWidth=".1"
        />
        <g
          aria-label="Konum"
          transform={`translate(${world.hero.x} ${world.hero.z}) rotate(${(-world.yaw * 180) / Math.PI})`}
        >
          <path
            d="M0 .43L-.28-.24 0-.13 .28-.24z"
            fill="#ed654f"
            stroke="#fff4d6"
            strokeWidth=".1"
          />
        </g>
      </svg>
      <p>
        <b>▲</b> Sen <b>◉</b> Çark <b>◆</b> Çıkış
      </p>
    </dialog>
  );
}
