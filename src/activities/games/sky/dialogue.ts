import type { Stage } from "./world";

export const VOYAGE_ENDING = "Yıldız vapuru eve döndü!";
export const VOYAGE_HOME = "Pera, Tıkır ve Köpük iskelede el sallıyor. Altı fenerin ışığında son yolcu da kıyıya çıktı.";
export const FIRST_VOYAGE_STAGE = 3;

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
    done: "İskele ışıkları hazır. Son feneri yakalım, vapur eve dönsün!",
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
    default: return "";
  }
}
