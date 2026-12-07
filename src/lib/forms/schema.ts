import { z } from "astro/zod";
import { localizedIds, text } from "@/lib/shared/schemas";

const errorsOf = <K extends string>(codes: readonly [K, ...K[]]) =>
  z.object(Object.fromEntries(codes.map((code) => [code, text])) as Record<K, typeof text>);

/**
 * Shared form text and the four small forms (deck §7, plus the labels and
 * messages approved in contracts/candidate-copy.md on 2026-11-25).
 * The contact form's own text is in the `contact` collection.
 */
export const formsSchema = z.object({
  id: localizedIds("forms"),
  consent: z.object({ text, linkLabel: text }),
  error: text,
  messages: z.object({
    summaryHeading: text,
    titlePrefix: text,
    inlinePrefix: text,
    sending: text,
    invalidChoice: text,
  }),
  errors: z.object({
    name: errorsOf(["required", "too_long"]),
    email: errorsOf(["required", "invalid", "too_long"]),
    gathering: errorsOf(["required"]),
    bring: errorsOf(["required", "too_long"]),
    idea: errorsOf(["required", "too_long"]),
  }),
  interest: z.object({
    fields: z.object({ name: text, email: text }),
    button: text,
    success: text,
  }),
  gathering: z.object({
    title: text,
    fields: z.object({ name: text, email: text, gathering: text, bring: text }),
    options: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]+$/), label: text })).length(2),
    button: text,
    success: text,
  }),
  idea: z.object({ name: text, label: text, placeholder: text, button: text, success: text }),
  newsletter: z.object({ name: text, label: text, button: text, success: text }),
});

export type Forms = z.infer<typeof formsSchema>;
