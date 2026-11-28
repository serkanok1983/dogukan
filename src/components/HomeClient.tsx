"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { WhoIsPlaying } from "@/components/auth/WhoIsPlaying";
import { NameTheBear } from "@/components/home/NameTheBear";
import { selectFirstLaunchDone } from "@/components/home/mapData";
import { WorldMap } from "@/components/home/WorldMap";
import { useSession } from "@/lib/auth";
import { useSettings } from "@/lib/settings";
import type { Discovery, Destination } from "./home/HomeLibrary";

const HomeLibrary = dynamic(() => import("./home/HomeLibrary"));

/**
 * Ana sayfanın istemci katmanı: giriş yoksa "Kim oynuyor?", ilk açılışta
 * ayıya isim verme, sonra ada haritası. Oturum hazır olana kadar hiçbir şey
 * çizmez; o sırada sunucu iskeleti (`HomeSkeleton`) görünür.
 */
export function HomeClient({ discoveries }: { discoveries: Discovery[] }) {
  const { ready, player } = useSession();
  const firstLaunchDone = useSettings(selectFirstLaunchDone);
  const [requested, request] = useState<Destination | null>(null);

  if (!ready) return null;

  const library = (
    <HomeLibrary
      discoveries={discoveries}
      requested={requested}
      request={request}
    />
  );
  return (
    <div className="home-live">
      {!player ? (
        <WhoIsPlaying requested={requested?.title} cancel={() => request(null)}>
          {library}
        </WhoIsPlaying>
      ) : player === "dogukan" && !firstLaunchDone ? (
        <NameTheBear />
      ) : (
        <WorldMap>{library}</WorldMap>
      )}
    </div>
  );
}
