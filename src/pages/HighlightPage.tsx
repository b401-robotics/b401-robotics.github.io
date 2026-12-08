import { lazy, Suspense } from "react";
import { HighlightHero } from "../components/HighlightHero";
import { SectionSkeleton } from "../components/SectionSkeleton";

const AchievementSection = lazy(() =>
  import("../components/AchievementSection").then((m) => ({
    default: m.AchievementSection,
  }))
);

export function HighlightPage() {
  return (
    <>
      <HighlightHero />
      <Suspense fallback={<SectionSkeleton />}>
        <AchievementSection />
      </Suspense>
    </>
  );
}