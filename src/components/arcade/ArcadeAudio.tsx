"use client";

import { useEffect } from "react";
import { useGameRunning } from "@/hooks/useGameRunning";
import { updateSettings, useSettings } from "@/lib/settings";
import { sounds } from "@/lib/sounds";

export function ArcadeMusic({ slug }: { slug: string }) {
  const playing = useGameRunning();
  const enabled = useSettings((s) => s.soundOn && s.arcadeMusicOn);
  useEffect(() => {
    if (!playing || !enabled) return;
    let disposed = false;
    let stop: (() => void) | undefined;
    void import("@/lib/arcadeMusic")
      .then(({ startArcadeMusic }) => {
        if (!disposed) stop = startArcadeMusic(slug);
      })
      .catch(() => undefined);
    return () => {
      disposed = true;
      stop?.();
    };
  }, [enabled, playing, slug]);
  return null;
}

export function ArcadeSoundButton({ showLabel = false }: { showLabel?: boolean }) {
  const enabled = useSettings((s) => s.soundOn);
  return (
    <button
      type="button"
      className="gf-sound-toggle"
      aria-label={enabled ? "Oyun sesini kapat" : "Oyun sesini aç"}
      aria-pressed={enabled}
      onClick={() => {
        updateSettings({ soundOn: !enabled });
        if (!enabled) {
          sounds.unlock();
          sounds.tap();
        }
      }}
    >
      <span aria-hidden>{enabled ? "🔊" : "🔇"}</span>
      {showLabel && (enabled ? " Oyun sesi açık" : " Oyun sesi kapalı")}
    </button>
  );
}

export function ArcadeMusicButton() {
  const enabled = useSettings((s) => s.arcadeMusicOn);
  return (
    <button
      type="button"
      className="gf-btn gf-music-choice"
      aria-pressed={enabled}
      onClick={() => {
        updateSettings({ arcadeMusicOn: !enabled });
        sounds.tap();
      }}
    >
      <span aria-hidden>♫</span> {enabled ? "Müzik açık" : "Müzik kapalı"}
    </button>
  );
}
