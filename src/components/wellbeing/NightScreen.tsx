"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ParentGate } from "@/components/auth/ParentGate";
import { BearAvatar } from "@/components/home/BearAvatar";
import { VOICE, VOICE_CLIPS } from "@/content/voice";
import { loginAs } from "@/lib/auth";
import { allowNightFor } from "@/lib/sessionClock";
import { fillTemplate, speak } from "@/lib/speech";
import { ParentGear } from "./ParentGear";
import { useOverlayVoice } from "./useOverlayVoice";

const STARS = ["✦", "✧", "✦", "✧", "✦", "✧", "✦"];
const FATHER_PLAY = "Baba olarak oyna";

export function NightScreen() {
  const [showFatherGate, setShowFatherGate] = useState(false);
  const fatherButton = useRef<HTMLButtonElement>(null);
  const voice = useOverlayVoice([{ say: VOICE.night, clip: VOICE_CLIPS.night }]);
  return (
    <div
      className="wb-overlay wb-night"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wb-night-title"
      onPointerDown={voice.onPointerDown}
    >
      <div className="wb-sky" aria-hidden>
        {STARS.map((s, i) => (
          <span key={i} className={`wb-twinkle wb-twinkle-${i}`}>
            {s}
          </span>
        ))}
      </div>
      <ParentGear>
        {(close) => (
          <>
            <button
              type="button"
              className="wb-btn wb-btn-primary"
              onClick={() => {
                allowNightFor(30);
                close();
              }}
            >
              Bu akşam 30 dk aç
            </button>
            <Link className="wb-btn" href="/bilgi/">
              Ebeveyn paneli
            </Link>
          </>
        )}
      </ParentGear>
      <div className="wb-bear-sleep">
        <BearAvatar pose="sleep" size={150} />
        <span className="wb-zzz" aria-hidden>
          💤
        </span>
      </div>
      <h2 className="wb-title" id="wb-night-title">
        {fillTemplate(VOICE.night)}
      </h2>
      <button
        type="button"
        ref={fatherButton}
        className="wb-btn wb-father-play"
        onClick={() => {
          speak(FATHER_PLAY, { interrupt: true });
          setShowFatherGate(true);
        }}
      >
        <span aria-hidden>🔒</span> {FATHER_PLAY}
      </button>
      {showFatherGate && (
        <ParentGate
          onPass={() => loginAs("serkan")}
          onCancel={() => {
            setShowFatherGate(false);
            fatherButton.current?.focus();
          }}
        />
      )}
    </div>
  );
}
