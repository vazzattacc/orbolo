import { z } from "astro/zod";
import { localizedIds, photoRef, text } from "@/lib/shared/schemas";
import { CHANNELS, DAYS, INTEREST_CODES, PARTS } from "@/lib/forms/rules";

const optionsOf = <K extends string>(codes: readonly K[]) =>
  z.object(Object.fromEntries(codes.map((code) => [code, text])) as Record<K, typeof text>);
const errorsOf = <K extends string>(codes: readonly K[]) => optionsOf(codes);

/**
 * The Request a call form and page (specs/006-site-restructure FR-CON-001…011).
 * Deck copy (`contact.*`) plus the labels and messages approved in
 * contracts/candidate-copy.md on 2026-11-25. Name and email labels and
 * messages, the consent line and the generic error are shared (`forms`).
 * Option keys are the stored codes, so a missing label fails the build.
 */
export const contactPageSchema = z.object({
  id: localizedIds("contact"),
  headline: text,
  subline: text,
  photo: photoRef,
  form: z.object({
    interest: z.object({ legend: text, options: optionsOf(INTEREST_CODES) }),
    bestTimes: z.object({
      legend: text,
      days: z.object({ legend: text, options: optionsOf(DAYS) }),
      parts: z.object({ legend: text, options: optionsOf(PARTS) }),
      /** Contains {zone}. */
      zoneLine: text.includes("{zone}"),
      zoneLabel: text,
    }),
    /** Vaz's choice for field 5's legend (FR-CON-002); not the deck's field text. */
    channel: z.object({ legend: text, options: optionsOf(CHANNELS) }),
    phone: z.object({ label: text, hint: text }),
    /** `remaining` contains {n}. */
    notes: z.object({ label: text, remaining: text.includes("{n}") }),
    button: text,
    success: text,
  }),
  errors: z.object({
    interest: errorsOf(["required"]),
    bestDays: errorsOf(["required"]),
    bestParts: errorsOf(["required"]),
    timeZone: errorsOf(["required", "invalid"]),
    channel: errorsOf(["required"]),
    phone: errorsOf(["required", "too_short", "too_long"]),
    notes: errorsOf(["too_long"]),
  }),
  /** Contains {email}; shown after a failure once a team address is set. */
  emailLead: text.includes("{email}"),
  thanks: z.object({ h1: text, homeLabel: text }),
  errorPage: z.object({ h1: text, backLabel: text }),
});

export type ContactPage = z.infer<typeof contactPageSchema>;
