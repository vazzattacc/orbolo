/**
 * Decides whether the forms send (specs/006-site-restructure FR-GATE6-001).
 * The forms are always shown; this only says whether pressing Send goes
 * anywhere. Pure, so every combination is unit-tested; forms-repository.ts
 * feeds it the real values.
 *
 * Production: forms send only when the endpoint is configured AND Vaz/counsel
 * approved the privacy wording (`settings.contactFormPrivacyApproved`, which
 * nothing in 006 changes).
 *
 * `astro dev` with CONTACT_FORM_PREVIEW=true (set only by the e2e run,
 * scripts/ensure-dev-server.mjs): the approval is waived so sending can be
 * tested against a mock, and a reserved address (RFC 2606, reaches nobody)
 * stands in for a missing team email. The flag is ignored outside dev.
 */
export interface GateInput {
  /** PUBLIC_CONTACT_ENDPOINT */
  endpoint: string | undefined;
  /** import.meta.env.DEV */
  isDev: boolean;
  /** CONTACT_FORM_PREVIEW */
  preview: boolean;
  /** settings.contactFormPrivacyApproved */
  privacyApproved: boolean;
  /** settings.contactEmail */
  contactEmail: string | undefined;
}

export type FormGate =
  { sends: false } | { sends: true; endpoint: string; contactEmail: string | undefined };

export const PREVIEW_CONTACT_EMAIL = "contact@example.com";

export function resolveFormGate(input: GateInput): FormGate {
  if (!input.endpoint) return { sends: false };
  if (input.isDev && input.preview) {
    return {
      sends: true,
      endpoint: input.endpoint,
      contactEmail: input.contactEmail ?? PREVIEW_CONTACT_EMAIL,
    };
  }
  if (!input.privacyApproved) return { sends: false };
  return { sends: true, endpoint: input.endpoint, contactEmail: input.contactEmail };
}
