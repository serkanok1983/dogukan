"use client";

import { useEffect, useRef, useState } from "react";
import { sounds } from "@/lib/sounds";
import "./move-guide.css";

type Move = { name: string; keys: string[]; detail: string };
const MOVES: Move[] = [
  { name: "Zıpla", keys: ["A"], detail: "Sarı zıplama düğmesine bir kez bas." },
  { name: "Yumruk", keys: ["B"], detail: "Yaratığa dön ve yaklaş. Turkuaz düğmeyle yumruk at. Sandığı da böyle açabilirsin." },
  { name: "Üçlü yumruk", keys: ["B", "B", "B"], detail: "Ayakların yerdeyken yumruk düğmesine peş peşe üç kez bas. Üçüncü yumruk daha güçlüdür." },
  { name: "Yükselen yumruk", keys: ["B", "A"], detail: "Yerdeyken önce yumruk at, hemen ardından zıpla." },
  { name: "Dalış vuruşu", keys: ["A", "B"], detail: "Önce zıpla. Havadayken yumruk düğmesine bas. Yere indiğinde çevrendeki hedeflere de vurursun." },
  { name: "Atıl", keys: ["➜", "B"], detail: "Ayın hızlanınca yumruk düğmesine bas. İleri doğru atılır." },
  { name: "Uç", keys: ["A", "⏤"], detail: "Zıplama düğmesini basılı tut. Kanatların çırparken yön ver. Uçuş gücün yerde dolar." },
  { name: "Tırman", keys: ["↑"], detail: "Tutamaklı duvara doğru yürümeye devam et. Duvara tutununca zıplayarak ayrılabilirsin." },
  { name: "Süzül", keys: ["A", "A"], detail: "İlk fenerden sonra açılır. Zıpla, sonra havadayken zıplama düğmesine kısaca bir daha bas." },
];

export function SkyMoveGuide({ onClose }: { onClose(): void }) {
  const [selected, select] = useState<string | null>(null);
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    back.current?.focus();
  }, []);
  return (
    <section className="gf-sky-manual" aria-label="Hareketler">
      <header>
        <h2>Hareketler</h2>
        <button ref={back} type="button" onClick={onClose}>Geri <span aria-hidden>↩</span></button>
      </header>
      <div className="gf-sky-moves">
        {MOVES.map(move => <button type="button" key={move.name} aria-expanded={selected === move.name} onClick={() => { sounds.tap(); select(selected === move.name ? null : move.name); }}>
          <span className="gf-sky-sequence" aria-hidden>
            {move.keys.map((key, i) => <b key={i} data-key={key}>{key}</b>)}
          </span>
          <span>{move.name}</span>
          {selected === move.name && <span>{move.detail}</span>}
        </button>)}
      </div>
    </section>
  );
}
