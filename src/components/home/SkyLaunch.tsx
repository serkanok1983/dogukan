"use client";

import Link from "next/link";
import { sounds } from "@/lib/sounds";
import { SkyCover, SKY_HREF } from "./SkyCover";

export function SkyLaunch({ sleeping }: { sleeping: boolean }) {
  const action = sleeping ? "Sabah oynayalım" : "Maceraya başla";
  return (
    <SkyCover>
      <div className="home-sky-actions">
        {sleeping ? (
          <button className="home-sky-play home-sky-rest" type="button" disabled>
            <span aria-hidden>☾</span> {action}
          </button>
        ) : (
          <Link
            className="home-sky-play"
            href={SKY_HREF}
            onClick={() => { sounds.unlock(); sounds.tap(); }}
          >
            <span className="home-play-icon" aria-hidden /> {action}
          </Link>
        )}
      </div>
    </SkyCover>
  );
}
