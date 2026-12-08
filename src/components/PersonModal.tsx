import { useDialog } from "../hooks/useDialog";

interface PersonModalProps {
  person: {
    name: string;
    initials: string;
    image?: string;
    role: string;
    about?: string;
    specialty?: string;
    education?: readonly string[];
    expertise?: string;
    thesis?: readonly string[];
    experience?: readonly string[];
    achievements?: readonly string[];
    contact?: string;
    publicationsUrl?: string;
  };
  aboutLabel?: string;
  educationLabel: string;
  researchLabel: string;
  thesisLabel?: string;
  experienceLabel?: string;
  achievementsLabel?: string;
  contactLabel?: string;
  publicationsLabel?: string;
  publicationsCta?: string;
  showResearchHeader?: boolean;
  onClose: () => void;
}

export function PersonModal({
  person,
  aboutLabel,
  educationLabel,
  researchLabel,
  thesisLabel,
  experienceLabel,
  achievementsLabel,
  contactLabel,
  publicationsLabel,
  publicationsCta,
  showResearchHeader = true,
  onClose,
}: PersonModalProps) {
  const modalRef = useDialog(onClose);

  return (
    <dialog
      ref={modalRef}
      aria-labelledby="person-modal-title"
      closedby="any"
      className="m-auto w-full max-w-3xl max-h-[90vh] surface-raised overflow-hidden flex flex-col md:flex-row shadow-2xl p-0 fg animate-fade-in"
      style={{ animationDuration: "0.15s", animationDelay: "0s" }}
    >
      {/* Close Button */}
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 z-10 w-11 h-11 flex items-center justify-center bg-zinc-900/80 hover:bg-zinc-900 text-white border border-white/20 backdrop-blur-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        aria-label="Close dialog"
      >
        <svg aria-hidden="true" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Image / Initials Area */}
      <div className="w-full md:w-2/5 md:min-h-[400px] shrink-0 bg-zinc-100 dark:bg-white/5">
        {person.image ? (
          <img
            src={person.image}
            alt={person.name}
            width={480}
            height={640}
            className="w-full h-full object-cover object-top"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="w-full h-full min-h-[250px] bg-zinc-800 flex items-center justify-center text-white font-display font-bold text-7xl">
            {person.initials}
          </div>
        )}
      </div>

      {/* Info Area */}
      <div className="flex-1 p-6 sm:p-8 overflow-y-auto scrollbar-fade">
        <h3 id="person-modal-title" className="font-display font-bold text-xl md:text-2xl fg leading-tight mb-2 pr-10">
          {person.name}
        </h3>
        <p className="fg-muted font-medium text-sm mb-6 pb-6 border-b border-hairline">
          {person.role}
          {person.specialty ? ` • ${person.specialty}` : ""}
        </p>

        <div className="space-y-6">
          {person.about && (
            <div>
              <h4 className="text-xs font-bold fg uppercase tracking-wider mb-3">
                {aboutLabel || "About"}
              </h4>
              <p className="text-sm fg-muted leading-relaxed whitespace-pre-line">
                {person.about}
              </p>
            </div>
          )}

          {person.education && person.education.length > 0 && (
            <div>
              <h4 className="text-xs font-bold fg uppercase tracking-wider mb-3">
                {educationLabel}
              </h4>
              <ul className="space-y-2">
                {person.education.map((edu, i) => (
                  <li
                    key={i}
                    className="text-sm fg-muted flex items-start gap-2.5"
                  >
                    <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-zinc-400 mt-1.5 shrink-0" />
                    <span className="leading-relaxed">{edu}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {person.thesis && person.thesis.length > 0 && (
            <div>
              <h4 className="text-xs font-bold fg uppercase tracking-wider mb-3">
                {thesisLabel}
              </h4>
              <ul className="space-y-2">
                {person.thesis.map((item, i) => (
                  <li
                    key={i}
                    className="text-sm fg-muted flex items-start gap-2.5"
                  >
                    <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-zinc-400 mt-1.5 shrink-0" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {person.expertise && (
            <div>
              {showResearchHeader && (
                <h4 className="text-xs font-bold fg uppercase tracking-wider mb-3">
                  {researchLabel}
                </h4>
              )}
              <p className="text-sm fg-muted leading-relaxed">
                {person.expertise}
              </p>
            </div>
          )}

          {person.publicationsUrl && (
            <div>
              <h4 className="text-xs font-bold fg uppercase tracking-wider mb-3">
                {publicationsLabel ?? "Publications"}
              </h4>
              <a
                href={person.publicationsUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open publication profile for ${person.name}`}
                className="flex items-center justify-between gap-3 min-h-[44px] border border-hairline px-4 py-3 text-sm text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-white/30 transition-colors focus-ring"
              >
                <span>{publicationsCta ?? "Open Publication Profile"}</span>
                <span aria-hidden="true" className="shrink-0">↗</span>
              </a>
            </div>
          )}

          {person.experience && person.experience.length > 0 && (
            <div>
              <h4 className="text-xs font-bold fg uppercase tracking-wider mb-3">
                {experienceLabel}
              </h4>
              <ul className="space-y-2">
                {person.experience.map((exp, i) => (
                  <li
                    key={i}
                    className="text-sm fg-muted flex items-start gap-2.5"
                  >
                    <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-zinc-400 mt-1.5 shrink-0" />
                    <span className="leading-relaxed">{exp}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {person.achievements && person.achievements.length > 0 && (
            <div>
              <h4 className="text-xs font-bold fg uppercase tracking-wider mb-3">
                {achievementsLabel}
              </h4>
              <ul className="space-y-2">
                {person.achievements.map((ach, i) => (
                  <li
                    key={i}
                    className="text-sm fg-muted flex items-start gap-2.5"
                  >
                    <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-zinc-400 mt-1.5 shrink-0" />
                    <span className="leading-relaxed">{ach}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {person.contact && (
            <div>
              <h4 className="text-xs font-bold fg uppercase tracking-wider mb-3">
                {contactLabel}
              </h4>
              <ul className="space-y-2">
                {person.contact
                  .split("•")
                  .map((item) => item.trim())
                  .filter(Boolean)
                  .map((item, i) => (
                    <li
                      key={i}
                      className="text-sm fg-muted flex items-start gap-2.5"
                    >
                      <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-zinc-400 mt-1.5 shrink-0" />
                      {item.startsWith("http://") || item.startsWith("https://") ? (
                        <a
                          href={item}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center min-h-[44px] leading-relaxed break-words underline fg hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors focus-ring"
                        >
                          {item.replace(/^https?:\/\/(www\.)?/, "")} ↗
                        </a>
                      ) : item.includes("@") && !item.includes(" ") ? (
                        <a
                          href={`mailto:${item}`}
                          className="inline-flex items-center min-h-[44px] leading-relaxed break-words underline fg hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors focus-ring"
                        >
                          {item}
                        </a>
                      ) : (
                        <span className="leading-relaxed break-words">{item}</span>
                      )}
                    </li>
                  ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
