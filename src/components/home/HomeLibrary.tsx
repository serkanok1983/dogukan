"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SayButton } from "@/components/SayButton";
import { ArcadeLaunch } from "@/components/arcade/ArcadeLaunch";
import { searchName, visibleActivities } from "@/components/arcade/gameCatalog";
import { ArithmeticGate } from "@/components/auth/ParentGate";
import { SHELL } from "@/content/shell";
import { useWellbeing } from "@/hooks/useWellbeing";
import { cabinetCover } from "@/lib/arcade";
import { assetPath } from "@/lib/asset";
import { useParentMode, useSession } from "@/lib/auth";
import { startCoplay } from "@/lib/sessionClock";
import { useSettings } from "@/lib/settings";
import { sounds } from "@/lib/sounds";
import { WORLDS } from "@/lib/worlds";
import { sayOnly, useSpokenNav } from "./spokenNav";
import { SkyLaunch } from "./SkyLaunch";
import "./library.css";

export type Destination = { title: string; href: string };
export type Discovery = Destination & { emoji: string; reference: boolean };
type Entry = Destination & {
  emoji: string;
  group: string;
  search: string;
  slug?: string;
  genre?: string;
  locked?: boolean;
  asleep?: boolean;
};
const shelves = [
  { group: "cabinet", title: "Atari oyunları", filter: "games" },
  { group: "classic", title: "Klasik oyunlar", filter: "games" },
  ...WORLDS.map((world) => ({
    group: `learn-${world.id}`,
    title: world.name,
    filter: "learn",
  })),
  { group: "capsule", title: "Merak kapsülleri", filter: "explore" },
  { group: "explore", title: "Keşif kartları", filter: "explore" },
  { group: "reference", title: "Merak Ansiklopedisi", filter: "explore" },
] as const;
const filters = [
  ["all", "✦", "Hepsi"],
  ["games", "🎮", "Oyun"],
  ["learn", "🧩", "Öğren"],
  ["explore", "🔎", "Keşfet"],
] as const;
type Filter = (typeof filters)[number][0];
const features = ["gok-adalari", "viraj-gp", "kup-vadisi"];
const worldSearch = new Map(
  WORLDS.map((world) => [world.id, searchName(world.name)]),
);

