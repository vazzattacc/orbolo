/**
 * Field rules for every form (specs/006-site-restructure data-model.md §4,
 * FR-CON-001, FR-FORM-002). Pure TypeScript with no dependency: the same
 * module runs in the browser (src/scripts/forms.ts) and in unit tests. The
 * endpoint applies the same rules and is authoritative (005 FR-API-007).
 *
 * Lengths are counted after trimming, in UTF-16 code units: the same unit as
 * HTML `maxlength` and `String.length`, so browser, script and server agree.
 */
export const FORM_TYPES = ["contact", "interest", "gathering", "idea", "newsletter"] as const;
export type FormType = (typeof FORM_TYPES)[number];

/** The contact form's interest codes (FR-CON-001 #3), independent of language. */
export const INTEREST_CODES = [
  "remote-rancher",
  "estancia-management",
  "buying",
  "partnering",
  "introducing",
  "press",
  "other",
] as const;
export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export const PARTS = ["morning", "afternoon", "evening"] as const;
export const CHANNELS = ["video", "phone", "whatsapp"] as const;

export const LIMITS = {
  name: { max: 120 },
  email: { max: 254 },
  phone: { max: 40, minDigits: 6 },
  notes: { max: 2000 },
  bring: { max: 300 },
  idea: { max: 280 },
} as const;

/** The visitor's fields per form, in display order. */
export const FIELDS = {
  contact: [
    "name",
    "email",
    "interest",
    "bestDays",
    "bestParts",
    "timeZone",
    "channel",
    "phone",
    "notes",
  ],
  interest: ["name", "email"],
  gathering: ["name", "email", "gathering", "bring"],
  idea: ["idea"],
  newsletter: ["email"],
} as const satisfies Record<FormType, readonly string[]>;

/** Every code a field can carry: locally, or in the endpoint's 422 body. */
export const ERROR_CODES = {
  name: ["required", "too_long"],
  email: ["required", "invalid", "too_long"],
  interest: ["required", "invalid"],
  bestDays: ["required", "invalid"],
  bestParts: ["required", "invalid"],
  timeZone: ["required", "invalid"],
  channel: ["required", "invalid"],
  phone: ["required", "too_short", "too_long"],
  notes: ["too_long"],
  gathering: ["required", "invalid"],
  bring: ["required", "too_long"],
  idea: ["required", "too_long"],
} as const;
export type Field = keyof typeof ERROR_CODES;
export type ErrorCode = (typeof ERROR_CODES)[Field][number];
export type FieldErrors = Partial<Record<Field, ErrorCode>>;
export type Values = Partial<Record<Field, string | string[]>>;

export interface RuleOptions {
  /** The gathering ids the form offers (content). */
  gatherings?: readonly string[];
}

/** something@something.tld: shape only, never deliverability. */
export function hasEmailShape(value: string): boolean {
  if (/\s/.test(value)) return false;
  const parts = value.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || !domain) return false;
  const labels = domain.split(".");
  return labels.length >= 2 && labels.every((label) => label.length > 0);
}

/** An IANA time zone name the runtime knows ("UTC" included). */
export function isTimeZone(value: string): boolean {
  if (!value) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** The phone field is asked for only when the visitor picks phone or WhatsApp (FR-CON-001 #6). */
export function needsPhone(channel: string | undefined): boolean {
  return channel === "phone" || channel === "whatsapp";
}

const one = (values: Values, field: Field) => {
  const value = values[field];
  return (Array.isArray(value) ? (value[0] ?? "") : (value ?? "")).trim();
};
const many = (values: Values, field: Field) => {
  const value = values[field];
  return (Array.isArray(value) ? value : value ? [value] : []).map((v) => v.trim()).filter(Boolean);
};

function text(errors: FieldErrors, field: Field, value: string, max: number, required: boolean) {
  if (!value) {
    if (required) errors[field] = "required";
  } else if (value.length > max) errors[field] = "too_long";
}

function choice(errors: FieldErrors, field: Field, value: string, allowed: readonly string[]) {
  if (!value) errors[field] = "required";
  else if (!allowed.includes(value)) errors[field] = "invalid";
}

function choices(errors: FieldErrors, field: Field, value: string[], allowed: readonly string[]) {
  if (value.length === 0) errors[field] = "required";
  else if (!value.every((v) => allowed.includes(v))) errors[field] = "invalid";
}

/**
 * One code per field, in field order. Precedence within a field: required,
 * then invalid, then too_short / too_long.
 */
export function validate(form: FormType, values: Values, options: RuleOptions = {}): FieldErrors {
  const errors: FieldErrors = {};
  const fields = FIELDS[form] as readonly Field[];

  if (fields.includes("name")) text(errors, "name", one(values, "name"), LIMITS.name.max, true);

  if (fields.includes("email")) {
    const email = one(values, "email");
    if (!email) errors.email = "required";
    else if (!hasEmailShape(email)) errors.email = "invalid";
    else if (email.length > LIMITS.email.max) errors.email = "too_long";
  }

  if (form === "contact") {
    choice(errors, "interest", one(values, "interest"), INTEREST_CODES);
    choices(errors, "bestDays", many(values, "bestDays"), DAYS);
    choices(errors, "bestParts", many(values, "bestParts"), PARTS);
    const zone = one(values, "timeZone");
    if (!zone) errors.timeZone = "required";
    else if (!isTimeZone(zone)) errors.timeZone = "invalid";
    const channel = one(values, "channel");
    choice(errors, "channel", channel, CHANNELS);
    if (needsPhone(channel)) {
      const phone = one(values, "phone");
      if (!phone) errors.phone = "required";
      else if (phone.length > LIMITS.phone.max) errors.phone = "too_long";
      else if ((phone.match(/\d/g) ?? []).length < LIMITS.phone.minDigits)
        errors.phone = "too_short";
    }
    text(errors, "notes", one(values, "notes"), LIMITS.notes.max, false);
  }

  if (form === "gathering") {
    choice(errors, "gathering", one(values, "gathering"), options.gatherings ?? []);
    text(errors, "bring", one(values, "bring"), LIMITS.bring.max, true);
  }

  if (form === "idea") text(errors, "idea", one(values, "idea"), LIMITS.idea.max, true);

  // keep field order
  return Object.fromEntries(
    fields.filter((f) => errors[f]).map((f) => [f, errors[f]]),
  ) as FieldErrors;
}
