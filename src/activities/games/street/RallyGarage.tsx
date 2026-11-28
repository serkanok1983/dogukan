"use client";

import { useEffect, useRef, useState } from "react";
import { sounds } from "@/lib/sounds";
import {
  CAR_IDS,
  CARS,
  ROUTES,
  lapTime,
  routeHint,
  routeName,
  type CarId,
  type Garage,
  type RouteId,
} from "./garage";
import { newRace } from "./rally";
import { drawRace } from "./rallyArt";
import { VIEW_H, VIEW_W } from "./art";
import "./garage.css";

import { move, Selector } from "./garageSelect";

export function RallyGarage({
  saved,
  onBack,
  onRace,
}: {
  saved: Garage;
  onBack: () => void;
  onRace: (car: CarId, route: RouteId) => void;
}) {
  const [car, setCar] = useState(saved.car);
  const [route, setRoute] = useState(saved.route);
  const canvas = useRef<HTMLCanvasElement>(null);
  const windowRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dlg = windowRef.current;
    dlg?.showModal();
    return () => dlg?.close();
  }, []);
  useEffect(() => {
    const c = canvas.current?.getContext("2d");
    if (!c) return;
    const sample = newRace(car, route);
    sample.distance = 74;
    drawRace(c, sample);
  }, [car, route]);
  const best = saved.records[route];
  return (
    <dialog
      ref={windowRef}
      className="gf-rally-garage"
      aria-label="Yarış garajı"
      onCancel={(e) => {
        e.preventDefault();
        onBack();
      }}
    >
      <div className="gf-rally-bay">
        <div className="gf-rally-preview">
          <canvas width={VIEW_W} height={VIEW_H} ref={canvas} aria-hidden />
          <strong>Garaj</strong>
          {best && <span>En iyi {lapTime(best)}</span>}
        </div>
        <div className="gf-rally-settings">
          <Selector
            name="araba"
            value={CARS[car].name}
            detail={CARS[car].feature}
            cycle={(step) => {
              sounds.tap();
              setCar(move(CAR_IDS, car, step));
            }}
          />
          <Selector
            name="pist"
            value={routeName(route)}
            detail={routeHint(route)}
            cycle={(step) => {
              sounds.tap();
              setRoute(move(ROUTES, route, step));
            }}
          />
          <div className="gf-rally-start">
            <button type="button" onClick={onBack}>
              Sürüşe dön
            </button>
            <button type="button" onClick={() => onRace(car, route)}>
              Yarışa çık <span aria-hidden>▶</span>
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
