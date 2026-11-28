import { numberWord } from "@/activities/engine/numbers";
import { routeActionAt, type IslandStory, type RouteAction, type StoryMark, type StoryRoute } from "./story";
import type { Vec3 } from "./world";

export const HARBOR_ARRIVAL = "Yıldız vapuru eve döndü!";
export const POLAR_ARRIVAL = "Kutup Feneri yeniden yandı!";
export const GARDEN_ARRIVAL = "Şafak Bahçesi çiçek açtı!";
export const MOON_ARRIVAL = "Ay Atlası ışıldadı!";
export const TIDE_ARRIVAL = "Yavrular denize ulaştı!";
export const POST_ARRIVAL = "Mektuplar havalandı!";
export const DELIVERY_ARRIVAL = "Üç mektup yerine ulaştı!";
export const WEATHER_VOYAGE_STAGE = 24;
export const VOYAGE_ENDING = "Fırtına sancağı yükseldi!";
export const VOYAGE_HOME = "Pupa, kırmızı sancağı gören balıkçı teknelerini saydı. Üçü de rüzgâr dönmeden Yakamoz Kulesi'nin limanına vardı.";
export const FIRST_VOYAGE_STAGE = 3;
export const NORTH_VOYAGE_STAGE = 6;
export const SEED_VOYAGE_STAGE = 9;
export const MOON_VOYAGE_STAGE = 12;
export const TIDE_VOYAGE_STAGE = 15;
export const KITE_VOYAGE_STAGE = 18;
export const DELIVERY_VOYAGE_STAGE = 21;

const arrows: Partial<Record<StoryMark["symbol"], { name: string; toward: string }>> = {
  left: { name: "sol", toward: "Sola" }, right: { name: "sağ", toward: "Sağa" },
  forward: { name: "ileri", toward: "İleri" }, back: { name: "geri", toward: "Geri" },
};

const ordinals = ["İlk", "İkinci", "Üçüncü", "Dördüncü", "Beşinci", "Altıncı"];
const picture = (action: RouteAction) => action === "step" ? "ayak izi" : "yumruk";
const starSide = (route: StoryRoute) => route.readFrom === "end" ? "sağda" : "solda";

function spokenMoves(route: StoryRoute, from = 0) {
  const moves = Array.from({ length: route.count - from }, (_, i) =>
    routeActionAt(route, from + i) === "step" ? "bas" : "vur");
  const phrase = (words: string[]) => {
    const line = words.join(", ");
    return line.charAt(0).toUpperCase() + line.slice(1) + ".";
  };
  return moves.length === 6 ? `${phrase(moves.slice(0, 3))} ${phrase(moves.slice(3))}` : phrase(moves);
}

function firstDifference(first: StoryRoute, second: StoryRoute) {
  for (let i = 0; i < first.count; i++) {
    if (routeActionAt(first, i) !== routeActionAt(second, i)) return i;
  }
  return -1;
}

/** Read the physical sign the child approached, including its full left-to-right sequence. */
export function nearbySign(story: IslandStory, player: Vec3) {
  let nearest: StoryMark | undefined;
  let reach = 2.45;
  for (const mark of story.marks) {
    const distance = Math.hypot(player.x - mark.x, player.z - mark.z);
    if (Math.abs(player.y - mark.y) < 0.7 && distance <= reach) {
      nearest = mark;
      reach = distance;
    }
  }
  if (!nearest?.route?.pattern) return;
  const direction = arrows[nearest.symbol];
  if (!direction) return;
  const description = `Yanındaki ${direction.name} okta ${numberWord(nearest.route.count)} nokta var.`;
  if (nearest.route.readFrom) {
    const route = nearest.route;
    const sequence = Array.from({ length: route.count }, (_, beat) => picture(routeActionAt(route, beat)));
    return `${description} Yıldız ${starSide(route)}. Yıldızdan başlayınca ${sequence.join(", ")} görünüyor.`;
  }
  return `${description} Soldan sağa ${nearest.route.pattern.map(picture).join(", ")} görünüyor.`;
}

