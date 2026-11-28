"use client";
import { useEffect, useRef, useState } from "react";
import { sounds } from "@/lib/sounds";
import { move, Selector } from "../street/garageSelect";
import "../street/garage.css";
import {
  CIRCUIT_HINT,
  CIRCUIT_IDS,
  CIRCUIT_NAMES,
  type CircuitId,
} from "./circuit";
import { GP_CARS, newPrix, timeStamp, type PrixCar } from "./race";
import { PRIX_CARS, type PrixGarageState } from "./garage";
import { renderPrix } from "./view";
export function PrixGarage({
  saved,
  coast,
  back,
  drive,
}: {
  saved: PrixGarageState;
  coast: HTMLImageElement | null;
  back: () => void;
  drive: (car: PrixCar, track: CircuitId) => void;
}) {
  const [car, setCar] = useState(saved.car),
    [track, setTrack] = useState(saved.track);
  const dialog = useRef<HTMLDialogElement>(null),
    preview = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const d = dialog.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  useEffect(() => {
    const c = preview.current?.getContext("2d");
    if (!c) return;
    const s = newPrix(track, car);
    s.distance =
      track === "fener"
        ? 42
        : Math.round(0.14 * (track === "kemer" ? 900 : 1000)) - 32;
    s.rivals = [];
    renderPrix(c, s, coast, false);
  }, [car, track, coast]);
  return (
    <dialog
      ref={dialog}
      className="gf-rally-garage"
      aria-label="Viraj GP garajı"
      onCancel={(e) => {
        e.preventDefault();
        back();
      }}
    >
      <div className="gf-rally-bay">
        <div className="gf-rally-preview">
          <canvas width={640} height={300} ref={preview} aria-hidden />
          <strong>Garaj</strong>
          {saved.records[track] && (
            <span>En iyi {timeStamp(saved.records[track])}</span>
          )}
        </div>
        <div className="gf-rally-settings">
          <Selector
            name="araba"
            value={GP_CARS[car].name}
            detail={GP_CARS[car].hint}
            cycle={(n) => {
              sounds.tap();
              setCar(move(PRIX_CARS, car, n));
            }}
          />
          <Selector
            name="pist"
            value={CIRCUIT_NAMES[track]}
            detail={CIRCUIT_HINT[track]}
            cycle={(n) => {
              sounds.tap();
              setTrack(move(CIRCUIT_IDS, track, n));
            }}
          />
          <div className="gf-rally-start">
            <button type="button" onClick={back}>
              Sürüşe dön
            </button>
            <button type="button" onClick={() => drive(car, track)}>
              Yarışa çık ▶
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
