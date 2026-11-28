"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { getPlayerId } from "@/lib/auth";
import { useGameBoot } from "@/lib/gameSession";
import { readJSON, valleyKey, valleyRegionKey, writeJSON } from "@/lib/storage";
import { validSave } from "./voxel/valley";

const Forest = dynamic(() => import("./voxel/frontier/FrontierGame"));
const Coast = dynamic(() => import("./ValleyCoast"));

type Region = "forest" | "coast";

export default function CubeValley() {
  const [region, setRegion] = useState<Region | null>(null);
  useGameBoot(() => {
    const player = getPlayerId();
    const recent = player && readJSON<unknown>(valleyRegionKey(player), null);
    if (recent === "forest" || recent === "coast") setRegion(recent);
    else setRegion(player && validSave(readJSON(valleyKey(player), null)) ? "coast" : "forest");
  });
  function travel(next: Region) {
    const player = getPlayerId();
    if (player) writeJSON(valleyRegionKey(player), next);
    setRegion(next);
  }
  if (region === "forest") return <Forest onCoast={() => travel("coast")} />;
  if (region === "coast") return <Coast onForest={() => travel("forest")} />;
  return null;
}