export function compareArrows(touched?: StoryMark, wanted?: StoryMark): string | undefined {
  if (!touched?.route || !wanted?.route || touched === wanted) return;
  const here = arrows[touched.symbol]?.name, next = arrows[wanted.symbol]?.name;
  if (!here || !next) return;
  const dots = numberWord(touched.route.count);
  if (here === next && touched.route.count === wanted.route.count) {
    if (touched.route.readFrom && wanted.route.readFrom && touched.route.readFrom !== wanted.route.readFrom) {
      return `İki okta da ${dots} nokta var. Burada yıldız ${starSide(touched.route)}. Yıldızı ${starSide(wanted.route)} olan oku bul.`;
    }
    const beat = firstDifference(wanted.route, touched.route);
    if (beat < 0) return;
    const seen = picture(routeActionAt(touched.route, beat)), needed = picture(routeActionAt(wanted.route, beat));
    const from = wanted.route.readFrom ? "Yıldızdan başla. " : "";
    return `İki okta da ${dots} nokta var. ${from}${ordinals[beat]} resme bak. Burada ${seen} var. Aradığın resim ${needed}.`;
  }
  if (here === next) return `İkisi de ${here} ok. Bu okta ${dots} nokta var. Aradığın okta ${numberWord(wanted.route.count)} nokta var.`;
  if (touched.route.count === wanted.route.count) return `İkisinde de ${dots} nokta var. Bu ${here} ok. Şimdi ${next} oku bul.`;
  return `Bu ${dots} noktalı ${here} ok. Sıradaki ${numberWord(wanted.route.count)} noktalı ${next} ok.`;
}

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
  kiskac: {
    name: "Kıskaç", portrait: "🦀",
    intro: "Ben yengeç Kıskaç. Lila'nın kumsalına su geliyor. Şamandıraları kaldırırsak kuru yolun nerede olduğunu görürüz.",
    goals: ["İki noktalı ileri oku bul", "Üç noktalı ileri oku bul", "Sağ oku bul"],
    hints: [
      "İki ok da ileriyi gösteriyor. Ucu yukarı bakan, iki noktalı oku bul. Önce vur, sonra işarete bas.",
      "Öteki ileri oka git. Üç noktası var. Bas, vur, bas. Yine basmak için zıplayıp inebilirsin.",
      "Sağa bakan üç noktalı oku bul. İki kez vur, sonra bas.",
    ],
    steps: ["İlk şamandıra sudan çıktı!", "İkinci şamandıra da yüzüyor!", "Üç şamandıra kuru yolu gösteriyor!"],
    done: "Kuru yolu bulduk. Ama mağaranın içi karanlık! Köprüyü kurup İnci'ye gidelim.",
  },
  inci: {
    name: "İnci", portrait: "🦦",
    intro: "Ben su samuru İnci. Ay ışığını şu sedef aynalardan geçirelim. Bak, mağaranın duvarında nereye düştüğünü göreceksin!",
    goals: ["Üç noktalı geri oku bul", "Sol oku bul", "Dört noktalı geri oku bul", "İleri oku bul"],
    hints: [
      "Ucu aşağı bakan ok geriyi gösterir. Üç noktalı geri oku bul. Bas, vur, bas.",
      "Dört noktalı sol oku bul. Önce vur. İki kez bas, sonra yine vur.",
      "İlk kıyıya geri dön. Bu kez dört noktalı geri oku bul. İki kez bas, iki kez vur.",
      "Üç noktalı ileri oka git. Vur, bas, vur.",
    ],
    steps: ["İlk aynada ayı görüyorum!", "Işık ikinci aynaya sıçradı!", "Üçüncü ayna da ışığı yakaladı!", "Bir ışık çizgisi mağaradan çıktı!"],
    done: "Işık yolunu buldu! Bak, kayalığın tepesinde Yel bize kanat sallıyor.",
  },
  yel: {
    name: "Yel", portrait: "🪶",
    intro: "Ben deniz papağanı Yel. Kumsalı buradan görüyorum. Dört çanı çalalım, Lila yavruların suya ulaştığını duysun!",
    goals: ["Sağ oku bul", "İleri oku bul", "Geri oku bul", "Beş noktalı sol oku bul"],
    hints: [
      "Üç noktalı sağ oka git. Bas, vur, bas.",
      "İki okta da dört nokta var. Önce ileriyi gösteren oku bul. Vur, bas, vur, bas.",
      "Şimdi dört noktalı geri oku bul. Bas, iki kez vur, sonra bas.",
      "Beş noktalı sol oka git. Bir bas, bir vur. Bir bas, bir vur. Son kez bas!",
    ],
    steps: ["İlk çanın sesi kumsala ulaştı!", "İkinci çan da çınladı!", "Üçüncü çana dalgalar eşlik ediyor!", "Son çan çaldı! Yavrular kıyıda!"],
    done: "Kumlardaki minik izleri görüyor musun? Son fenere gel, kıyıya birlikte bakalım.",
  },
  puskul: {
    name: "Püskül", portrait: "🐭",
    intro: "Ben tarla faresi Püskül. Lila üç mektup çizmiş. Gel, her mektup için bir uçurtma hazırlayalım!",
    goals: ["Sağda önce vur", "Sağda önce bas", "Dört noktalı ileri ok"],
    hints: [
      "İki sağ okta da üç nokta var. İlk resmi yumruk olanı seç. Vur, bas, vur. Tabelaya yaklaş. Görev kartımda resimlerin sırasını görebilirsin.",
      "Öteki sağ oka git. İlk resmi ayak izi. Bas, vur, bas.",
      "Dört noktalı ileri oku bul. Önce iki kez bas, sonra iki kez vur.",
    ],
    steps: ["İlk uçurtmanın ipi açıldı!", "İkinci uçurtmanın kuyruğu hazır!", "Üç uçurtmanın da ipi hazır!"],
    done: "İpleri çözdük ama uçurtmalar çimenlerde yatıyor. Şu teraslarda rüzgâr var. Oraya gidelim!",
  },
  seksek: {
    name: "Seksek", portrait: "🐇",
    intro: "Ben dağ tavşanı Seksek. Kulaklarımda rüzgârın sesini duyuyorum. Şu dört kanadı çevirirsek uçurtmalar yükselir!",
    goals: ["İkinci resim yumruk", "Beş noktalı sol ok", "İki ayak iziyle başla", "Dört noktalı ileri ok"],
    hints: [
      "İki geri ok da dört noktalı. İkisi de ayak iziyle başlıyor. İkinci resmi yumruk olanı bul. Bas, vur, bas, bas.",
      "Bir sonraki terasa çık. Beş noktalı sol okta vur, bas, vur, vur, bas.",
      "İlk terasa geri dön. Bu kez iki ayak iziyle başlayan geri oku bul. Bas, bas, vur, bas.",
      "Yukarıdaki dört noktalı ileri oku bul. Vur, bas. Bir kez daha vur, bas.",
    ],
    steps: ["İlk kanat rüzgârı yakaladı!", "İkinci kanat dönüyor!", "Üçüncü kanat da döndü!", "Rüzgâr postaneye ulaştı!"],
    done: "Bak, postanenin bayrağı dalgalanıyor! Mektupları leylek Zarf'a götürelim.",
  },
  zarf: {
    name: "Zarf", portrait: "✉️",
    intro: "Ben leylek Zarf. Üç mektubu uçurtmalarına taktım. Mandalları sırayla aç, haber gökten gitsin!",
    goals: ["Üç noktalı ileri ok", "Üçüncü resim yumruk", "Üçüncü resim ayak izi", "Altı noktalı sağ ok"],
    hints: [
      "Üç noktalı ileri oku bul. İki kez bas, bir kez vur.",
      "İki sol okta da dört nokta var. Üçüncü resmi yumruk olanı bul. Bas, vur, vur, bas.",
      "Öteki sol oka geç. Üçüncü resmi ayak izi. Bas, vur, bas, vur.",
      "Altı noktalı sağ oku bul. Üç hareketi iki kez yapacağız. Bas, vur, vur. Bas, vur, vur!",
    ],
    steps: ["İlk mandal açıldı!", "İkinci mandal da açık!", "Mektuplar rüzgârı bekliyor!", "Uçurtmalar göğe yükseldi!"],
    done: "Fenerde buluşalım. Oradan üç mektubun da uçuşunu görebiliriz!",
  },
  ipek: {
    name: "İpek", portrait: "🌊",
    intro: "Ben vatoz İpek. İlk uçurtma koyun üstünde dönüyor. İpini şu halkalara bağlayalım da Kıskaç mektubuna kavuşsun!",
    goals: ["Soldaki yıldızdan başla", "Sağdaki yıldızdan başla", "Dört noktalı ileri ok"],
    hints: [
      "İki sağ okta da üç nokta var. Yıldızı solda olanı bul. Yıldızın yanındaki resimden başla.",
      "Şimdi öteki sağ oka git. Resimler aynı ama yıldız sağda. Bu kez sağdan sola git.",
      "Dört noktalı ileri oku bul. Soldaki yıldızdan başla.",
    ],
    steps: ["İlk halka ipi tuttu!", "Uçurtma suya yaklaştı!", "Kıskaç ilk mektubu aldı!"],
    done: "Kıskaç resme bakıp kıskaçlarını şaklattı! İkinci uçurtma şelaleye gidiyor. Köprüyü geçip onu izleyelim.",
  },
  cise: {
    name: "Çise", portrait: "🪶",
    intro: "Ben yalıçapkını Çise. İnci aşağıda bizi bekliyor. Su kapaklarını açalım ki uçurtmasının ipi çağlayana takılmasın.",
    goals: ["Geri okta yıldızı bul", "Beş noktalı sol ok", "İlk kıyıya geri dön", "İleri okta sağdan başla"],
    hints: [
      "İki geri ok da dört noktalı. Yıldızı sağda olanı seç. Sağdan sola git.",
      "Orta kıyıdaki beş noktalı sol oku bul. Yıldız solda.",
      "İlk kıyıya geri dön. Bu kez yıldızı solda olan geri oku bul.",
      "Yüksek kıyıda dört noktalı ileri oku bul. Sağdaki yıldızdan başla.",
    ],
    steps: ["İlk kapaktan su aktı!", "İkinci su yolu açıldı!", "Uçurtmanın ipi serbest!", "İnci mektubunu yakaladı!"],
    done: "İnci resimdeki üç yavruyu sayıyor. Şu son uçurtmaya bak! Hava kararmadan onu kuleye götürelim.",
  },
  pupa: {
    name: "Pupa", portrait: "🪽",
    intro: "Ben albatros Pupa. Üç tekne açığa çıktı. Rüzgâr dönerken dört işareti sırayla çalıştırıp onlara sancağı gösterelim!",
    goals: ["Üç noktalı sağ oku bul", "İleri okta sağdan başla", "İleri okta soldan başla", "Sol oktaki beş işareti yap"],
    hints: ["İlk kıyıdaki sağ okta üç nokta var. Soldaki yıldızdan başla.", "Orta kıyıda iki ileri ok var. Önce yıldızı sağda olanı bul.", "Aynı kıyıda öteki ileri oku bul. Bu kez yıldız solda.", "Yukarıdaki sol okta beş resim var. Sağdaki yıldızdan sola doğru git."],
    steps: ["İlk yelken rüzgârı tuttu!", "Doğu ipi gerildi!", "Batı ipi de gerildi!", "İşaret hazır. Sancağı çekelim!"],
    done: "Fenerden limana bak. Kırmızı sancağı gören tekneler dönüyor!",
  },
  cakil: {
    name: "Çakıl", portrait: "🦭",
    intro: "Ben fok Çakıl. Bak, Hilal'in uçurtması karanlıkta da görünüyor! Kuleyi yakalım, Hilal mektubunu burada bulsun.",
    goals: ["İleri okta sağdan başla", "Yıldızın yanında yumruk", "Yıldızın yanında ayak izi", "Altı noktalı sağ ok"],
    hints: [
      "Üç noktalı ileri oku bul. Sağdaki yıldızdan sola doğru git.",
      "İki sol ok da beş noktalı. İkisinde de yıldız sağda. Yıldızın yanında yumruk olanı seç.",
      "Öteki beş noktalı sol oka git. Sağdaki yıldızın yanında ayak izi var.",
      "Altı noktalı sağ oku bul. Yıldız sağda. Oradan başlayıp her harekette bir sola geç.",
    ],
    steps: ["Kabuk penceresi parladı!", "İnci penceresi de yandı!", "Hilal kulenin üstünde dönüyor!", "Ay penceresi yandı! Hilal mektubunu aldı!"],
    done: "Fenerin yanına gel. Üç pencereyi birden görebilirsin!",
  },
} as const;

