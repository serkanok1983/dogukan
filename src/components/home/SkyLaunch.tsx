"use client";

import Image from "next/image";
import Link from "next/link";
import { assetPath } from "@/lib/asset";
import { sounds } from "@/lib/sounds";
import { SKY_HREF, SKY_TITLE } from "./SkyCover";

export function SkyLaunch({
  sleeping,
  chooseProfile,
}: {
  sleeping: boolean;
  chooseProfile?: () => void;
}) {
  const action = sleeping ? "Sabah oynayalım" : "Maceraya başla";
  const body = (
    <>
      <Image
        width={700}
        height={340}
        src={assetPath("/games/gok-adalari.webp")}
        alt=""
        unoptimized
        loading="eager"
      />
      <span className="home-lib-caption">
        <strong>{SKY_TITLE}</strong>
        <span>{action}</span>
      </span>
      <span className="home-lib-arrow" aria-hidden>
        {sleeping ? "☾" : "▶"}
      </span>
    </>
  );
  const classes = "home-lib-item home-lib-cover";
  return sleeping || chooseProfile ? (
    <button
      type="button"
      className={classes}
      aria-label={chooseProfile ? SKY_TITLE : action}
      disabled={sleeping}
      onClick={chooseProfile}
    >
      {body}
    </button>
  ) : (
    <Link
      className={classes}
      prefetch={false}
      href={SKY_HREF}
      aria-label={action}
      onClick={() => {
        sounds.unlock();
        sounds.tap();
      }}
    >
      {body}
    </Link>
  );
}
