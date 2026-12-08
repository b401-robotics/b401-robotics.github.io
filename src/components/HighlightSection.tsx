import { highlightEN } from "../contents/HighlightContent";
import { PreviewSectionLayout } from "./PreviewSectionLayout";

export function HighlightSection() {
  const t = highlightEN;

  return (
    <PreviewSectionLayout
      id="highlight"
      heading={t.heading}
      headingAccent={t.headingAccent}
      body={t.body}
      ctaTo="/highlight"
      ctaLabel={t.viewAll}
      imagePosition="left"
      image={t.image}
      imageAlt={t.heading}
    />
  );
}