export function friendDialogue(story: IslandStory, count: number, routeCount: number) {
  const script = FRIENDS[story.friend];
  const mark = story.marks[count];
  const route = mark?.route;
  let goal: string | undefined = script.goals[count];
  let hint: string = script.hints[count] ?? script.done;
  if (route?.readFrom && routeCount === 0) hint = `${hint} ${spokenMoves(route)}`;
  if (route && routeCount > 0) {
    const move = routeActionAt(route, routeCount) === "step" ? "bas" : "vur";
    const arrow = arrows[mark.symbol];
    if (route.pattern) {
      goal = `Şimdi ${move}`;
      const marker = `${numberWord(route.count)} noktalı ${arrow ? `${arrow.name} okta` : "işarette"}`;
      hint = `${marker} kalan hareketleri yap. ${spokenMoves(route, routeCount)}${move === "bas" ? " Üstündeysen zıplayıp in." : ""}`;
      if (route.readFrom) hint = `Yıldız ${starSide(route)}. Bu ${hint}`;
      const twin = story.marks.find(other => other !== mark && other.symbol === mark.symbol && other.route?.count === route.count);
      if (twin?.route && twin.route.readFrom === route.readFrom) {
        const beat = firstDifference(route, twin.route);
        if (beat >= 0) hint = `${route.readFrom ? "Yıldızdan say. " : ""}${ordinals[beat]} resmi ${picture(routeActionAt(route, beat))} olan oku bul. ${hint}`;
      }
    } else {
      goal = `${arrow?.toward ?? "Burada"} ${numberWord(route.count - routeCount)} kez daha ${move}`;
      hint = story.actionHints ? `${numberWord(route.count)} noktalı ${arrow ? `${arrow.name} oku` : "işareti"} bul. ${goal}.` : `${goal}.`;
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
    case 14: return "Ay ışığı bahçedeki beyaz tomurcuğu açtı. Atlas'ta şimdi bir kumsal görünüyor. Yengeç Kıskaç cama tık tık vurdu. “Lila'nın yavruları yumurtadan çıkıyor. Gel, sana kıyıyı göstereyim!”";
    case 15: return "Su yükselince üç şamandıra da yüzmeye başladı. Kıskaç seni kuru yoldan bir mağaraya götürdü. İçeride su samuru İnci, avucundaki sedefi aya tutuyor.";
    case 16: return "Ay ışığı son aynadan sekip kayalığa düştü. Deniz papağanı Yel gagasındaki çanı bıraktı. “Kumsalda bir kabuk çatladı! Gel, öbür çanları da hazırlayalım.”";
    case 17: return "Üç yavru köpükleri aştı. Lila, onları yan yana yüzerken çizip sana üç mektup uzattı. Çimenlerden iki küçük kulak göründü. “Ben Püskül! Mektupları uçurtmayla yollayalım mı?”";
    case 18: return "Püskül ipleri topladı. Uçurtmanın kuyruğu, taş teraslara doğru uzandı. Dağ tavşanı Seksek bir kayanın üstüne sıçradı. “İpler sizde, rüzgâr bende!”";
    case 19: return "Dört kanat birden dönünce bulutun içinden kırmızı bir posta kutusu göründü. Leylek Zarf kapağını gagasıyla kaldırdı. “Üç uçurtmaya üç mektup! Tam vaktinde geldiniz.”";
    case 20: return "Üç uçurtma buluttan süzüldü. Aşağıda vatoz İpek kanadını sudan çıkardı. “İlk mektup Kıskaç'ın! İpi yakalamak için benimle koya gel.”";
    case 21: return "Kıskaç, Lila'nın çizdiği üç yavruyu görünce resmini havaya kaldırdı. İkinci uçurtma çağlayanın üstünde asılı kaldı. Yalıçapkını Çise suya daldı, gagasında ipin ucuyla çıktı.";
    case 22: return "İnci mektubunu göğsüne bastırdı. Son uçurtma, denizin mavi mavi parladığı bir kuleye süzüldü. Fok Çakıl suya patisiyle vurdu. “Hilal birazdan burada!”";
    case 23: return "Üç mektup yerine ulaştı. Çakıl pencereden dışarı baktı. Açıkta üç tekne sallanıyor. Albatros Pupa kanadını salladı. “Rüzgâr dönüyor! İstasyonun sancağını birlikte kaldıralım!”";
    default: return "";
  }
}
