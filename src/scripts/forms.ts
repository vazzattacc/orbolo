/**
 * Enhances every form on the page (src/components/forms/FormShell.astro,
 * specs/006-site-restructure FR-FORM-*, contracts/forms-ui.md). Without this
 * script a form still works natively. With it:
 *
 *  - validation runs on Send, with an error summary above the form (focused)
 *    and a message under each faulty field (005 FR-UX-002…008);
 *  - the contact form's phone field is asked for only with Phone or WhatsApp,
 *    and its time zone is the visitor's own (FR-CON-001 #6, FR-CON-004);
 *  - gate closed (FR-GATE6-001): a valid form does nothing more. No request,
 *    no message, values kept, a panel stays open;
 *  - gate open: sent once as JSON with a 15 s limit; success replaces the
 *    form with its success text; any failure keeps every typed value.
 *
 * No wording lives here: messages come from each form's JSON island. No
 * cookies, no storage, no analytics calls (FR-FORM-001).
 *
 * Same lifecycle as motion.ts: Astro's <ClientRouter /> swaps pages without
 * reloading modules, so forms are wired on astro:page-load and released on
 * astro:before-swap.
 */
import {
  ERROR_CODES,
  LIMITS,
  needsPhone,
  validate,
  type Field,
  type FieldErrors,
  type FormType,
  type Values,
} from "@/lib/forms/rules";
import { withZone } from "@/lib/forms/time-zones";

interface Messages {
  type: FormType;
  prefix: string;
  fields: Field[];
  errors: Partial<Record<Field, Record<string, string>>>;
  titlePrefix: string;
  inlinePrefix: string;
  sendLabel: string;
  sending: string;
  failure: string;
  remaining?: string;
  gatherings?: string[];
}

const TIMEOUT_MS = 15_000;
const REMAINING_ANNOUNCE_MS = 1_000;
/** Fields shown as a group: errors attach to the fieldset, focus goes to the first option. */
const GROUPS: readonly Field[] = ["interest", "bestDays", "bestParts", "channel", "gathering"];

let releases: Array<() => void> = [];
// a press is under way; a re-check that moved the page now could make it miss
let pointerDown = false;
const pendingRechecks = new Set<() => void>();
const baseTitle = { value: "" };

