import { useEffect, lazy, Suspense } from "react";
import { useParams, useLocation, Navigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Navbar } from "../components/Navbar";
import { HomeSheets } from "../components/HomeSheets";
import { Footer } from "../components/Footer";
import { SectionSkeleton } from "../components/SectionSkeleton";

const VALID_SECTIONS = new Set([
  "home",
  "research",
  "highlight",
  "practicums",
  "projects",
  "members",
  "equipment",
]);

const ROUTE_META: Record<string, { title: string; description: string }> = {
  home: {
    title: "B401 Robotics & Intelligent Systems Lab",
    description:
      "Official digital presence of B401 Robotics and Intelligent Systems Laboratory, Departemen Teknik Komputer ITS Surabaya.",
  },
  research: {
    title: "Research & Publications — B401 Robotics Lab",
    description:
      "Explore peer-reviewed publications, autonomous systems, computer vision, and intelligent automation projects at B401 Lab.",
  },
  highlight: {
    title: "Member Achievements — B401 Robotics Lab",
    description:
      "National and international robotics competition achievements by B401 Lab members including RoboCup, FIRA, KRTI, and RoboBoat.",
  },
  equipment: {
    title: "Laboratories & Equipment — B401 Robotics Lab",
    description:
      "Explore B401 Lab rooms (TW2-901, B401, A108) and robotic testbeds, manipulators, mobile robots, and embedded platforms.",
  },
  practicums: {
    title: "Practicums & Courses — B401 Robotics Lab",
    description:
      "Hands-on practicum courses, syllabus modules, and laboratory guidebooks offered by B401 Robotics & Intelligent Systems Lab.",
  },
  projects: {
    title: "Featured Projects — B401 Robotics Lab",
    description:
      "Applied engineering, IoT, embedded systems, and robotics projects built by B401 Lab students and researchers.",
  },
  members: {
    title: "Members & Alumni — B401 Robotics Lab",
    description:
      "Meet the lecturers, supervisors, laboratory assistants, and alumni behind B401 Robotics & Intelligent Systems Lab.",
  },
};

const HighlightPage = lazy(() =>
  import("./HighlightPage").then((m) => ({ default: m.HighlightPage }))
);
const ResearchPage = lazy(() =>
  import("./ResearchPage").then((m) => ({ default: m.ResearchPage }))
);
const PracticumsSection = lazy(() =>
  import("../components/PracticumsSection").then((m) => ({ default: m.PracticumsSection }))
);
const ProjectsSection = lazy(() =>
  import("../components/ProjectsSection").then((m) => ({ default: m.ProjectsSection }))
);
const MembersSection = lazy(() =>
  import("../components/MembersSection").then((m) => ({ default: m.MembersSection }))
);
const EquipmentSection = lazy(() =>
  import("../components/EquipmentSection").then((m) => ({ default: m.EquipmentSection }))
);

export function LandingPage() {
  const { section } = useParams<{ section?: string }>();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname]);

  if (section && !VALID_SECTIONS.has(section)) {
    return <Navigate to="/" replace />;
  }

  const activeKey = section || "home";
  const meta = ROUTE_META[activeKey] ?? ROUTE_META.home!;

  return (
    <>
      <Helmet>
        <title>{meta.title}</title>
        <meta name="description" content={meta.description} />
      </Helmet>

      <div className="min-h-screen bg-slate-100 dark:bg-zinc-950 transition-colors duration-300 relative overflow-hidden">
        <div className="relative z-10 flex flex-col min-h-screen">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-4 focus:py-3 focus:min-h-[44px] focus:inline-flex focus:items-center focus:bg-zinc-900 focus:text-white dark:focus:bg-zinc-100 dark:focus:text-zinc-900 focus:font-mono focus:text-xs focus:uppercase focus:tracking-[0.16em]"
          >
            Skip to content
          </a>
          <Navbar />
          <main id="main-content" className="flex-1 pt-[4.5rem]">
            <div key={activeKey} className="animate-fade-in">
              <Suspense fallback={<SectionSkeleton label="Loading section" />}>
                {(!section || section === "home") && <HomeSheets />}

                {section === "research" && <ResearchPage />}

                {section === "highlight" && <HighlightPage />}

                {section === "practicums" && <PracticumsSection />}
                {section === "projects" && <ProjectsSection standalone />}
                {section === "members" && <MembersSection />}
                {section === "equipment" && <EquipmentSection />}
              </Suspense>
            </div>
          </main>
          <Footer />
        </div>
      </div>
    </>
  );
}
