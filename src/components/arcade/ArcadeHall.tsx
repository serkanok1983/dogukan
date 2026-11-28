"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArithmeticGate } from "@/components/auth/ParentGate";
import { sayOnly, useSpokenNav } from "@/components/home/spokenNav";
import { SayButton } from "@/components/SayButton";
import { SHELL } from "@/content/shell";
import { useWellbeing } from "@/hooks/useWellbeing";
import { CABINETS, cabinetCover, type Cabinet } from "@/lib/arcade";
import { assetPath } from "@/lib/asset";
import { useParentMode, useSession } from "@/lib/auth";
import { findActivity } from "@/lib/menu";
import { setClockContext, startCoplay } from "@/lib/sessionClock";
import { useSettings } from "@/lib/settings";
import { getActivityInfo } from "@/lib/worlds";
import "./salon.css";

const hallTitle = "Atari Salonu";
const back = "Haritaya dön";
export function ArcadeHall() {
  const go = useSpokenNav(),
    { coplay } = useWellbeing(),
    parent = useParentMode();
  const baba = useSettings((s) => s.babaIleEnabled);
  const { player } = useSession();
  const [gate, setGate] = useState<Cabinet | null>(null);
  useEffect(() => {
    setClockContext({ slug: null, kind: "map", running: true });
  }, []);
  const open = (cab: Cabinet) =>
    go(
      findActivity(cab.slug)?.label ?? cab.slug,
      `/aktivite/${cab.slug}/?salon=1`,
    );
  const cards = CABINETS.map((cab, i) => {
    const title = findActivity(cab.slug)?.label ?? cab.slug,
      cover = cabinetCover(cab.slug)!;
    const guarded = getActivityInfo(cab.slug)?.world === "baba";
    if (guarded && !baba && player !== "serkan") return null;
    const locked = guarded && player !== "serkan" && !parent && !coplay;
    const read = `${title}. ${cab.genre}. ${cab.action}${locked ? " Babanla birlikte oyna." : ""}`;
    const body = (
      <>
        <span
          className="home-cab-scene"
          style={{ backgroundImage: `url("${assetPath(cover)}")` }}
        />
        <span className="home-cab-copy">
          <span className="home-cab-genre">{cab.genre}</span>
          <strong>{title}</strong>
          <span className="home-cab-action">{cab.action}</span>
        </span>
        <span aria-hidden className="home-cab-play">
          {locked ? "♟" : "▶"}
        </span>
      </>
    );
    return (
      <li
        key={cab.slug}
        className={i === 0 ? "home-cab home-cab-feature" : "home-cab"}
      >
        {locked ? (
          <button
            type="button"
            className="home-cab-link"
            aria-label={title + " · Babanla oyna"}
            onClick={() => {
              sayOnly(read);
              setGate(cab);
            }}
          >
            {body}
          </button>
        ) : (
          <Link
            className="home-cab-link"
            prefetch={false}
            href={`/aktivite/${cab.slug}/?salon=1`}
            aria-label={title + " oyna"}
            onClick={(e) => {
              e.preventDefault();
              open(cab);
            }}
          >
            {body}
          </Link>
        )}
        <SayButton
          className="home-cab-listen"
          label={title + " oyununu dinle"}
          text={read}
        />
      </li>
    );
  });
  return (
    <main className="home-salon">
      <header className="home-salon-head">
        <Link
          href="/"
          aria-label={back}
          onClick={(e) => {
            e.preventDefault();
            go(back, "/");
          }}
        >
          ‹ <span>Harita</span>
        </Link>
        <div className="home-salon-wordmark">
          <span className="home-salon-stripes" aria-hidden />
          <h1>{hallTitle}</h1>
        </div>
        <SayButton
          text="Atari Salonu. Oynamak istediğin oyuna dokun."
          label="Salonu dinle"
        />
      </header>
      <ul className="home-cabinets">{cards}</ul>
      {gate && (
        <ArithmeticGate
          title={SHELL.babaCall}
          onCancel={() => setGate(null)}
          onPass={() => {
            startCoplay();
            open(gate);
            setGate(null);
          }}
        />
      )}
    </main>
  );
}