export default function HomeLibrary({
  discoveries,
  requested,
  request,
}: {
  discoveries: Discovery[];
  requested: Destination | null;
  request: (entry: Destination | null) => void;
}) {
  const router = useRouter();
  const { player } = useSession();
  const father = player === "serkan";
  const familyEnabled = useSettings((s) => s.babaIleEnabled);
  const parent = useParentMode();
  const { evening, coplay, blocking } = useWellbeing();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [gate, setGate] = useState<Destination | null>(null);
  const spokenNav = useSpokenNav();

  const entries: Entry[] = [
    ...visibleActivities(father, familyEnabled).map((game) => ({
      slug: game.slug,
      href: `/aktivite/${game.slug}/`,
      title: game.label,
      emoji: game.emoji,
      group: game.group === "learn" ? `learn-${game.info.world}` : game.group,
      genre: game.cabinet?.genre,
      search: [
        game.nameForSearch,
        worldSearch.get(game.info.world),
        searchName(game.cabinet?.genre ?? ""),
      ].join(" "),
      locked: game.info.world === "baba" && !father && !parent && !coplay,
      asleep: game.info.kind === "arcade" && evening && !coplay,
    })),
    ...discoveries
      .filter((item) => !item.reference || father)
      .map((item) => ({
        ...item,
        search: searchName(item.title),
        group: item.reference ? "reference" : "capsule",
      })),
  ];
  const pending =
    player && requested
      ? entries.find((item) => item.href === requested.href)
      : undefined;
  const destination =
    pending && !pending.locked && !pending.asleep && !blocking
      ? pending.href
      : null;
  useEffect(() => {
    if (!destination) return;
    request(null);
    router.push(destination);
  }, [destination, request, router]);

  const needsGate = gate ?? (pending?.locked ? pending : null);
  const search = searchName(query);
  const highlights =
    filter === "all" && !search
      ? features.flatMap(
          (slug) => entries.find((entry) => entry.slug === slug) ?? [],
        )
      : [];
  const sections = shelves
    .filter((shelf) => filter === "all" || shelf.filter === filter)
    .map((shelf) => ({
      ...shelf,
      items: entries.filter(
        (entry) =>
          entry.group === shelf.group &&
          entry.search.includes(search) &&
          !highlights.includes(entry),
      ),
    }))
    .filter((shelf) => shelf.items.length > 0);

  function card(entry: Entry, featured = false) {
    if (featured && entry.slug === "gok-adalari")
      return (
        <li key={entry.href}>
          <SkyLaunch
            sleeping={Boolean(player && entry.asleep)}
            chooseProfile={player ? undefined : () => request(entry)}
          />
        </li>
      );
    const cover = entry.slug && cabinetCover(entry.slug);
    const state = entry.locked
      ? "Babanla oyna"
      : entry.asleep
        ? "Sabah oynayalım"
        : "";
    const label = `${entry.title}${state ? " · " + state : ""}`;
    const body = (
      <>
        {cover ? (
          <Image
            width={560}
            height={300}
            src={assetPath(cover)}
            alt=""
            unoptimized
            loading={featured && entry.slug === features[0] ? "eager" : "lazy"}
          />
        ) : (
          <span aria-hidden className="home-lib-icon">
            {entry.emoji}
          </span>
        )}
        <span className="home-lib-caption">
          {featured && <span>{entry.genre}</span>}
          <strong>{entry.title}</strong>
          {state && <span>{state}</span>}
        </span>
        <span className="home-lib-arrow" aria-hidden>
          {entry.locked ? "♟" : entry.asleep ? "☾" : "›"}
        </span>
      </>
    );
    const classes = `home-lib-item${cover ? " home-lib-cover" : ""}`;
    const blocked = entry.locked || entry.asleep;
    return (
      <li key={entry.href}>
        {!player || blocked ? (
          <button
            type="button"
            className={classes}
            aria-label={label}
            disabled={!!player && !entry.locked && entry.asleep}
            onClick={() => {
              sounds.tap();
              if (!player) {
                if (entry.group !== "cabinet") sayOnly(entry.title);
                request(entry);
              } else if (entry.locked) setGate(entry);
            }}
          >
            {body}
          </button>
        ) : (
          <Link
            className={classes}
            href={entry.href}
            prefetch={false}
            aria-label={label}
            onClick={(event) => {
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              if (entry.group === "cabinet") {
                sounds.unlock();
                sounds.tap();
              } else {
                event.preventDefault();
                spokenNav(entry.title, entry.href);
              }
            }}
          >
            {body}
          </Link>
        )}
      </li>
    );
  }

  return (
    <section className="home-library" aria-labelledby="home-library-title">
      <header className="home-lib-title">
        <h1 id="home-library-title">Oyunlar ve keşifler</h1>
        <SayButton
          label="Kütüphaneyi dinle"
          text={`Oyunlar ve keşifler. ${sections.map((shelf) => shelf.title).join(". ")}. Oyun, öğren veya keşfet düğmelerinden birini seç.`}
        />
        {player && (
          <a
            className="home-lib-map"
            href="#ada-haritasi"
            onClick={() => sayOnly("Ada haritası")}
          >
            Adalarım ↓
          </a>
        )}
      </header>
      <div className="home-lib-tools">
        <div className="home-lib-filters" role="group" aria-label="İçerik türü">
          {filters.map(([id, icon, title]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => {
                setFilter(id);
                sayOnly(title);
              }}
            >
              <span aria-hidden>{icon}</span>
              {title}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Oyun veya konu ara"
          placeholder="Oyun veya konu ara"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setFilter("all");
          }}
        />
      </div>
      {pending?.asleep && !needsGate && (
        <p role="status">{pending.title} · Sabah oynayalım.</p>
      )}
      {highlights.length > 0 && (
        <ul className="home-lib-feature" aria-label="Öne çıkan oyunlar">
          {highlights.map((entry) => card(entry, true))}
        </ul>
      )}
      {sections.map((shelf) => (
        <section
          key={shelf.group}
          className="home-lib-shelf"
          aria-label={shelf.title}
        >
          <h2>
            {shelf.title} <span>{shelf.items.length}</span>
            {shelf.group === "reference" && (
              <Link
                className="home-lib-reference"
                href="/kesfet/"
                prefetch={false}
              >
                Ansiklopediyi aç ›
              </Link>
            )}
          </h2>
          <ul
            className={
              shelf.group === "cabinet" ? "home-lib-posters" : "home-lib-list"
            }
          >
            {shelf.items.map((entry) => card(entry))}
          </ul>
        </section>
      ))}
      {!sections.length && !highlights.length && (
        <div className="home-lib-empty" role="status">
          <p>Bu isimde içerik bulamadık.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("all");
              sayOnly("Hepsini göster");
            }}
          >
            Hepsini göster
          </button>
        </div>
      )}
      {player && <ArcadeLaunch />}
      {needsGate && (
        <ArithmeticGate
          title={SHELL.babaCall}
          onCancel={() => {
            setGate(null);
            request(null);
          }}
          onPass={() => {
            startCoplay();
            setGate(null);
            request(null);
            sounds.tap();
            router.push(needsGate.href);
          }}
        />
      )}
    </section>
  );
}
