import { numberWord } from "@/activities/engine/numbers";
import { routeActionAt, type IslandStory } from "./story";

export const HARBOR_ARRIVAL = "Yıldız vapuru eve döndü!";
export const POLAR_ARRIVAL = "Kutup Feneri yeniden yandı!";
export const GARDEN_ARRIVAL = "Şafak Bahçesi çiçek açtı!";
export const VOYAGE_ENDING = "Ay Atlası ışıldadı!";
export const VOYAGE_HOME = "Ay ışığı çiy merceğinden geçti. Şafak Bahçesi'nde beyaz tomurcuk açıldı! Kıvıl, ay çiçeğinin yaprağına konup ışığını söndürdü.";
export const FIRST_VOYAGE_STAGE = 3;
export const NORTH_VOYAGE_STAGE = 6;
export const SEED_VOYAGE_STAGE = 9;
export const MOON_VOYAGE_STAGE = 12;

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
  kivil: {
    name: "Kıvıl", portrait: "✨",
    intro: "Ben ateş böceği Kıvıl. Arkadaşlarım çiçek fenerlerinde uyuyor. Onları uyandırırsak bize çiyin yolunu gösterirler.",
    goals: ["İki noktalı sola vur", "Üç noktalı sola bas", "Sağa iki kez vur"],
    hints: ["İki ok da sola bakıyor. İki noktası olan feneri bul. Ona iki kez vur.", "Şimdi üç noktalı sol basamağa git. Üstünde zıplayıp inerek üç basışı tamamla.", "Sağa bakan feneri bul. İki kez vur."],
    steps: ["İlk fenerden bir ışık yükseldi!", "İkinci sürü de uyandı!", "Koru ışıl ışıl!"],
    done: "Ateş böcekleri çiyin yolunu çizdi. Köprüyü kurup onların peşinden gidelim!",
  },
  damla: {
    name: "Damla", portrait: "🐸",
    intro: "Ben ağaç kurbağası Damla. Ay ışığını bahçeye çevirmek için merceğimi çiyle doldurmalıyız.",
    goals: ["Sağa üç kez vur", "Solda önce bas", "Sağa dört kez bas"],
    hints: ["Sağa bakan üç noktalı kapağa üç kez vur.", "İki noktalı sol işareti bul. Önce üstüne bas, sonra orada durup bir yumruk vur.", "Sağdaki dört noktalı basamağa dört kez bas. Her inişinde bir damla akacak."],
    steps: ["İlk oluk açıldı!", "Çiy kemerden geçti!", "Mercek çiyle doldu!"],
    done: "Mercekte ayın resmini görüyorum! Feneri yakıp merceği gözlemevine götürelim.",
  },
  hilal: {
    name: "Hilal", portrait: "🦇",
    intro: "Ben yarasa Hilal. Ay Atlası'nın halkalarını sırayla çevirelim. Çiy merceği ışığı doğru çiçeğe düşürsün.",
    goals: ["Solda önce vur", "Üç noktalı sağa bas", "İki noktalı sağa vur", "Solda önce bas"],
    hints: ["İki noktalı sol işarete vur. Sonra üstüne bas. Üstündeysen zıplayıp yeniden in.", "İki sağ ok var. Üç noktalı olanı seç. Sırasıyla bas, vur, bas.", "İki noktalı sağ işareti bul. Ona iki kez vur.", "Dört noktalı sol işarette önce iki kez bas. Ardından iki kez vur."],
    steps: ["İlk halka döndü!", "İkinci halka yerine oturdu!", "Üçüncü halka da hizalandı!", "Atlas ay çiçeğini gösteriyor!"],
    done: "Bütün halkalar yerinde! Son fenerde merceğe ışık verelim.",
  },
} as const;

export function friendDialogue(story: IslandStory, count: number, routeCount: number) {
  const script = FRIENDS[story.friend];
  const mark = story.marks[count];
  const route = mark?.route;
  let goal: string | undefined = script.goals[count];
  let hint: string = script.hints[count] ?? script.done;
  if (route && routeCount > 0) {
    const move = routeActionAt(route, routeCount) === "step" ? "bas" : "vur";
    const marker = `${numberWord(route.count)} noktalı ${mark.symbol === "left" ? "sol" : "sağ"} işaret`;
    if (route.pattern) {
      goal = `Şimdi ${move}`;
      const order = route.pattern.slice(routeCount).map(action => action === "step" ? "Bas" : "Vur");
      hint = `${marker}te kalan hareketleri yap. ${order.join(", ")}.${move === "bas" ? " Üstündeysen zıplayıp in." : ""}`;
    } else {
      goal = `${mark.symbol === "left" ? "Sola" : "Sağa"} ${numberWord(route.count - routeCount)} kez daha ${move}`;
      hint = story.actionHints ? `${marker}i bul. ${goal}.` : `${goal}.`;
    }
  }
  return {
    name: script.name, portrait: script.portrait, intro: script.intro,
    goal, hint, step: script.steps[count - 1], done: script.done,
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
    case 11: return "Polen ilk çiçeğe kondu. Bir tek beyaz tomurcuk kapalı kaldı. Yanında minicik bir ışık yandı. “Ben Kıvıl. Bu bir ay çiçeği! Gel, ona ay ışığını getirelim.”";
    case 12: return "Ateş böceklerinin ışığı yapraklardaki çiyde parladı. Kemerin üstünden Damla seslendi. “Ay ışığını toplayabilirim. Bana biraz çiy getirir misin?”";
    case 13: return "Damla merceği Hilal'e uzattı. Yarasa, kubbenin kapısını kanadıyla açtı. “Bahçeyi bulmak için Ay Atlası'nı çevirelim!”";
    default: return "";
  }
}
