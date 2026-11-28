"use client";

import Link from "next/link";
import { assetPath } from "@/lib/asset";
import { sounds } from "@/lib/sounds";
import "./arcade-launch.css";

const title = "Atari Salonu";
export function ArcadeLaunch() {
  return (
    <section
      className="home-arcade-launch"
      style={{
        backgroundImage: `linear-gradient(90deg,#0a1727 8%,#101c2ae8 47%,#0c162580),url("${assetPath("/games/arcade/serit-yarisi.webp")}")`,
      }}
    >
      <Link
        href="/atari/"
        onClick={() => { sounds.unlock(); sounds.tap(); }}
      >
        <span className="home-arcade-stripes" aria-hidden />
        <strong>{title}</strong>
        <span className="home-arcade-enter">
          Salona gir <b aria-hidden>↗</b>
        </span>
      </Link>
    </section>
  );
}
