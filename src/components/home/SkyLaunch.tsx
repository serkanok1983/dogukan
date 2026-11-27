"use client";

import Link from "next/link";
import { SayButton } from "@/components/SayButton";
import { SHELL } from "@/content/shell";
import { SkyCover, SKY_HREF, SKY_MISSION, SKY_TITLE } from "./SkyCover";
import { sayOnly, useSpokenNav } from "./spokenNav";

export function SkyLaunch({ sleeping }: { sleeping: boolean }) {
  const go = useSpokenNav();
  const action = sleeping ? "Sabah oynayalım" : "Maceraya başla";
  const readout = `${SKY_TITLE}. ${SKY_MISSION} ${sleeping ? SHELL.activitySleeping : `${action}.`}`;

  return (
    <SkyCover>
      <div className="home-sky-actions">
        {sleeping ? (
          <button className="home-sky-play home-sky-rest" type="button" onClick={() => sayOnly(readout)}>
            <span aria-hidden>☾</span> {action}
          </button>
        ) : (
          <Link
            className="home-sky-play"
            href={SKY_HREF}
            onClick={(event) => {
              event.preventDefault();
              go(`${SKY_TITLE}. ${action}.`, SKY_HREF);
            }}
          >
            <span className="home-play-icon" aria-hidden /> {action}
          </Link>
        )}
        <SayButton className="home-cover-listen" label="Macerayı dinle" text={readout} />
      </div>
    </SkyCover>
  );
}
