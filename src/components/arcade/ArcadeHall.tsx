"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArithmeticGate } from "@/components/auth/ParentGate";
import { SHELL } from "@/content/shell";
import { useWellbeing } from "@/hooks/useWellbeing";
import { cabinetCover } from "@/lib/arcade";
import { assetPath } from "@/lib/asset";
import { useParentMode, useSession } from "@/lib/auth";
import { setClockContext, startCoplay } from "@/lib/sessionClock";
import { useSettings } from "@/lib/settings";
import { sounds } from "@/lib/sounds";
import { readFilter, setFilter, subscribeFilter } from "./catalogFilter";
import { GAME_FILTERS, gameMatches, searchName, visibleGames, type CatalogGame, type GameFilter } from "./gameCatalog";
import "./salon.css";

const sections = [
  { id: "cabinet", title: "Atari oyunları" },
  { id: "classic", title: "Klasik oyunlar" },
  { id: "learn", title: "Oynayarak öğren" },
] as const;

function enter() {
  sounds.unlock();
  sounds.coin();
}

function gameHref(slug: string) {
  return `/aktivite/${slug}/?salon=1`;
}

function GameTile({ game, featured, locked, asleep, onGate }: {
  game: CatalogGame;
  featured: boolean;
  locked: boolean;
  asleep: boolean;
  onGate(): void;
}) {
  const { label, slug, cabinet } = game;
  const cover = cabinet && cabinetCover(slug);
  const state = locked ? "Babanla oyna" : asleep ? "Sabah oynayalım" : "";
  const content = (
    <>
      {cover && <span className="home-cab-scene" aria-hidden style={{ backgroundImage: `url("${assetPath(cover)}")` }} />}
      {!cover && <span className="home-game-stamp" aria-hidden>{game.emoji}</span>}
      <span className="home-cab-copy">
        {cabinet && <span className="home-cab-genre">{cabinet.genre}</span>}
        <strong>{label}</strong>
        {featured && cabinet && <span className="home-cab-action">{cabinet.action}</span>}
        {state && <span className="home-game-state">{state}</span>}
      </span>
      <span aria-hidden className="home-cab-play">{locked ? "♟" : asleep ? "☾" : "▶"}</span>
    </>
  );
  return (
    <li className={cabinet ? `home-cab${featured ? " home-cab-feature" : ""}` : "home-game-row"}>
      {locked || asleep ? (
        <button
          type="button"
          className="home-cab-link"
          aria-label={`${label} · ${state}`}
          disabled={!locked && asleep}
          onClick={onGate}
        >{content}</button>
      ) : (
        <Link
          className="home-cab-link" prefetch={false}
          href={gameHref(slug)} aria-label={`${label} oyna`} onClick={enter}
        >{content}</Link>
      )}
    </li>
  );
}

export function ArcadeHall() {
  const router = useRouter();
  const { coplay, evening } = useWellbeing();
  const parent = useParentMode();
  const familyEnabled = useSettings(s => s.babaIleEnabled);
  const { player } = useSession();
  const [gate, setGate] = useState<CatalogGame | null>(null);
  const filter = useSyncExternalStore(subscribeFilter, readFilter, (): GameFilter => "all");
  const [query, setQuery] = useState("");
  const father = player === "serkan";
  const available = visibleGames(father, familyEnabled);
  const search = searchName(query);
  const selectedFilter = filter === "family" && !father && !familyEnabled ? "all" : filter;
  const results = available.filter(game => gameMatches(game, selectedFilter, search));

  useEffect(() => {
    setClockContext({ slug: null, kind: "map", running: true });
  }, []);

  return (
    <main className="home-salon">
      <header className="home-salon-head">
        <Link href="/" aria-label="Haritaya dön" onClick={() => sounds.tap()}>‹ <span>Harita</span></Link>
        <div className="home-salon-wordmark">
          <span className="home-salon-stripes" aria-hidden />
          <h1>Atari Salonu</h1>
        </div>
        <span className="home-salon-end" aria-hidden />
      </header>
      <div className="home-game-tools">
        <div className="home-game-filters" role="group" aria-label="Oyun türü">
          {GAME_FILTERS.filter(item => item.id !== "family" || father || familyEnabled).map(item => (
            <button type="button" key={item.id} aria-pressed={selectedFilter === item.id} onClick={() => {
              sounds.tap();
              setFilter(item.id);
            }}>
              <span aria-hidden>{item.icon}</span>{item.label}
            </button>
          ))}
        </div>
        <label className="home-game-search">
          <span aria-hidden>⌕</span>
          <input type="search" value={query} placeholder="Oyun ara" aria-label="Oyun ara"
            onChange={event => setQuery(event.target.value)} />
        </label>
      </div>
      {sections.map(section => {
        const items = results.filter(game => game.group === section.id);
        if (!items.length) return null;
        return (
          <section key={section.id} className="home-game-section" aria-label={section.title}>
            <h2>{section.title} <span>{items.length}</span></h2>
            <ul className={section.id === "cabinet" ? "home-cabinets" : "home-game-list"}>
              {items.map((game, index) => (
                <GameTile key={game.slug} game={game} featured={section.id === "cabinet" && index === 0 && !search}
                  locked={game.info.world === "baba" && !father && !parent && !coplay}
                  asleep={game.info.kind === "arcade" && evening && !coplay}
                  onGate={() => { sounds.tap(); setGate(game); }} />
              ))}
            </ul>
          </section>
        );
      })}
      {results.length === 0 && (
        <div className="home-game-empty" role="status">
          <p>Bu isimde oyun bulamadık.</p>
          <button type="button" onClick={() => { sounds.tap(); setQuery(""); setFilter("all"); }}>Tüm oyunları göster</button>
        </div>
      )}
      {gate && (
        <ArithmeticGate title={SHELL.babaCall} onCancel={() => setGate(null)} onPass={() => {
          startCoplay();
          enter();
          router.push(gameHref(gate.slug));
          setGate(null);
        }} />
      )}
    </main>
  );
}
