import Image from "next/image";
import type { ReactNode } from "react";
import { assetPath } from "@/lib/asset";
import "./sky-cover.css";

export const SKY_TITLE = "Gök Adaları";
export const SKY_MISSION = "Fenerleri yak, Yıldız vapuruna yol göster.";
export const SKY_HREF = "/aktivite/gok-adalari/";
export const HOME_TITLE = "Doğukan’ın Yeri";

export function HomeWordmark() {
  return (
    <span className="home-wordmark">
      <span className="home-gem" aria-hidden />
      {HOME_TITLE}
    </span>
  );
}

export function SkyArt() {
  return (
    <Image
      className="home-sky-art"
      src={assetPath("/games/gok-adalari.webp")}
      alt=""
      fill
      sizes="100vw"
      loading="eager"
      fetchPriority="high"
      unoptimized
    />
  );
}

/** Görsel ve metin sunucu iskeletinde de aynıdır. Etkileşimleri çağıran ekran sağlar. */
export function SkyCover({ children }: { children?: ReactNode }) {
  return (
    <section className="home-sky-cover" aria-label={SKY_TITLE}>
      <SkyArt />
      <div className="home-sky-caption">
        <h1 className="home-sky-title">
          <span>Gök</span> <span>Adaları</span>
        </h1>
        <p className="home-sky-mission">{SKY_MISSION}</p>
        {children}
      </div>
    </section>
  );
}
