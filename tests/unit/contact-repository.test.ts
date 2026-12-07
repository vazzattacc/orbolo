import { describe, expect, it } from "vitest";
import { getContactPage } from "../../src/lib/contact/contact-repository";
import { contactPageSchema, type ContactPage } from "../../src/lib/contact/schema";
import { CHANNELS, DAYS, INTEREST_CODES, PARTS } from "../../src/lib/forms/rules";

// specs/006-site-restructure FR-CON-001…005 (deck wording: deck-fidelity.test.ts)
const strings = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : value && typeof value === "object"
      ? Object.values(value).flatMap(strings)
      : [];

describe("getContactPage", () => {
  it("resolves in English; no Spanish entry is kept (FR-GEN6-006)", async () => {
    expect((await getContactPage("en")).id).toBe("contact");
    await expect(getContactPage("es")).rejects.toThrow("contact-es");
  });

  it("has a non-empty string everywhere (the hero photo is decorative: empty alt)", async () => {
    const { photo, ...page } = await getContactPage();
    expect(photo.alt).toBe("");
    for (const value of strings(page)) expect(value.trim().length).toBeGreaterThan(0);
  });

  it("labels every stored code, independent of language", async () => {
    const { form } = await getContactPage();
    expect(Object.keys(form.interest.options)).toEqual([...INTEREST_CODES]);
    expect(Object.keys(form.bestTimes.days.options)).toEqual([...DAYS]);
    expect(Object.keys(form.bestTimes.parts.options)).toEqual([...PARTS]);
    expect(Object.keys(form.channel.options)).toEqual([...CHANNELS]);
  });

  it("uses Vaz's legend for field 5 and the approved candidates", async () => {
    const { form, errors } = await getContactPage();
    expect(form.channel.legend).toBe("How you’d like to talk");
    expect(form.phone.label).toBe("Phone or WhatsApp number");
    expect(form.bestTimes.parts.options.morning).toBe("Morning (8–12)");
    expect(errors.phone.too_short).toBe("Enter the full number, with at least 6 digits");
  });

  it("keeps the placeholders the page substitutes", async () => {
    const page = await getContactPage();
    expect(page.form.notes.remaining).toContain("{n}");
    expect(page.form.bestTimes.zoneLine).toContain("{zone}");
    expect(page.emailLead).toContain("{email}");
  });
});

describe("contactPageSchema", () => {
  it("rejects an entry that lacks an option label or an error message", async () => {
    const page: ContactPage = structuredClone(await getContactPage());
    expect(contactPageSchema.safeParse(page).success).toBe(true);
    const days: Partial<ContactPage["form"]["bestTimes"]["days"]["options"]> = {
      ...page.form.bestTimes.days.options,
    };
    delete days.sun;
    const noSunday = structuredClone(page) as unknown as Record<string, unknown>;
    (noSunday.form as ContactPage["form"]).bestTimes.days.options =
      days as ContactPage["form"]["bestTimes"]["days"]["options"];
    expect(contactPageSchema.safeParse(noSunday).success).toBe(false);
    const phone: Partial<ContactPage["errors"]["phone"]> = { ...page.errors.phone };
    delete phone.too_short;
    expect(
      contactPageSchema.safeParse({ ...page, errors: { ...page.errors, phone } }).success,
    ).toBe(false);
  });
});
