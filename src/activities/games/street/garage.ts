import type { RoadSurface } from "./rallyEngine";

export const CARS = {
  mercan: {
    name: "Mercan GT",
    feature: "Dengeli yol tutuşu",
    paint: "#f37b52",
    cruise: 44,
    turbo: 73,
    shift: 11,
    accel: 3,
    boostTime: 2.7,
    hull: 3,
  },
  simsek: {
    name: "Şimşek RS",
    feature: "En çabuk şerit değiştirir",
    paint: "#fed454",
    cruise: 43,
    turbo: 71,
    shift: 17,
    accel: 4.5,
    boostTime: 2.5,
    hull: 3,
  },
  poyraz: {
    name: "Poyraz E",
    feature: "En hızlı nitro",
    paint: "#80e2fb",
    cruise: 47,
    turbo: 85,
    shift: 9,
    accel: 3.6,
    boostTime: 3.5,
    hull: 3,
  },
  kaya: {
    name: "Kaya 4×4",
    feature: "Dört can ve güçlü tutuş",
    paint: "#82cd8d",
    cruise: 42,
    turbo: 68,
    shift: 10,
    accel: 3.2,
    boostTime: 2.9,
    hull: 4,
  },
  kartal: {
    name: "Kartal Prototip",
    feature: "Uzun düzlükte güçlü motor",
    paint: "#26c4bc",
    cruise: 50,
    turbo: 79,
    shift: 10,
    accel: 3.9,
    boostTime: 2.6,
    hull: 3,
  },
  bora: {
    name: "Bora Ralli",
    feature: "Çevik dört çeker",
    paint: "#e9a94f",
    cruise: 45,
    turbo: 70,
    shift: 13.5,
    accel: 4,
    boostTime: 2.6,
    hull: 3,
  },
  vasak: {
    name: "Vaşak Buggy",
    feature: "Kumda ve çakılda tam tutuş",
    paint: "#ff9962",
    cruise: 43,
    turbo: 72,
    shift: 15,
    accel: 4.7,
    boostTime: 2.5,
    hull: 4,
  },
  kirlangic: {
    name: "Kırlangıç Sprint",
    feature: "İki nitroyla kalkış",
    paint: "#ce8cde",
    cruise: 48,
    turbo: 80,
    shift: 12,
    accel: 4.1,
    boostTime: 3,
    hull: 3,
  },
} as const;
export type CarId = keyof typeof CARS;
export const CAR_IDS: readonly CarId[] = [
  "mercan",
  "simsek",
  "poyraz",
  "kaya",
  "kartal",
  "bora",
  "vasak",
  "kirlangic",
];

export const TRACKS = {
  kiyi: {
    name: "Mercan Kıyısı",
    label: "Palmiye yolunda solla",
    length: 1560,
    seconds: 43,
    surface: "asphalt",
    scenery: 0,
  },
  gecit: {
    name: "Bakır Geçidi",
    label: "Kayalık geçitte viraj al",
    length: 1620,
    seconds: 45,
    surface: "asphalt",
    scenery: 1,
  },
  liman: {
    name: "Gece Limanı",
    label: "Liman ışıklarını takip et",
    length: 1680,
    seconds: 46,
    surface: "asphalt",
    scenery: 2,
  },
  cam: {
    name: "Çam Serpantini",
    label: "Yeşil slalom kapılarından geç",
    length: 1512,
    seconds: 45,
    surface: "gravel",
    scenery: 3,
  },
  buz: {
    name: "Buz Gölü",
    label: "Mavi oklar üzerinde hızlan",
    length: 1872,
    seconds: 49,
    surface: "ice",
    scenery: 4,
  },
  kanyon: {
    name: "Güneş Kanyonu",
    label: "Altın kapılardan süre kazan",
    length: 1740,
    seconds: 39,
    surface: "sand",
    scenery: 5,
  },
  ruzgar: {
    name: "Rüzgâr Deltası",
    label: "Türbinler arasında hız şeridini bul",
    length: 1940,
    seconds: 49,
    surface: "asphalt",
    scenery: 6,
  },
  kemer: {
    name: "Taş Kemer Rallisi",
    label: "Kemerlerde slalom yap",
    length: 1650,
    seconds: 46,
    surface: "gravel",
    scenery: 7,
  },
  lav: {
    name: "Lav Geçidi",
    label: "Rampadan uç, kayaları aş",
    length: 1824,
    seconds: 50,
    surface: "gravel",
    scenery: 8,
  },
  bogaz: {
    name: "Sisli Boğaz",
    label: "İki feneri yak, kalkan kazan",
    length: 1980,
    seconds: 53,
    surface: "asphalt",
    scenery: 9,
  },
} as const satisfies Record<
  string,
  {
    name: string;
    label: string;
    length: number;
    seconds: number;
    surface: RoadSurface;
    scenery: number;
  }
>;
export type TrackId = keyof typeof TRACKS;
export type RouteId = "klasik" | TrackId;
export const ROUTES: readonly RouteId[] = [
  "klasik",
  "cam",
  "buz",
  "kanyon",
  "kiyi",
  "gecit",
  "liman",
  "ruzgar",
  "kemer",
  "lav",
  "bogaz",
];
export const CLASSIC: readonly TrackId[] = ["kiyi", "gecit", "liman"];

const SECTIONS = {
  lav: [
    { name: "Bazalt Sırtı", surface: "gravel" },
    { name: "Kül Ovası", surface: "sand" },
    { name: "Krater Yolu", surface: "asphalt" },
  ],
  bogaz: [
    { name: "Sazlık Kıyısı", surface: "asphalt" },
    { name: "Sis Burnu", surface: "gravel" },
    { name: "Çifte Fener", surface: "asphalt" },
  ],
} as const;

export function sectionAt(track: TrackId, distance: number) {
  if (track !== "lav" && track !== "bogaz") return null;
  const index = Math.min(
    2,
    Math.max(0, Math.floor((distance * 3) / TRACKS[track].length)),
  );
  return SECTIONS[track][index];
}
export const routeName = (id: RouteId) =>
  id === "klasik" ? "Klasik Kupa" : TRACKS[id].name;
export const routeHint = (id: RouteId) =>
  id === "klasik" ? "Kıyıdan limana üç etap" : TRACKS[id].label;

export type Garage = {
  car: CarId;
  route: RouteId;
  records: Partial<Record<RouteId, number>>;
};
export function readGarage(value: unknown): Garage {
  const saved = (
    value && typeof value === "object" ? value : {}
  ) as Partial<Garage>;
  const records: Garage["records"] = {};
  for (const id of ROUTES) {
    const seconds = saved.records?.[id];
    if (typeof seconds === "number" && Number.isFinite(seconds) && seconds > 0)
      records[id] = seconds;
  }
  return {
    car: CAR_IDS.find((id) => id === saved.car) ?? "mercan",
    route: ROUTES.find((id) => id === saved.route) ?? "klasik",
    records,
  };
}

export function lapTime(seconds: number) {
  const hundredths = Math.round(seconds * 100);
  return `${Math.floor(hundredths / 6000)}:${String(Math.floor(hundredths / 100) % 60).padStart(2, "0")},${String(hundredths % 100).padStart(2, "0")}`;
}
