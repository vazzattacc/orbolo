import { z } from "astro/zod";
import { localizedIds, text } from "@/lib/shared/schemas";

/**
 * Interface text shared by every page: menu, footer and the small labels the
 * deck doesn't provide (specs/006-site-restructure/contracts/candidate-copy.md,
 * approved 2026-11-25). The menu and footer link lists are code-level
 * (spec 002 R3, FR-NAV6-001); only their labels live here.
 */
export const siteSchema = z.object({
  id: localizedIds("site"),
  skipToContent: text,
  languageNames: z.object({ en: text, es: text }),
  nav: z.object({
    label: text,
    logo: text,
    language: text,
    links: z.object({ capital: text, markets: text, opportunities: text, about: text }),
    callButton: text,
  }),
  footer: z.object({
    line: text,
    company: text,
    linksLabel: text,
    links: z.object({
      capital: text,
      markets: text,
      opportunities: text,
      about: text,
      media: text,
    }),
    legalLabel: text,
    legal: z.object({ imprint: text, privacy: text, terms: text }),
    newsletter: text,
    /** Contains {year} (kept by Vaz 2026-11-25; not in the deck). */
    copyright: text.includes("{year}"),
    logoAlt: text,
  }),
  card: z.object({
    /** Contain {title}. */
    viewMore: text.includes("{title}"),
    back: text,
    flipBack: text.includes("{title}"),
  }),
  partnerBand: z.object({ label: text, pause: text, play: text }),
  panel: z.object({ close: text }),
  metric: z.object({ asOf: text, units: z.record(z.string(), text) }),
});

export type Site = z.infer<typeof siteSchema>;
