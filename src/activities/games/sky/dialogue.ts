import type { Stage } from "./world";

export const HARBOR_ARRIVAL = "Yıldız vapuru eve döndü!";
export const VOYAGE_ENDING = "Kutup Feneri yeniden yandı!";
export const VOYAGE_HOME = "Poyraz yıldız camını fenere taktı. Açıkta bekleyen üç kayık ışığı gördü. Bak, birer birer limana dönüyorlar!";
export const FIRST_VOYAGE_STAGE = 3;
export const NORTH_VOYAGE_STAGE = 6;

type Friend = NonNullable<Stage["story"]>["friend"];
const FRIENDS = {
  pera: {
    name: "Pera", portrait: "🦉",
    intro: "Ben Pera. Yıldız vapuru siste kaldı. Yel çarklarını döndürüp önünü açalım!",
    goals: ["Sol çarka git", "Sağ çarka git"],
    hints: ["Değirmene bak. Önce soldaki çarka dokun.", "Şimdi sağdaki çarka dokun."],
    steps: ["Sol çark dönüyor!", "İki çark da dönüyor!"],
    done: "Rüzgâr sisi dağıttı. Vapura mağaranın yolunu gösterelim.",
  },
  tikir: {
    name: "Tıkır", portrait: "⛑️",
    intro: "Ben Tıkır. Vapur yolunu yankıdan bulur. Üç ayrı çanı birlikte çalalım!",
    goals: ["Bir çana vur", "İkinci çanı çal", "Son çanı çal"],
    hints: ["Bir çana yaklaş. Turkuaz yumruk düğmesiyle vur.", "Sesi çıkmayan iki çan kaldı.", "Sessiz kalan son çana vur."],
    steps: ["Bir çan çaldı!", "İki çan çaldı!", "Üç çan çaldı!"],
    done: "Üç çanın yankısı vapura ulaştı. Işığı limana taşıyalım.",
  },
  kopuk: {
    name: "Köpük", portrait: "🦦",
    intro: "Ben Köpük. Vapurun kaptanı iskeleyi ışıklardan tanır. Ay, güneş, ay!",
    goals: ["Önce aya bas", "Şimdi güneşe bas", "Kalan aya bas"],
    hints: ["Yerdeki iki aydan birine bas.", "Şimdi güneşin üstüne bas.", "Işığı sönük aya bas."],
    steps: ["Ay yandı!", "Güneş yandı!", "Ay, güneş, ay!"],
    done: "İskele ışıkları hazır. Liman fenerini yakalım, vapur eve dönsün!",
  },
  lila: {
    name: "Lila", portrait: "🐢",
    intro: "Ben Lila. Kutup Feneri için yıldız biçimli bir cam getirdim. Kayığımı mercanların arasından geçirir misin?",
    goals: ["Sol oku bul", "Sağ oku bul", "Kalan sol oku bul"],
    hints: ["Sola bakan oklardan birine bas.", "Şimdi sağa bakan oka bas.", "Sola bakan sönük oku bul. Üstüne bas."],
    steps: ["İlk şamandıra yandı!", "Kayık sağa dönüyor!", "Sol, sağ, sol! Geçit aydınlandı."],
    done: "Kayığı geçitten geçirebilirim. Köprüyü kur, fenerde buluşalım!",
  },
  gumbur: {
    name: "Gümbür", portrait: "🐐",
    intro: "Ben Gümbür. Sis kayalıkları örttü. Kayıklar davullarımı duyarsa yolunu bulur.",
    goals: ["Bir noktalıya vur", "İki noktalıya vur", "Üç noktalıya vur"],
    hints: ["Davulların üstündeki noktaları say. Tek noktalı davula yaklaş ve yumruk at.", "İki noktası olan davulu bulup ona vur.", "Şimdi üç noktalı davula vur."],
    steps: ["Bir nokta, tek vuruş!", "İki noktalı davul çaldı!", "Üç noktalı davul da çaldı!"],
    done: "Dinle! Karşı kıyıdan bir ses geliyor. Poyraz bizi duymuş. Feneri yakıp yanına gidelim!",
  },
  poyraz: {
    name: "Poyraz", portrait: "🦊",
    intro: "Ben Poyraz. Üç kayık karanlıkta bekliyor. Camı fenere takmam için bana ışıkla ve sesle işaret ver.",
    goals: ["Aya bas", "Güneşe bas", "Yıldızlı gonga vur"],
    hints: ["Yerdeki ayı bul. Üstüne basarak yak.", "Sırada güneş var. Üstüne bas.", "Son işaret sesli! Yıldızlı gonga yaklaş ve yumruk at."],
    steps: ["Ay ışık verdi!", "Güneş de yandı!", "Yıldızın sesini duydum!"],
    done: "Camı yukarı taşıyorum. Köprüyü tamamla, fener elmasını ışığa kavuştur!",
  },
} as const;

export function friendDialogue(friend: Friend, count: number) {
  const script = FRIENDS[friend];
  return {
    name: script.name, portrait: script.portrait, intro: script.intro,
    goal: script.goals[count], hint: script.hints[count] ?? script.done,
    step: script.steps[count - 1], done: script.done,
  };
}

export function islandMessage(index: number) {
  switch (index) {
    case 0: return "Süzülme kanadın açıldı!";
    case 2: return "Işığı gören baykuş Pera, kanadının altından ıslak bir harita çıkarıyor. “Yıldız vapuru siste kaldı. Benimle gel!”";
    case 3: return "Sis açılınca mağaranın ağzı göründü. İçeriden köstebek Tıkır sesleniyor. “Vapurun çanlarımı duyması gerek!”";
    case 4: return "Vapurun düdüğü çanlara karşılık verdi. Su samuru Köpük iskelede bekliyor. “Buradayız kaptan! Işıkları yakalım!”";
    case 5: return "Vapurdan deniz kaplumbağası Lila indi. Sırtında yıldız biçimli bir cam var. “Kutup Feneri söndü. Bu camı oraya götürelim!”";
    case 6: return "Lila kayığı mercanların arasından geçirdi. Kayalıklarda bir çift boynuz göründü. Dağ keçisi Gümbür davuluna vurup sizi çağırıyor.";
    case 7: return "Son gümbürtüye karlı kıyıdan bir ses karşılık verdi. Kutup tilkisi Poyraz fenerin kapısını açtı. “Yıldız camını getirdiniz mi?”";
    default: return "";
  }
}
