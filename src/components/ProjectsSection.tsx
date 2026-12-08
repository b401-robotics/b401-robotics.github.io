import { projectsEN } from "../contents/ProjectsContent";

interface ProjectsSectionProps {
  standalone?: boolean;
}

export function ProjectsSection({ standalone = false }: ProjectsSectionProps = {}) {
  const t = projectsEN;

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "Completed": return t.statusCompleted;
      case "Active": return t.statusActive;
      case "Research": return t.statusResearch;
      default: return status;
    }
  };

  const HeadingTag = standalone ? "h1" : "h2";

  return (
    <section
      id="projects"
      className="section-padding flex flex-col"
    >
      <div className="max-w-[85rem] w-full mx-auto">
        {/* Header */}
        <div className="mb-10 shrink-0 animate-fade-in relative" style={{ animationDelay: "0.1s" }}>
          <HeadingTag className={`section-heading mb-3 ${standalone ? "text-4xl md:text-6xl" : "text-2xl md:text-3xl"}`}>
            {t.heading} <span className="fg-muted">{t.headingAccent}</span>
          </HeadingTag>
          <p className="fg-muted text-sm md:text-base max-w-2xl leading-relaxed">
            {t.body}
          </p>
        </div>

        {/* Project grid */}
        <div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10 pb-2 animate-fade-in" style={{ animationDelay: "0.2s" }}>
            {t.items.map((project) => (
              <article key={project.title} className="flex flex-col">
                {/* Image on top */}
                <div className="corner-frame aspect-[16/10] w-full mb-5">
                  {project.image ? (
                    <img
                      src={project.image}
                      alt={project.title}
                      width={640}
                      height={400}
                      className="h-full w-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : null}
                </div>

                {/* Metadata line */}
                <div className="kicker mb-3">
                  {t.sectionLabel} <span aria-hidden="true" className="fg-meta">•</span> {getStatusLabel(project.status)}
                </div>

                {/* Title */}
                <h3 className="font-display font-bold text-xl md:text-2xl tracking-tight fg mb-3 leading-snug">
                  {project.title}
                </h3>

                {/* Description */}
                <p className="fg-muted text-sm md:text-base leading-relaxed mb-4">
                  {project.description}
                </p>

                {/* Members */}
                {project.tags && project.tags.length > 0 && (
                  <div className="mt-auto pt-2 flex flex-wrap items-center gap-1.5">
                    <span className="kicker mr-1">
                      Member:
                    </span>
                    {project.tags.map((member) => (
                      <span
                        key={member}
                        className="inline-flex items-center px-2.5 py-1 border border-zinc-300 text-xs text-zinc-700 dark:border-white/15 dark:text-zinc-300"
                      >
                        {member}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
