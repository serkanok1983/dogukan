"use client";

import "./auth.css";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SayButton } from "@/components/SayButton";
import { HomeWordmark } from "@/components/home/SkyCover";
import { SHELL } from "@/content/shell";
import { VOICE } from "@/content/voice";
import { assetPath } from "@/lib/asset";
import { loginAs } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { sounds } from "@/lib/sounds";
import { speak, unlockAudio } from "@/lib/speech";
import { ParentChoice } from "./ParentChoice";
import { ParentGate } from "./ParentGate";

/** "Kim oynuyor?" — tek dokunuşla kalıcı çocuk oturumu (MASTER_PLAN §2.2). */
export function WhoIsPlaying({
  requested,
  cancel,
  children,
}: {
  requested?: string;
  cancel?: () => void;
  children?: ReactNode;
}) {
  const [parentStep, setParentStep] = useState<"none" | "gate" | "choice">(
    "none",
  );
  const childButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (requested) childButton.current?.focus();
  }, [requested]);

  const playAsChild = () => {
    // iOS: ses ve TTS bu dokunuşun içinde açılmalı.
    unlockAudio();
    sounds.unlock();
    loginAs("dogukan");
    const firstLaunch = !getSettings().firstLaunchDone;
    speak(firstLaunch ? `${VOICE.welcome} ${VOICE.nameAsk}` : VOICE.welcome);
    void import("@/lib/activityLog")
      .then((m) => m.logDogukanLogin())
      .catch(() => undefined);
  };

  return (
    <main className="auth-who home-expedition">
      <header className="auth-who-bar">
        <HomeWordmark />
        <button
          type="button"
          className="auth-parent-corner"
          onClick={() => {
            speak("Anne-Baba");
            setParentStep("gate");
          }}
        >
          <span className="auth-lock-mark" aria-hidden /> Anne-Baba
        </button>
      </header>

      <section className="auth-profile-line" aria-label={SHELL.whoTitle}>
        <h2>{requested ? `${requested} için kim oynuyor?` : SHELL.whoTitle}</h2>
        <button
          type="button"
          ref={childButton}
          className="auth-who-child"
          onClick={playAsChild}
          aria-label="Doğukan"
        >
          <Image
            className="auth-who-photo"
            src={assetPath("/avatar/dogukan.webp")}
            alt=""
            width={56}
            height={56}
            unoptimized
          />
          <span className="auth-who-name">Doğukan</span>
          <span className="home-play-icon" aria-hidden />
        </button>
        <SayButton
          className="home-cover-listen"
          text={`${requested ?? ""} ${SHELL.whoSay} Doğukan.`}
        />
        {requested && (
          <button type="button" onClick={cancel}>
            Vazgeç
          </button>
        )}
      </section>
      {children}

      {parentStep === "gate" && (
        <ParentGate
          onPass={() => setParentStep("choice")}
          onCancel={() => setParentStep("none")}
        />
      )}
      {parentStep === "choice" && (
        <ParentChoice onClose={() => setParentStep("none")} />
      )}
    </main>
  );
}