function initForm(root: HTMLElement): (() => void) | undefined {
  const form = root.querySelector<HTMLFormElement>("form[data-form]");
  const island = root.querySelector<HTMLScriptElement>("[data-form-messages]");
  if (!form || !island || form.hasAttribute("data-form-ready")) return undefined;

  const messages = JSON.parse(island.textContent ?? "{}") as Messages;
  const { prefix } = messages;
  const fields: readonly Field[] = messages.fields ?? [];
  const closed = form.dataset.formGate !== "open";
  const summary = root.querySelector<HTMLElement>("[data-form-summary]");
  const summaryList = summary?.querySelector("ul") ?? null;
  const status = form.querySelector<HTMLElement>("[data-form-status]");
  const failure = form.querySelector<HTMLElement>("[data-form-failure]");
  const failureText = form.querySelector<HTMLElement>("[data-form-failure-text]");
  const success = root.querySelector<HTMLElement>("[data-form-success]");
  const send = form.querySelector<HTMLButtonElement>("[data-form-send]");
  const sendLabel = send?.querySelector<HTMLElement>(".btn__label") ?? null;
  const notes = form.querySelector<HTMLTextAreaElement>(`#${prefix}-notes`);
  const remaining = form.querySelector<HTMLElement>("[data-form-remaining]");
  const remainingLive = form.querySelector<HTMLElement>("[data-form-remaining-live]");
  const renderedAt = form.querySelector<HTMLInputElement>('input[name="renderedAt"]');
  const phone = form.querySelector<HTMLInputElement>(`#${prefix}-phone`);
  const zoneSelect = form.querySelector<HTMLSelectElement>("[data-zone-select]");
  const zoneName = form.querySelector<HTMLElement>("[data-zone-name]");

  let sending = false;
  let attempted = false;
  // codes the endpoint returned (422); kept until the visitor edits that field
  let serverErrors: FieldErrors = {};
  // what is on screen now, so an unchanged result never rebuilds the summary
  let shown = "{}";
  let remainingTimer: number | undefined;

  /** The element that carries aria-invalid and the error message. */
  const control = (field: Field) => form.querySelector<HTMLElement>(`#${prefix}-${field}`);
  /** The element that takes focus from a summary link. */
  const focusTarget = (field: Field) =>
    GROUPS.includes(field)
      ? form.querySelector<HTMLElement>(`#${prefix}-${field}-first`)
      : control(field);
  const named = (name: string) =>
    [...form.elements].filter(
      (el): el is HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement =>
        (el as HTMLInputElement).name === name,
    );

  function read(): Values {
    const values: Values = {};
    for (const field of fields) {
      const inputs = named(field);
      if (inputs.length === 0) continue;
      const first = inputs[0] as HTMLInputElement;
      if (first.type === "checkbox") {
        values[field] = (inputs as HTMLInputElement[]).filter((i) => i.checked).map((i) => i.value);
      } else if (first.type === "radio") {
        values[field] = (inputs as HTMLInputElement[]).find((i) => i.checked)?.value ?? "";
      } else {
        values[field] = first.value;
      }
    }
    return values;
  }

  /** The JSON body: trimmed values, the phone only when asked for, plus the hidden fields. */
  function payload(values: Values): Record<string, unknown> {
    const body: Record<string, unknown> = {};
    for (const field of fields) {
      const value = values[field];
      if (value === undefined) continue;
      if (field === "phone" && !needsPhone(values.channel as string)) continue;
      body[field] = Array.isArray(value) ? value : value.trim();
    }
    for (const input of form!.querySelectorAll<HTMLInputElement>('input[type="hidden"]')) {
      if (input.name === "renderedAt") body.renderedAt = Number(input.value) || undefined;
      else body[input.name] = input.value;
    }
    body.website = (named("website")[0] as HTMLInputElement | undefined)?.value ?? "";
    return body;
  }

  function clearErrors() {
    form!.querySelectorAll("[data-form-error]").forEach((el) => el.remove());
    for (const field of fields) {
      const el = control(field);
      if (!el) continue;
      el.removeAttribute("aria-invalid");
      const base = el.dataset.describedby ?? "";
      if (base) el.setAttribute("aria-describedby", base);
      else el.removeAttribute("aria-describedby");
    }
  }

  const messageFor = (field: Field, code: string) =>
    messages.errors[field]?.[code] ?? messages.failure;

  /** Shows `errors` under their fields and in the summary; an empty object clears everything. */
  function showErrors(errors: FieldErrors, focusSummary: boolean) {
    const next = JSON.stringify(errors);
    if (next === shown) {
      if (focusSummary && next !== "{}") summary?.focus();
      return;
    }
    shown = next;
    clearErrors();
    const faulty = fields.filter((field) => errors[field]);
    summaryList?.replaceChildren();

    for (const field of faulty) {
      const el = control(field);
      if (!el) continue;
      const text = messageFor(field, errors[field]!);

      const error = document.createElement("p");
      error.id = `${prefix}-${field}-error`;
      error.className = "cform__error";
      error.setAttribute("data-form-error", "");
      const lead = document.createElement("span");
      lead.className = "sr-only";
      lead.textContent = `${messages.inlinePrefix} `;
      error.append(lead, text);
      // a group holds its message inside the group; other fields get it right below the control
      if (el.tagName === "FIELDSET") el.append(error);
      else el.after(error);

      el.setAttribute("aria-invalid", "true");
      el.setAttribute(
        "aria-describedby",
        [el.dataset.describedby, error.id].filter(Boolean).join(" "),
      );

      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = `#${prefix}-${field}`;
      link.dataset.formField = field;
      link.textContent = text;
      item.append(link);
      summaryList?.append(item);
    }

    const hasErrors = faulty.length > 0;
    if (summary) summary.hidden = !hasErrors;
    if (!baseTitle.value) baseTitle.value = document.title;
    document.title = hasErrors ? `${messages.titlePrefix}${baseTitle.value}` : baseTitle.value;
    if (hasErrors && focusSummary) summary?.focus();
  }

  function setBusy(busy: boolean) {
    if (send) {
      if (busy) send.setAttribute("aria-busy", "true");
      else send.removeAttribute("aria-busy");
    }
    if (sendLabel) sendLabel.textContent = busy ? messages.sending : messages.sendLabel;
    if (busy && status) status.textContent = messages.sending;
  }

  function hideFailure() {
    if (failure) failure.hidden = true;
  }

  function fail() {
    if (failureText) failureText.textContent = messages.failure;
    if (failure) failure.hidden = false;
    // the status region announces it; the block itself is not a live region
    if (status)
      status.textContent = failure?.textContent?.replace(/\s+/g, " ").trim() ?? messages.failure;
  }

  function succeed() {
    form!.hidden = true;
    if (summary) summary.hidden = true;
    if (success) {
      success.hidden = false;
      success.focus();
    }
  }

  /** The endpoint's 422 body, if every field and code in it is one this form knows. */
  async function readFieldErrors(response: Response): Promise<FieldErrors | null> {
    try {
      const body = (await response.json()) as { errors?: Record<string, string> };
      const entries = Object.entries(body.errors ?? {});
      if (entries.length === 0) return null;
      const known: FieldErrors = {};
      for (const [field, code] of entries) {
        if (!(fields as readonly string[]).includes(field)) return null;
        if (!(ERROR_CODES[field as Field] as readonly string[]).includes(code)) return null;
        known[field as Field] = code as FieldErrors[Field];
      }
      return known;
    } catch {
      return null;
    }
  }

  const check = () => validate(messages.type, read(), { gatherings: messages.gatherings });

  async function onSubmit(event: SubmitEvent) {
    // always: a `method="dialog"` form would otherwise close the panel it sits in
    event.preventDefault();
    if (sending) return;

    attempted = true;
    serverErrors = {};
    hideFailure();
    const errors = check();
    showErrors(errors, true);
    if (Object.keys(errors).length > 0) return;
    // FR-GATE6-001: nothing is sent anywhere while the gate is closed
    if (closed) return;

    sending = true;
    setBusy(true);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(form!.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        signal: controller.signal,
        body: JSON.stringify(payload(read())),
      });

      if (response.ok) {
        succeed();
      } else if (response.status === 422) {
        const fieldErrors = await readFieldErrors(response);
        if (fieldErrors) {
          serverErrors = fieldErrors;
          showErrors(fieldErrors, true);
        } else {
          fail();
        }
      } else {
        // 429 and every other failure (FR-FORM-005)
        fail();
      }
    } catch {
      // network error, or the 15 s limit
      fail();
    } finally {
      window.clearTimeout(timer);
      sending = false;
      setBusy(false);
    }
  }

  /** After a failed Send, a field is checked again when the visitor leaves it (005 FR-UX-002). */
  function recheck() {
    pendingRechecks.delete(recheck);
    if (!attempted || sending) return;
    showErrors({ ...check(), ...serverErrors }, false);
  }

  function onFocusOut(event: FocusEvent) {
    if (!attempted || sending) return;
    // on the way to a summary link: rebuilding the list now would swallow that click
    if (event.relatedTarget instanceof Node && summary?.contains(event.relatedTarget)) return;
    // Focus left because something is being pressed. Removing a message above
    // it would shift the page between press and release, and the click would
    // land somewhere else. Wait until the press is over.
    if (pointerDown) {
      pendingRechecks.add(recheck);
      return;
    }
    recheck();
  }

  function onInput(event: Event) {
    const name = (event.target as HTMLInputElement).name as Field;
    if (name in serverErrors) delete serverErrors[name];
    if (event.target === notes) updateRemaining();
  }

  function updatePhone() {
    if (!phone) return;
    const asked = needsPhone((read().channel as string) ?? "");
    phone.required = asked;
    phone.disabled = !asked;
  }

  function onChange(event: Event) {
    if ((event.target as HTMLInputElement).name === "channel") updatePhone();
    if (zoneSelect && event.target === zoneSelect && zoneName)
      zoneName.textContent = zoneSelect.value;
  }

  function updateRemaining() {
    if (!notes || !remaining || !messages.remaining) return;
    const label = messages.remaining.replace("{n}", String(LIMITS.notes.max - notes.value.length));
    remaining.textContent = label;
    // screen readers hear the count only after a pause, not on every key
    window.clearTimeout(remainingTimer);
    remainingTimer = window.setTimeout(() => {
      if (remainingLive) remainingLive.textContent = label;
    }, REMAINING_ANNOUNCE_MS);
  }

  /** The visitor's own zone, added to the list if the build's list lacks it (FR-CON-004). */
  function detectZone() {
    if (!zoneSelect) return;
    let zone = "UTC";
    try {
      zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch {
      // keep UTC
    }
    const known = [...zoneSelect.options].map((o) => o.value);
    if (!known.includes(zone)) {
      const list = withZone(known, zone);
      const option = new Option(zone, zone);
      zoneSelect.add(option, zoneSelect.options[list.indexOf(zone)] ?? null);
    }
    zoneSelect.value = zone;
    if (zoneName) zoneName.textContent = zone;
  }

  /** Summary links move focus to their field. Stopped here so motion.ts doesn't turn them into a smooth scroll. */
  function onSummaryClick(event: MouseEvent) {
    const link = (event.target as HTMLElement).closest<HTMLAnchorElement>("a[data-form-field]");
    if (!link) return;
    event.preventDefault();
    event.stopPropagation();
    focusTarget(link.dataset.formField as Field)?.focus();
  }

  /** Coming back with the Back button must show a usable form, never a stuck "Sending…". */
  function onPageShow(event: PageTransitionEvent) {
    if (!event.persisted) return;
    sending = false;
    setBusy(false);
    if (status) status.textContent = "";
  }

  // remember each control's own description (its hint) so errors can be added and removed around it
  for (const field of fields) {
    const el = control(field);
    if (el) el.dataset.describedby = el.getAttribute("aria-describedby") ?? "";
  }

  form.noValidate = true;
  if (renderedAt) renderedAt.value = String(Date.now());
  updatePhone();
  detectZone();
  updateRemaining();
  window.clearTimeout(remainingTimer);

  form.addEventListener("submit", onSubmit);
  form.addEventListener("focusout", onFocusOut);
  form.addEventListener("input", onInput);
  form.addEventListener("change", onChange);
  summary?.addEventListener("click", onSummaryClick);
  window.addEventListener("pageshow", onPageShow);
  form.setAttribute("data-form-ready", "");

  return () => {
    form.removeEventListener("submit", onSubmit);
    form.removeEventListener("focusout", onFocusOut);
    form.removeEventListener("input", onInput);
    form.removeEventListener("change", onChange);
    summary?.removeEventListener("click", onSummaryClick);
    window.removeEventListener("pageshow", onPageShow);
    window.clearTimeout(remainingTimer);
    pendingRechecks.delete(recheck);
    form.removeAttribute("data-form-ready");
  };
}

function onPointerDown() {
  pointerDown = true;
}

function onPointerUp() {
  pointerDown = false;
  // after the click event that follows this release has been handled
  if (pendingRechecks.size > 0) {
    const due = [...pendingRechecks];
    window.setTimeout(() => due.forEach((recheck) => recheck()), 0);
  }
}

function init() {
  baseTitle.value = document.title;
  document.querySelectorAll<HTMLElement>("[data-form-root]").forEach((root) => {
    const release = initForm(root);
    if (release) releases.push(release);
  });
  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("pointerup", onPointerUp, true);
  document.addEventListener("pointercancel", onPointerUp, true);
}

function destroy() {
  releases.forEach((release) => release());
  releases = [];
  if (baseTitle.value) document.title = baseTitle.value;
  baseTitle.value = "";
  document.removeEventListener("pointerdown", onPointerDown, true);
  document.removeEventListener("pointerup", onPointerUp, true);
  document.removeEventListener("pointercancel", onPointerUp, true);
}

document.addEventListener("astro:page-load", init);
document.addEventListener("astro:before-swap", destroy);
// the module can arrive after astro:page-load has already fired for this page
init();
