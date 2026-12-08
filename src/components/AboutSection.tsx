import { aboutEN } from "../contents/AboutContent";
import { navEN } from "../contents/NavContent";
import LogoLight from "../assets/logo/B401_transparent.webp";

export function AboutSection() {
  const tAbout = aboutEN;
  const tNav = navEN;

  return (
    <section id="about" className="section-padding flex flex-col">
      <div className="max-w-[85rem] w-full mx-auto animate-fade-in" style={{ animationDelay: "0.1s" }}>
        <header className="mb-14 flex flex-col gap-4 border-b border-hairline pb-10 md:flex-row md:items-end md:justify-between">
          <h2 className="section-heading max-w-2xl text-4xl md:text-6xl">
            {tAbout.heading}{" "}
            <span className="fg-muted">{tAbout.headingAccent}</span>
          </h2>
          <p className="max-w-xl text-base leading-relaxed fg-muted md:text-lg">
            {tAbout.body}
          </p>
        </header>

        <div className="text-center">
          <div className="flex items-center justify-center gap-4 md:gap-6 mb-10">
            <img
              src={LogoLight}
              alt="B401 Robotics logo"
              width={112}
              height={112}
              className="w-20 h-20 md:w-28 md:h-28 object-contain shrink-0 dark:invert"
              loading="lazy"
              decoding="async"
            />
            <span className="font-display font-semibold fg text-left text-xl md:text-2xl leading-tight whitespace-pre-line">
              {tNav.labName}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
