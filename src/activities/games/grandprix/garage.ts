import { CIRCUIT_IDS, type CircuitId } from "./circuit";
import { GP_CARS, type PrixCar } from "./race";
export type PrixGarageState = {
  car: PrixCar;
  track: CircuitId;
  records: Partial<Record<CircuitId, number>>;
};
export const PRIX_CARS = Object.keys(GP_CARS) as PrixCar[];
export function readPrixGarage(value: unknown): PrixGarageState {
  const data = (
    value && typeof value === "object" ? value : {}
  ) as Partial<PrixGarageState>;
  const records: PrixGarageState["records"] = {};
  for (const track of CIRCUIT_IDS) {
    const time = data.records?.[track];
    if (typeof time === "number" && time > 0 && Number.isFinite(time))
      records[track] = time;
  }
  return {
    car: PRIX_CARS.find((k) => k === data.car) ?? "mercan",
    track: CIRCUIT_IDS.find((k) => k === data.track) ?? "fener",
    records,
  };
}
