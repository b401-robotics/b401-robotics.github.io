import { lazy, Suspense } from "react";
import { ResearchHero } from "../components/ResearchHero";
import { SectionSkeleton } from "../components/SectionSkeleton";

const ResearchPapersSection = lazy(() =>
  import("../components/ResearchPapersSection").then((m) => ({
    default: m.ResearchPapersSection,
  }))
);
const ProjectsSection = lazy(() =>
  import("../components/ProjectsSection").then((m) => ({
    default: m.ProjectsSection,
  }))
);

export function ResearchPage() {
  return (
    <>
      <ResearchHero />

      <Suspense fallback={<SectionSkeleton />}>
        <ResearchPapersSection />
      </Suspense>

      <Suspense fallback={<SectionSkeleton />}>
        <ProjectsSection />
      </Suspense>
    </>
  );
}