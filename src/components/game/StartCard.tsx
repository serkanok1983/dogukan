"use client";

import { useEffect, useRef, type MouseEventHandler } from "react";
import { SayButton } from "@/components/SayButton";
import { speak } from "@/lib/speech";
import { assetPath } from "@/lib/asset";

type Props = {
  emoji: string;
  /** Tek sesli cümle (guide.short ?? guide.intro) */
  line: string;
  /** Erişilebilirlik başlığı (ebeveyn için; çocuğa okunmaz) */
  title: string;
  cover?: string;
  narrate?: boolean;
  /** "sleep": akşam Macera Adası uyuyor (Başla yok); "map": yalnız 🗺️ Harita (ör. bal bitti) */
  variant?: "start" | "sleep" | "map";
  onStart?: () => void;
  onPickStage?: MouseEventHandler<HTMLButtonElement>;
  onMap: () => void;
  children?: React.ReactNode;
};

/**
 * IntroModal'ın yerine (MASTER_PLAN §2.5): tek resim, tek sesli cümle,
 * dev bir Başla. Başla dokunuşu ses kilidini açar (çağıran tarafta).
 */
export function StartCard({ emoji, line, title, cover, narrate = true, variant = "start", onStart, onPickStage, onMap, children }: Props) {
  const startRef = useRef<HTMLButtonElement>(null);
  const narration = cover ? `${title}. ${line} Başla.${onPickStage ? " İstersen bölüm seç." : ""}` : line;

  useEffect(() => {
    // İstemci içi gezinmede kullanıcı etkinliği sürer; konuşma çoğu cihazda başlar.
    // Başlamazsa 🔊 düğmesi aynı cümleyi tekrar okur.
    if (narrate) speak(narration);
    startRef.current?.focus();
  }, [narrate, narration]);

  const sleeping = variant === "sleep";
  const mapOnly = sleeping || variant === "map";
  const playButton = !mapOnly && onStart && (
    <button ref={startRef} type="button" className="gf-start-go" onClick={onStart}>
      Başla <span aria-hidden>▶</span>
    </button>
  );

  return (
    <div
      className={`gf-start${sleeping ? " gf-start-sleep" : ""}${cover ? " gf-start-cover" : ""}`}
      style={cover ? { backgroundImage: `linear-gradient(0deg, #071f26 2%, #092c33a8 40%, transparent 78%), url("${assetPath(cover)}")` } : undefined}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button type="button" className="gf-start-map" onClick={onMap} aria-label="Haritaya dön">
        <span aria-hidden>🗺️</span>
      </button>
      <div className="gf-start-card">
        {cover ? <h1>{title}</h1> : <div className="gf-start-emoji" aria-hidden>{emoji}</div>}
        <div className="gf-start-line">
          <p>{line}</p>
          {narrate && <SayButton text={narration} size={56} />}
        </div>
        {children}
        {onPickStage && playButton ? (
          <div className="gf-start-choices">
            {playButton}
            <button type="button" className="gf-btn gf-pick-stage" onClick={onPickStage}>Bölüm seç</button>
          </div>
        ) : playButton}
        {mapOnly && (
          <button type="button" className="gf-start-go gf-start-go-map" onClick={onMap}>
            <span aria-hidden>🗺️</span> Harita
          </button>
        )}
      </div>
    </div>
  );
}
