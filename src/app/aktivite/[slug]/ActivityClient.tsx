"use client";

import { useEffect, useRef } from "react";
import { ActivityShell } from "@/components/ActivityShell";
import { GameErrorBoundary } from "@/components/game/GameErrorBoundary";
import { GameSkeleton } from "@/components/game/GameSkeleton";
import { ACTIVITY_MAP } from "@/activities/registry";
import { logDogukanVisit } from "@/lib/activityLog";
import { useSession } from "@/lib/auth";
import { trackEvent } from "@/lib/progress/events";
import type { ActivityLearning } from "@/lib/activityLearning.types";

type Props = {
  slug: string;
  title: string;
  learning: ActivityLearning;
};

export function ActivityClient({ slug, title, learning }: Props) {
  const { ready, player } = useSession();
  const sessionKey = `${slug}:${player ?? "guest"}`;
  const lastOpen = useRef<string | null>(null);
  useEffect(() => {
    if (!ready || lastOpen.current === sessionKey) return;
    lastOpen.current = sessionKey;
    trackEvent({ type: "activity_open", slug });
    logDogukanVisit(slug, title);
  }, [ready, sessionKey, slug, title]);

  // Modül düzeyindeki sabit tablo: bileşen kimliği her slug için kararlıdır.
  const Activity = ACTIVITY_MAP[slug] ?? null;

  return (
    <ActivityShell key={sessionKey} slug={slug} title={title} learning={learning} player={player}>
      {!Activity ? (
        <div className="game-panel">
          <p>Bu aktivite bulunamadı.</p>
        </div>
      ) : (
        <GameErrorBoundary slug={slug}>
          {ready ? <Activity /> : <GameSkeleton />}
        </GameErrorBoundary>
      )}
    </ActivityShell>
  );
}
