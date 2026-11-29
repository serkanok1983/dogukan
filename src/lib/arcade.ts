export type Cabinet = { slug: string; genre: string; action: string; interactiveMusic?: boolean };
export const CABINETS: readonly Cabinet[] = [
  {
    slug: "sapan-kalesi",
    genre: "Fizik yıkım",
    action: "Sapanı gerip yörüngeyi ayarla, kuleleri devir ve dostları kurtar.",
  },
  {
    slug: "buharli-ekspres",
    genre: "Üç boyutlu tren",
    action: "Makasları çevir, köprüyü indir ve vagonları istasyonlara ulaştır.",
  },
  {
    slug: "kurtarma-helikopteri",
    genre: "Hava kurtarma",
    action: "Denizden su alıp kıvılcımları söndür, halatla dostları piste taşı.",
  },
  {
    slug: "melodi-bilyeleri",
    genre: "Müzikli parkur",
    action: "Ahşap olukları çevir, cam bilyeleri çanlardan geçirip huniye indir.",
  },
  {
    slug: "mercan-denizaltisi",
    genre: "Sualtı keşfi",
    action: "Fenerinle deniz canlılarını aydınlat, kıskaçla batık hazineleri çıkar.",
  },
  { slug: "royal-match", genre: "Taş eşleştirme", action: "Taşları eşleştir, bahçeyi onar ve Ay Işığı Avlusu’nun fenerlerini yak." },
  { slug: "labirent", genre: "Yeraltı keşfi", action: "Sarnıçta dolaş, çarkı çevir ve su kapısından çık." },
  { slug: "hazine-haritasi", genre: "Ada keşfi", action: "Pusulayı izle, adada dolaş, işareti bulunca kaz." },
  { slug: "viraj-gp", genre: "Pist yarışı", action: "Gazı tut, ok yönüne dokun, turuncu işarette frenle." },
  {
    slug: "ritim-rihtimi",
    genre: "Ritim",
    action: "Şekil çizgiye varınca vur, üç çalgıyla limanı çaldır.",
    interactiveMusic: true,
  },
  {
    slug: "serit-yarisi",
    genre: "Yarış",
    action: "Garajdan arabanı ve pistini seç, nitroyla rakibini geç.",
  },
  {
    slug: "kup-vadisi",
    genre: "İnşa",
    action: "Ağaç kes, kazmanı yap, madene in ve kendi evini kur.",
  },
  {
    slug: "prizma-kalesi",
    genre: "Birinci şahıs macera",
    action: "Kristalle kalkanını doldur, gözcüleri geç ve çıkışı bul.",
  },
  {
    slug: "fosil-sokagi",
    genre: "Sokak dövüşü",
    action: "Dinozorun altın işaretini yakala, zıplayıp karşı vuruş yap.",
  },
  {
    slug: "yorunge-kirici",
    genre: "Uzay uçuşu",
    action: "Kayaları parçala, yaklaşan parçayı kalkanla geri yansıt.",
  },
  {
    slug: "ada-komutani",
    genre: "Gerçek zamanlı strateji",
    action: "Filonu kur, kuleleri ele geçir ve limana destek sağla.",
  },
  {
    slug: "neon-bolge",
    genre: "Alan kapma",
    action: "Kar tanesini çevrele, nöbetçileri dondur ve alan kazan.",
  },
  {
    slug: "cekirdek-kuryesi",
    genre: "Yerçekimi bulmacası",
    action: "Düşen kayadan son anda sıyrıl ve çekirdekleri asansöre taşı.",
  },
  {
    slug: "dovus-arenasi",
    genre: "Bire bir dövüş",
    action: "Rakibinin hamlesini oku, son anda gard al ve karşılık ver.",
  },
  {
    slug: "pinball-space-cadet",
    genre: "Uzay pinbolu",
    action: "Topu kanatlarla yönlendir, üç yıldızı yakıp bonusu al.",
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
