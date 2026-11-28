import "./home.css";
import Image from "next/image";
import { assetPath } from "@/lib/asset";
import { HomeWordmark } from "./SkyCover";

export function HomeSkeleton() {
  return (
    <div className="home-skeleton" aria-busy="true">
      <div className="home-map home-expedition">
        <div className="home-bar home-bar-skeleton">
          <HomeWordmark />
        </div>
        <h1>Oyunlar ve keşifler</h1>
        <Image
          className="home-loading-cover"
          src={assetPath("/games/gok-adalari.webp")}
          width={1200}
          height={400}
          alt="Gök Adaları"
          unoptimized
          loading="eager"
        />
      </div>
    </div>
  );
}
