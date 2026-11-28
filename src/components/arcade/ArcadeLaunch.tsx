"use client";

import Link from "next/link";
import { assetPath } from "@/lib/asset";
import { sounds } from "@/lib/sounds";
import "./arcade-launch.css";

export function ArcadeLaunch() {
  return (
    <nav className="home-arcade-launch" aria-label="Oyun seçimi">
      <Link href="/atari/" aria-label="Tüm oyunlar · Atari Salonu"
        onClick={() => { sounds.unlock(); sounds.tap(); }}>
        <span className="home-arcade-frames" aria-hidden>
          {["serit-yarisi", "kup-vadisi", "yorunge-kirici"].map(slug => (
            <i key={slug} style={{ backgroundImage: `url("${assetPath(`/games/arcade/${slug}.webp`)}")` }} />
          ))}
        </span>
        <span className="home-arcade-title"><span>Atari Salonu</span><strong>Tüm oyunlar</strong></span>
        <span className="home-arcade-enter" aria-hidden>▶</span>
      </Link>
    </nav>
  );
}
