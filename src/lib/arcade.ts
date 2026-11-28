export type Cabinet = { slug: string; genre: string; action: string };
export const CABINETS: readonly Cabinet[] = [
  {
    slug: "serit-yarisi",
    genre: "Yarış",
    action: "Virajı al, nitroyu aç ve rakipleri solla.",
  },
  {
    slug: "kup-vadisi",
    genre: "İnşa",
    action: "Kristali kaz, bloğu koy ve kendi köpründen geç.",
  },
  {
    slug: "prizma-kalesi",
    genre: "Birinci şahıs macera",
    action: "Koridorlarda iz sür ve kristal geçidini bul.",
  },
  {
    slug: "fosil-sokagi",
    genre: "Sokak dövüşü",
    action: "Mekanik dinozorların arasından vuruş ve sıçrayışlarla geç.",
  },
  {
    slug: "yorunge-kirici",
    genre: "Uzay uçuşu",
    action: "Kayayı parçala, kristallerin arasından uç.",
  },
  {
    slug: "ada-komutani",
    genre: "Gerçek zamanlı strateji",
    action: "Filonu kur, limanı koru ve kulelere yelken aç.",
  },
  {
    slug: "neon-bolge",
    genre: "Alan kapma",
    action: "Nöbetçiyi atlat, çizgiyi kapat ve alan kazan.",
  },
  {
    slug: "cekirdek-kuryesi",
    genre: "Yerçekimi bulmacası",
    action: "Kayaların altından sıyrıl, çekirdekleri asansöre taşı.",
  },
  {
    slug: "dovus-arenasi",
    genre: "Bire bir dövüş",
    action: "Rakibinin hamlesini oku ve karşılık ver.",
  },
  {
    slug: "pinball-space-cadet",
    genre: "Uzay pinbolu",
    action: "Yayı ger, topu fırlat ve kanatlarla oyunda tut.",
  },
  {
    slug: "gok-adalari",
    genre: "Üç boyutlu platform",
    action: "Ayınla adadan adaya uç ve fenerleri yak.",
  },
];
export function cabinetCover(slug: string) {
  if (slug === "gok-adalari") return "/games/gok-adalari.webp";
  return CABINETS.some((c) => c.slug === slug)
    ? `/games/arcade/${slug}.webp`
    : undefined;
}
