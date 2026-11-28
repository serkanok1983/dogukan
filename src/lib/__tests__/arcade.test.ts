import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CABINETS, cabinetCover } from "../arcade";
import { findActivity } from "../menu";
import { getActivityInfo } from "../worlds";

describe("Atari Salonu", () => {
  it("her kabin bir oyuna açılır ve kapağı statik yayına girer", () => {
    const slugs = CABINETS.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).toHaveLength(12);
    for (const { slug } of CABINETS) {
      expect(findActivity(slug)?.label, slug).toBeTruthy();
      expect(getActivityInfo(slug)?.kind, slug).toBe("arcade");
      const cover = cabinetCover(slug);
      expect(cover, slug).toMatch(/^\/games\/.*\.webp$/);
      expect(existsSync(path.join(process.cwd(), "public", cover!)), slug).toBe(
        true,
      );
    }
    expect(cabinetCover("bilinmeyen-kabin")).toBeUndefined();
  });
});
