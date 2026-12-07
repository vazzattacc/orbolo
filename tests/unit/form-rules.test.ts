import { describe, expect, it } from "vitest";
import {
  ERROR_CODES,
  FIELDS,
  LIMITS,
  needsPhone,
  validate,
  type Values,
} from "../../src/lib/forms/rules";

// specs/006-site-restructure FR-CON-001, FR-FORM-002, data-model.md §4.
// Replaces tests/unit/contact-validation.test.ts (005's field set).
const valid: Values = {
  name: "Ana Pérez",
  email: "ana@example.com",
  interest: "remote-rancher",
  bestDays: ["mon", "wed"],
  bestParts: ["morning"],
  timeZone: "Europe/Madrid",
  channel: "video",
  phone: "",
  notes: "",
};
const contact = (overrides: Values) => validate("contact", { ...valid, ...overrides });

describe("contact form", () => {
  it("accepts a complete request", () => {
    expect(validate("contact", valid)).toEqual({});
  });

  it("reports every missing required field, in field order", () => {
    const errors = validate("contact", {});
    expect(Object.keys(errors)).toEqual([
      "name",
      "email",
      "interest",
      "bestDays",
      "bestParts",
      "timeZone",
      "channel",
    ]);
    expect(Object.values(errors).every((code) => code === "required")).toBe(true);
  });

  it("name: 1–120 characters after trimming", () => {
    expect(contact({ name: "   " }).name).toBe("required");
    expect(contact({ name: `  ${"a".repeat(120)}  ` }).name).toBeUndefined();
    expect(contact({ name: "a".repeat(121) }).name).toBe("too_long");
  });

  it("email: a valid shape, at most 254 characters", () => {
    for (const bad of ["ana", "ana@", "@x.com", "ana@example", "ana @example.com", "a@b@c.com"]) {
      expect(contact({ email: bad }).email, bad).toBe("invalid");
    }
    expect(contact({ email: `${"a".repeat(244)}@example.com` }).email).toBe("too_long");
    expect(contact({ email: " ana@example.com " }).email).toBeUndefined();
  });

  it("interest: one of the seven codes", () => {
    for (const code of [
      "remote-rancher",
      "estancia-management",
      "buying",
      "partnering",
      "introducing",
      "press",
      "other",
    ]) {
      expect(contact({ interest: code }).interest, code).toBeUndefined();
    }
    expect(contact({ interest: "beef" }).interest).toBe("invalid");
  });

  it("best times: at least one day and one part of the day, from the fixed codes", () => {
    expect(contact({ bestDays: [] }).bestDays).toBe("required");
    expect(contact({ bestParts: [] }).bestParts).toBe("required");
    expect(contact({ bestDays: ["mon", "funday"] }).bestDays).toBe("invalid");
    expect(contact({ bestParts: ["night"] }).bestParts).toBe("invalid");
    expect(
      contact({ bestDays: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] }).bestDays,
    ).toBeUndefined();
  });

  it("time zone: an IANA name, never an offset", () => {
    for (const zone of ["UTC", "America/Asuncion", "Asia/Kolkata", "Asia/Calcutta"]) {
      expect(contact({ timeZone: zone }).timeZone, zone).toBeUndefined();
    }
    expect(contact({ timeZone: "Mars/Olympus" }).timeZone).toBe("invalid");
    expect(contact({ timeZone: "" }).timeZone).toBe("required");
  });

  it("channel: video, phone or WhatsApp", () => {
    expect(contact({ channel: "pigeon" }).channel).toBe("invalid");
  });

  it("phone: asked for only with phone or WhatsApp; at least 6 digits, at most 40 characters", () => {
    expect(needsPhone("video")).toBe(false);
    expect(needsPhone("phone")).toBe(true);
    expect(needsPhone("whatsapp")).toBe(true);
    expect(contact({ channel: "video", phone: "" }).phone).toBeUndefined();
    expect(contact({ channel: "video", phone: "nonsense" }).phone).toBeUndefined();
    expect(contact({ channel: "phone", phone: "" }).phone).toBe("required");
    expect(contact({ channel: "whatsapp", phone: "+34 61" }).phone).toBe("too_short");
    expect(contact({ channel: "whatsapp", phone: "+34 611 22" }).phone).toBeUndefined();
    expect(contact({ channel: "phone", phone: "1".repeat(41) }).phone).toBe("too_long");
  });

  it("notes: optional, at most 2,000 characters", () => {
    expect(contact({ notes: "" }).notes).toBeUndefined();
    expect(contact({ notes: "a".repeat(LIMITS.notes.max) }).notes).toBeUndefined();
    expect(contact({ notes: "a".repeat(LIMITS.notes.max + 1) }).notes).toBe("too_long");
  });

  it("counts in UTF-16 units, like maxlength", () => {
    // "😀" is two UTF-16 units
    expect(contact({ name: "😀".repeat(60) }).name).toBeUndefined();
    expect(contact({ name: `${"😀".repeat(60)}a` }).name).toBe("too_long");
  });
});

describe("the other forms", () => {
  it("interest: name and email only", () => {
    expect(FIELDS.interest).toEqual(["name", "email"]);
    expect(validate("interest", { name: "Ana", email: "ana@example.com" })).toEqual({});
    expect(validate("interest", {})).toEqual({ name: "required", email: "required" });
  });

  it("gathering: one of the offered gatherings, and what they would bring (1–300)", () => {
    const options = { gatherings: ["villa-weiss-2027-04", "paraguay-2027-10"] };
    const ok = {
      name: "Ana",
      email: "ana@example.com",
      gathering: "paraguay-2027-10",
      bring: "Stories.",
    };
    expect(validate("gathering", ok, options)).toEqual({});
    expect(validate("gathering", { ...ok, gathering: "mars-2030" }, options).gathering).toBe(
      "invalid",
    );
    expect(validate("gathering", { ...ok, bring: "a".repeat(301) }, options).bring).toBe(
      "too_long",
    );
    expect(validate("gathering", { ...ok, bring: " " }, options).bring).toBe("required");
  });

  it("idea: 1–280 characters", () => {
    expect(validate("idea", { idea: "Bees." })).toEqual({});
    expect(validate("idea", { idea: "" }).idea).toBe("required");
    expect(validate("idea", { idea: "a".repeat(281) }).idea).toBe("too_long");
  });

  it("newsletter: an email", () => {
    expect(validate("newsletter", { email: "ana@example.com" })).toEqual({});
    expect(validate("newsletter", { email: "x" }).email).toBe("invalid");
  });

  it("only ever reports codes the content has a message for", () => {
    for (const form of ["contact", "interest", "gathering", "idea", "newsletter"] as const) {
      for (const [field, code] of Object.entries(validate(form, {}))) {
        expect(ERROR_CODES[field as keyof typeof ERROR_CODES]).toContain(code);
      }
    }
  });
});
