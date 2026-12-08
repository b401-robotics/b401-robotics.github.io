import { highlightEN } from "../contents/HighlightContent";

export function HighlightHero() {
  const t = highlightEN;

  return (
    <section
      id="highlight-hero"
      className="px-6 md:px-10 lg:px-14 pt-12 pb-0 md:pt-16"
    >
      <div className="max-w-[85rem] w-full mx-auto">
        <header
          className="section-header animate-fade-in"
          style={{ animationDelay: "0.1s" }}
        >
          <div>
            <h1 className="section-heading text-4xl md:text-6xl">
              {t.heading}{" "}
              <span className="fg-muted">{t.headingAccent}</span>
            </h1>
          </div>
          <p className="max-w-xl text-base leading-relaxed fg-muted md:text-lg">
            {t.body}
          </p>
        </header>
      </div>
    </section>
  );
}
