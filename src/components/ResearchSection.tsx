import { researchEN } from "../contents/ResearchContent";
import { PreviewSectionLayout } from "./PreviewSectionLayout";

export function ResearchSection() {
  const r = researchEN;

  return (
    <PreviewSectionLayout
      id="research"
      heading={r.heading}
      headingAccent={r.headingAccent}
      body={r.body}
      ctaTo="/research"
      ctaLabel={r.viewAll}
      imagePosition="right"
      image={r.image}
      imageAlt={r.heading}
    />
  );
}
