"use client";

import "./auth.css";
import Image from "next/image";
import { useState } from "react";
import { SayButton } from "@/components/SayButton";
import { HOME_TITLE, HomeWordmark, SKY_MISSION, SKY_TITLE, SkyCover } from "@/components/home/SkyCover";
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
export function WhoIsPlaying() {
  const [parentStep, setParentStep] = useState<"none" | "gate" | "choice">("none");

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

      <SkyCover>
        <h2 className="auth-who-title">{SHELL.whoTitle}</h2>
        <div className="home-sky-actions">
          <button
            type="button"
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
            text={`${HOME_TITLE}. ${SKY_TITLE}. ${SKY_MISSION} ${SHELL.whoSay} Doğukan.`}
          />
        </div>
      </SkyCover>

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
