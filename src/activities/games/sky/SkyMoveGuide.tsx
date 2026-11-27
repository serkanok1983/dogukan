"use client";

import { useEffect, useRef } from "react";
import { speak } from "@/lib/speech";
import "./move-guide.css";

type Move = { name: string; keys: string[]; say: string };
const MOVES: Move[] = [
  { name: "Zıpla", keys: ["A"], say: "Sarı zıplama düğmesine bir kez bas." },
  { name: "Yumruk", keys: ["B"], say: "Yaratığa dön ve yaklaş. Turkuaz düğmeyle yumruk at. Sandığı da böyle açabilirsin." },
  { name: "Üçlü yumruk", keys: ["B", "B", "B"], say: "Ayakların yerdeyken yumruk düğmesine peş peşe üç kez bas. Üçüncü yumruk daha güçlüdür." },
  { name: "Yükselen yumruk", keys: ["B", "A"], say: "Yerdeyken önce yumruk at, hemen ardından zıpla." },
  { name: "Dalış vuruşu", keys: ["A", "B"], say: "Önce zıpla. Havadayken yumruk düğmesine bas. Yere indiğinde çevrendeki hedeflere de vurursun." },
  { name: "Atıl", keys: ["➜", "B"], say: "Ayın hızlanınca yumruk düğmesine bas. İleri doğru atılır." },
  { name: "Uç", keys: ["A", "⏤"], say: "Zıplama düğmesini basılı tut. Kanatların çırparken yön ver. Uçuş gücün yerde dolar." },
  { name: "Tırman", keys: ["↑"], say: "Tutamaklı duvara doğru yürümeye devam et. Duvara tutununca zıplayarak ayrılabilirsin." },
  { name: "Süzül", keys: ["A", "A"], say: "İlk fenerden sonra açılır. Zıpla, sonra havadayken zıplama düğmesine kısaca bir daha bas." },
];

export function SkyMoveGuide({ onClose }: { onClose(): void }) {
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    speak("Hareketler. Nasıl yapıldığını dinlemek için bir harekete dokun. Geri düğmesiyle dön.");
    back.current?.focus();
  }, []);
  return (
    <section className="gf-sky-manual" aria-label="Hareketler">
      <header>
        <h2>Hareketler</h2>
        <button ref={back} type="button" onClick={onClose}>Geri <span aria-hidden>↩</span></button>
      </header>
      <div className="gf-sky-moves">
        {MOVES.map(move => <button type="button" key={move.name} onClick={() => speak(`${move.name}. ${move.say}`)}>
          <span className="gf-sky-sequence" aria-hidden>
            {move.keys.map((key, i) => <b key={i} data-key={key}>{key}</b>)}
          </span>
          <span>{move.name}</span>
        </button>)}
      </div>
    </section>
  );
}
