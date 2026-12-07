import type { FaqGroup } from "./faq-repository";

/**
 * FAQPage structured data for Home (FR-HOME-007), built from the same entries
 * the page renders, so the two can't drift apart (SC-010).
 */
export function faqJsonLd(groups: FaqGroup[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: groups
      .flatMap((group) => group.items)
      .map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
  };
}

/** The JSON for a <script type="application/ld+json">; "<" can't end the element early. */
export function faqJsonLdScript(groups: FaqGroup[]): string {
  return JSON.stringify(faqJsonLd(groups)).replace(/</g, "\\u003c");
}
