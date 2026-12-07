import { getEntry } from "astro:content";
import { PUBLIC_CONTACT_ENDPOINT } from "astro:env/client";
import { CONTACT_FORM_PREVIEW } from "astro:env/server";
import { localizedId, type Locale } from "@/i18n";
import { getContactSettings } from "@/lib/settings/settings-repository";
import { resolveFormGate, type FormGate } from "./gate";
import type { Forms } from "./schema";

/** Sole consumer of the `forms` content collection. Throws if the entry is missing. */
export async function getForms(locale: Locale = "en"): Promise<Forms> {
  const id = localizedId("forms", locale);
  const entry = await getEntry("forms", id);
  if (!entry) {
    throw new Error(`getForms: the 'forms' content collection has no '${id}' entry`);
  }
  return entry.data;
}

/**
 * The one place that decides whether the forms send (FR-GATE6-001). Every
 * form, the panels and the result pages ask this, so they can't disagree.
 */
export async function getFormGate(): Promise<FormGate> {
  const settings = await getContactSettings();
  return resolveFormGate({
    endpoint: PUBLIC_CONTACT_ENDPOINT,
    isDev: import.meta.env.DEV,
    preview: CONTACT_FORM_PREVIEW,
    privacyApproved: settings.contactFormPrivacyApproved,
    contactEmail: settings.contactEmail,
  });
}
