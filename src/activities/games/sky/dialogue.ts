import { numberWord } from "@/activities/engine/numbers";
import type { IslandStory } from "./story";

export const HARBOR_ARRIVAL = "Yıldız vapuru eve döndü!";
export const POLAR_ARRIVAL = "Kutup Feneri yeniden yandı!";
export const VOYAGE_ENDING = "Şafak Bahçesi çiçek açtı!";
export const VOYAGE_HOME = "Polen ilk çiçeğe kondu. Mavi'nin kayıkla getirdiği, Talaş'ın balonla taşıdığı tohumlar artık rengârenk bir bahçe!";
export const FIRST_VOYAGE_STAGE = 3;
export const NORTH_VOYAGE_STAGE = 6;
export const SEED_VOYAGE_STAGE = 9;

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
  mavi: {
    name: "Mavi", portrait: "🪶",
    intro: "Ben balıkçıl Mavi. Kayığımda çiçek tohumları var. Su kapaklarını sırayla açalım!",
    goals: ["Sola bir kez vur", "Sağa iki kez vur", "Sola üç kez vur"],
    hints: ["Sola bakan tek noktalı tokmağı bul. Ona bir kez vur.", "Sağa bakan tokmağa git. İki noktası var. İki kez vur.", "Sola bakan üç noktalı tokmağı bul. Üç kez vur."],
    steps: ["İlk kapak açıldı!", "İkinci kapak açıldı!", "Üç kapak da açık!"],
    done: "Kayığım sazların arasından geçiyor. Köprüyü kurup feneri yak, tersanede buluşalım!",
  },
  talas: {
    name: "Talaş", portrait: "🦫",
    intro: "Ben kunduz Talaş. Şafak Bahçesi bulutların üstünde! Balonun sepetini sağlamlaştır, tohumları uçuralım.",
    goals: ["Sağa iki kez vur", "Sola bir kez vur", "Sağa üç kez vur"],
    hints: ["Sağa bakan iki noktalı perçini bul. Yerine oturması için iki kez vur.", "Sola bakan tek noktalı perçine bir kez vur.", "Sağa bakan üç noktalı perçine üç kez vur."],
    steps: ["İlk perçin yerinde!", "Sepetin sapı sağlam!", "Sepet uçuşa hazır!"],
    done: "Tohumlar sepette! Karşı kıyıdaki feneri yak da balon bahçeye yol alsın.",
  },
  polen: {
    name: "Polen", portrait: "🐝",
    intro: "Ben Polen. Tohumlar geldi! Önce toprağı hazırlayalım, sonra yağmuru çağıralım.",
    goals: ["Sola üç kez bas", "Sağdaki çana vur", "Sola iki kez bas"],
    hints: ["Sola bakan üç noktalı basamağa bas. Üstünde zıplayıp yeniden inerek üçü tamamla.", "Şimdi sağa bakan yağmur çanına bir kez vur.", "Sola bakan iki noktalı son basamağa iki kez bas. Üstünde zıplayabilirsin."],
    steps: ["Tohumlar toprağa girdi!", "Yağmur çanı çaldı!", "Filizler başını kaldırdı!"],
    done: "Suyu içtiler. Son feneri yak, çiçekler ışığa açılsın!",
  },
} as const;

export function friendDialogue(story: IslandStory, count: number, routeCount: number) {
  const script = FRIENDS[story.friend];
  const mark = story.marks[count];
  const remaining = mark?.route && routeCount > 0
    ? `${mark.symbol === "left" ? "Sola" : "Sağa"} ${numberWord(mark.route.count - routeCount)} kez daha ${mark.route.action === "step" ? "bas" : "vur"}`
    : null;
  return {
    name: script.name, portrait: script.portrait, intro: script.intro,
    goal: remaining ?? script.goals[count],
    hint: remaining ? `${remaining}.` : script.hints[count] ?? script.done,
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
    case 8: return "Üç kayık, Poyraz'ın ışığını izleyip kıyıya döndü. Birinden balıkçıl Mavi seslendi. “Şafak Bahçesi'nin tohumları bende! Sazların arasından geçmeme yardım eder misin?”";
    case 9: return "Kayık son kapağı da geçti. Kunduz Talaş, iskeleye bir balon bağlamış. “Tohumları bulutların üstüne çıkarabilirim. Ama sepetim gevşek!”";
    case 10: return "Balon tohum sepetiyle havalandı. Bulutların üstünde bir arı kanat çırpıyor. “Ben Polen! Bahçe burada!”";
    default: return "";
  }
}
