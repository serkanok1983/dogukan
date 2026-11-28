"use client";
import { useEffect, useRef } from "react";
import { plans, type Blueprint } from "./valley";
import { structure } from "./structures";

function Model({ plan }: { plan: Blueprint }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current,
      c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.fillStyle = "#123034";
    c.beginPath();
    c.ellipse(65, 52, 31, 8, 0, 0, Math.PI * 2);
    c.fill();
    structure(c, plan, 65, plan === "bridge" ? 39 : 48, 29);
  }, [plan]);
  return <canvas width={130} height={65} ref={ref} aria-hidden />;
}

export function BlueprintShelf({
  selected,
  pack,
  free,
  pick,
  close,
}: {
  selected: Blueprint;
  pack: number;
  free: boolean;
  pick: (plan: Blueprint) => void;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      className="gf-valley-shelf"
      aria-labelledby="gf-valley-shelf-heading"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        close();
      }}
    >
      <header>
        <div>
          <h2 id="gf-valley-shelf-heading">Yapı planları</h2>
          <span>{free ? "Sınırsız blok" : `Çantanda ${pack} blok`}</span>
        </div>
        <button type="button" aria-label="Vadiye dön" onClick={close}>
          ↩
        </button>
      </header>
      <div className="gf-valley-plans">
        {(Object.keys(plans) as Blueprint[]).map((plan) => (
          <button
            key={plan}
            type="button"
            aria-label={plans[plan].name}
            aria-describedby={`gf-valley-plan-${plan}`}
            aria-pressed={plan === selected}
            data-affordable={free || pack >= plans[plan].cost}
            onClick={() => pick(plan)}
          >
            <Model plan={plan} />
            <strong>{plans[plan].name}</strong>
            <span hidden id={`gf-valley-plan-${plan}`}>
              {plans[plan].cost} blok. {plans[plan].hint}
            </span>
            <span>{free ? "∞" : `▰ ${plans[plan].cost}`}</span>
          </button>
        ))}
      </div>
    </dialog>
  );
}
