"use client";

import Link from "next/link";
import { assetPath } from "@/lib/asset";
import { useSpokenNav } from "@/components/home/spokenNav";
import { SayButton } from "@/components/SayButton";
import "./arcade-launch.css";

const title = "Atari Salonu";
export function ArcadeLaunch() {
  const go = useSpokenNav();
  return (
    <section
      className="home-arcade-launch"
      style={{
        backgroundImage: `linear-gradient(90deg,#0a1727 8%,#101c2ae8 47%,#0c162580),url("${assetPath("/games/arcade/serit-yarisi.webp")}")`,
      }}
    >
      <Link
        href="/atari/"
        onClick={(e) => {
          e.preventDefault();
          go(title, "/atari/");
        }}
      >
        <span className="home-arcade-stripes" aria-hidden />
        <strong>{title}</strong>
        <span className="home-arcade-enter">
          Salona gir <b aria-hidden>↗</b>
        </span>
      </Link>
      <SayButton
        label="Atari salonunu dinle"
        text="Atari Salonu. Yarış, keşif, dövüş ve uzay oyunlarını burada seç."
      />
    </section>
  );
}
