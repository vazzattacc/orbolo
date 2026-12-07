import { z } from "astro/zod";
import { PHOTO_NAMES } from "@/assets/photos/names";
import { INTEREST_CODES } from "@/lib/forms/rules";

/**
 * Shapes shared by the 006 content collections
 * (specs/006-site-restructure/data-model.md §1).
 */
export const text = z.string().min(1);

/** The interest codes of the contact form (FR-CON-001 #3), from the form rules. */
export const interestCode = z.enum(INTEREST_CODES);

/** A photo from the library. `alt` is empty only where the photo is decorative. */
export const photoRef = z.object({
  name: z.enum(PHOTO_NAMES),
  alt: z.string(),
  focus: z.string().optional(),
  focusNarrow: z.string().optional(),
});
export type PhotoRef = z.infer<typeof photoRef>;

/** An internal route or an in-page anchor; never a bare "#" (FR-GEN6-005). */
export const internalHref = z
  .string()
  .regex(/^(\/[^/]|\/$|#[A-Za-z])/, "href must be an internal route or an in-page anchor");

/**
 * What a button does. `call` opens the Request a call panel (a link to
 * /contact without JavaScript); `order` goes to the order page and renders
 * nothing while that page is not published (FR-ORD-003).
 */
export const action = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("link"),
    label: text,
    href: internalHref,
    /** A visible arrow after the label, hidden from assistive technology (FR-OPP-002). */
    arrow: text.optional(),
  }),
  z.object({ kind: z.literal("call"), label: text, interest: interestCode.optional() }),
  z.object({ kind: z.literal("order"), label: text }),
]);
export type Action = z.infer<typeof action>;

export const closing = z.object({
  line: text,
  cta: action,
  /** The CtaCollage photos; without them the closing has no collage. */
  photos: z.tuple([photoRef, photoRef, photoRef]).optional(),
});
export type Closing = z.infer<typeof closing>;

export const labelled = z.object({ label: text, body: text });

/** Content entry ids: "<name>" for English, "<name>-es" for Spanish (FR-GEN6-006). */
export function localizedIds<T extends string>(name: T) {
  return z.enum([name, `${name}-es`] as [T, `${T}-es`]);
}
