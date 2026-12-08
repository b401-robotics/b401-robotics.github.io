import { researchPapers, type ResearchPaper } from "../contents/researchPapers";
import { alumni, assistants, lecturers } from "../contents/memberList";

/**
 * Normalize names for consistent matching.
 * Handles capitalization, punctuation, and diacritics.
 */
const normalizeName = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * Remove academic titles from lecturer names before comparing them
 * with publication author names.
 */
const lecturerAuthorNames = lecturers
  .map(({ name }) =>
    normalizeName(
      name.replace(
        /\b(?:prof(?:essor)?|dr|ir|s\.?t|m\.?sc|m\.?t|m\.?eng)\b\.?/gi,
        " "
      )
    )
  )
  .filter(Boolean);

/**
 * Non-lecturer laboratory members:
 * - Current laboratory assistants
 * - Laboratory alumni
 */
const nonLecturerMemberNames = [
  ...assistants.map(({ name }) => name),
  ...alumni.map(({ name }) => name),

  // Author abbreviation used in the quadruped movement-plan publication.
  "V. G. A. B. M. Putu",
]
  .map(normalizeName)
  .filter(Boolean);

/**
 * Checks whether at least one known author name appears in the
 * publication's author list.
 */
const hasMatchingAuthor = (
  authors: string,
  knownNames: string[]
): boolean => {
  const normalizedAuthors = ` ${normalizeName(authors)} `;

  return knownNames.some((name) =>
    normalizedAuthors.includes(` ${name} `)
  );
};

/**
 * Checks explicit publication affiliation metadata.
 * This deliberately does not inspect the venue or description.
 */
const hasComputerEngineeringAffiliation = (
  paper: ResearchPaper
): boolean =>
  paper.affiliations?.some((affiliation) => {
    const normalized = normalizeName(affiliation);

    return (
      normalized.includes("department of computer engineering") ||
      normalized.includes("departemen teknik komputer")
    );
  }) ?? false;

/**
 * Publication inclusion criteria:
 *
 * 1. Department attribution:
 *    The publication explicitly identifies the Department of Computer
 *    Engineering AND at least one of the six laboratory lecturers
 *    appears in its author list.
 *
 * 2. Non-lecturer laboratory member:
 *    At least one current laboratory assistant or alumnus appears
 *    in the author list.
 *
 * Lecturer authorship alone is NOT sufficient.
 */
const sortedResearchPapers = researchPapers
  .filter((paper) => {
    const departmentAndLecturer =
      hasComputerEngineeringAffiliation(paper) &&
      hasMatchingAuthor(paper.authors, lecturerAuthorNames);

    const laboratoryMemberPublication = hasMatchingAuthor(
      paper.authors,
      nonLecturerMemberNames
    );

    return departmentAndLecturer || laboratoryMemberPublication;
  })
  .sort((a, b) => b.year - a.year);

export function ResearchPapersSection() {
  const years = sortedResearchPapers.map((paper) => paper.year);
  const hasYears = years.length > 0;
  const newestYear = hasYears ? Math.max(...years) : 0;
  const oldestYear = hasYears ? Math.min(...years) : 0;

  return (
    <section id="research-papers" className="section-padding flex flex-col">
      <div className="max-w-[85rem] w-full mx-auto">
        {/* Section Header */}
        <div
          className="mb-10 animate-fade-in"
          style={{ animationDelay: "0.1s" }}
        >
          <h2 className="section-heading mb-3 text-2xl md:text-3xl">
            Research Papers{" "}
            <span className="fg-muted">& Publications</span>
          </h2>

          <p className="fg-muted text-sm md:text-base max-w-2xl leading-relaxed">
            Explore research publications authored by members of the Robotics
            and Intelligent Systems Laboratory and researchers affiliated with
            the Department of Computer Engineering at ITS. These works cover
            robotics, artificial intelligence, computer vision, embedded
            systems, autonomous systems, and intelligent automation.
          </p>

          <p className="mt-4 kicker fg-muted">
            {sortedResearchPapers.length} PUBLICATIONS
            {hasYears ? ` · ${oldestYear}–${newestYear}` : ""} · NEWEST FIRST
          </p>
        </div>

        {/* Publications Grid */}
        <div
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 animate-fade-in"
          style={{ animationDelay: "0.2s" }}
        >
          {sortedResearchPapers.map((paper, index) => (
            <article
              key={`${paper.year}-${paper.title}`}
              className="group flex flex-col surface p-5 md:p-6 transition-colors duration-300 hover:border-zinc-400 dark:hover:border-white/30"
            >
              {/* Metadata */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-2 mb-4">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] fg-meta">
                  {paper.category}
                </span>

                <span aria-hidden="true" className="fg-meta">•</span>

                <span className="font-mono text-[11px] tabular-nums fg-muted">
                  {paper.year}
                </span>

                <span aria-hidden="true" className="fg-meta">•</span>

                <span className="font-mono text-[11px] tabular-nums fg-muted">
                  #{index + 1}
                </span>
              </div>

              {/* Paper Title */}
              <h3 className="font-display font-bold text-lg md:text-xl tracking-tight fg mb-4 leading-snug group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition-colors">
                {paper.title}
              </h3>

              {/* Authors */}
              <div className="mb-4">
                <span className="block font-mono text-[11px] uppercase tracking-[0.14em] fg-muted mb-1.5">
                  AUTHORS
                </span>

                <p className="text-xs md:text-sm fg-meta leading-relaxed">
                  {paper.authors}
                </p>
              </div>

              {/* Description */}
              <p className="fg-muted text-sm leading-relaxed mb-5">
                {paper.description}
              </p>

              {/* Venue and Link */}
              <div className="mt-auto pt-4 border-t border-hairline">
                <p className="text-xs fg-muted leading-relaxed mb-4">
                  {paper.venue}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-[11px] uppercase tracking-wider fg-muted border border-zinc-300 dark:border-white/15 px-2.5 py-1">
                    {paper.linkLabel}
                  </span>

                  <a
                    href={paper.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open publication: ${paper.title}`}
                    className="inline-flex items-center gap-2 min-h-[44px] px-1 text-xs font-semibold fg hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors focus-ring"
                  >
                    View Paper
                    <span
                      aria-hidden="true"
                      className="text-sm transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-0.5"
                    >
                      ↗
                    </span>
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}