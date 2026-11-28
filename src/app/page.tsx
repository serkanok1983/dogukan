import { HomeClient } from "@/components/HomeClient";
import { HomeSkeleton } from "@/components/home/HomeSkeleton";
import { EPISODES, episodeHref } from "@/lib/capsules";
import { TOPICS } from "@/lib/encyclopedia";

// Only the destinations travel to the browser. Full lesson and lab data stay on their routes.
const discoveries = [
  ...EPISODES.map(({ title, emoji, topic }) => ({
    title,
    emoji,
    href: episodeHref(topic),
    reference: false,
  })),
  ...TOPICS.map(({ title, emoji, slug }) => ({
    title,
    emoji,
    href: `/kesfet/${slug}/`,
    reference: true,
  })),
];

export default function HomePage() {
  // Sıra önemli: HomeClient hazır olunca `.home-live ~ .home-skeleton` iskeleti gizler.
  return (
    <>
      <HomeClient discoveries={discoveries} />
      <HomeSkeleton />
    </>
  );
}
