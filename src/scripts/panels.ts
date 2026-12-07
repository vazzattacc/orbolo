/**
 * Opens the panels (specs/006-site-restructure FR-CON-006/007/008,
 * FR-OPP-005, research R7): Request a call from every "Request a call"
 * button, and on Opportunities the "I'm in" panel from each project card and
 * the "Apply for a seat" panel (FR-OPP-007).
 *
 * "I'm in" buttons exist only with JavaScript (without it each card holds its
 * own form); the panel's heading and hidden project id are set from the
 * button. A form that already succeeded for another project is shown again.
 *
 * Buttons are links to /contact (with ?interest= when they preselect one), so
 * they work without JavaScript and with a modifier key. Here, a plain click:
 *  - on /contact, where there is no panel: moves focus to the form instead;
 *  - elsewhere: focuses the opener first (Safari doesn't focus links on
 *    click, and the browser returns focus to the last focused element when
 *    the dialog closes), applies the preselection, opens the dialog with
 *    showModal(), focuses Name, and asks motion.ts to stop smooth scrolling.
 *
 * Preselection (data-model.md §5): until the visitor picks an interest, each
 * opening sets the opener's interest, or none; once they have picked, nothing
 * changes it until the next page load. On /contact the ?interest= parameter
 * preselects with JavaScript only (delta 2026-11-25).
 *
 * Listens in the capture phase so Astro's router never turns the click into
 * a page change.
 */
import { interestOnOpen, isInterest } from "@/lib/forms/preselection";

const PANEL_ID = "panel-call";
const INTEREST_ID = "panel-interest";
const GATHERING_ID = "panel-gathering";
let visitorChose = false;
let release: (() => void) | null = null;

const callForm = () =>
  document.querySelector<HTMLFormElement>(`#${PANEL_ID} form[data-form="contact"]`) ??
  document.querySelector<HTMLFormElement>('form[data-form="contact"]');

function currentInterest(form: HTMLFormElement): string | undefined {
  return form.querySelector<HTMLInputElement>('input[name="interest"]:checked')?.value;
}

function applyInterest(form: HTMLFormElement, opener: string | undefined) {
  const next = interestOnOpen(visitorChose, currentInterest(form), opener);
  for (const radio of form.querySelectorAll<HTMLInputElement>('input[name="interest"]')) {
    radio.checked = radio.value === next;
  }
}

function showPanel(dialog: HTMLDialogElement, opener: HTMLElement) {
  opener.focus({ preventScroll: true });
  if (!dialog.open) dialog.showModal();
  document.dispatchEvent(new CustomEvent("orbolo:panel", { detail: { open: true } }));
  dialog.querySelector<HTMLElement>("[data-panel-autofocus]")?.focus();
}

/** "I'm in": the panel takes the card's project (FR-OPP-005). */
function openInterest(opener: HTMLElement) {
  const dialog = document.getElementById(INTEREST_ID) as HTMLDialogElement | null;
  if (!dialog) return;
  const projectId = opener.dataset.projectId ?? "";
  const title = dialog.querySelector<HTMLElement>("[data-panel-title]");
  if (title) title.textContent = opener.dataset.projectName ?? "";
  const input = dialog.querySelector<HTMLInputElement>('input[name="projectId"]');
  const form = dialog.querySelector<HTMLFormElement>("form[data-form]");
  const success = dialog.querySelector<HTMLElement>("[data-form-success]");
  if (input && input.value !== projectId) {
    input.value = projectId;
    // a new project: the form again, not the last project's thanks
    if (form) form.hidden = false;
    if (success) success.hidden = true;
  }
  showPanel(dialog, opener);
}

function onClick(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = event.target as Element | null;
  const interestOpener = target?.closest<HTMLElement>('[data-panel-open="interest"]');
  if (interestOpener) {
    event.preventDefault();
    openInterest(interestOpener);
    return;
  }
  const gatheringOpener = target?.closest<HTMLElement>('[data-panel-open="gathering"]');
  const gathering = document.getElementById(GATHERING_ID) as HTMLDialogElement | null;
  if (gatheringOpener && gathering) {
    event.preventDefault();
    showPanel(gathering, gatheringOpener);
    return;
  }
  const opener = target?.closest<HTMLAnchorElement>('a[data-panel-open="call"]');
  if (!opener) return;
  const form = callForm();
  if (!form) return;
  event.preventDefault();

  const interest = opener.dataset.interest;
  const dialog = document.getElementById(PANEL_ID) as HTMLDialogElement | null;
  if (!dialog) {
    // /contact: the form is on the page (FR-CON-008)
    applyInterest(form, interest);
    form.querySelector<HTMLInputElement>('input[name="name"]')?.focus();
    return;
  }
  applyInterest(form, interest);
  showPanel(dialog, opener);
}

function onChange(event: Event) {
  const target = event.target as HTMLInputElement;
  // only the visitor's own choice counts, never a preselection
  if (target.name === "interest" && event.isTrusted) visitorChose = true;
}

function onClose() {
  document.dispatchEvent(new CustomEvent("orbolo:panel", { detail: { open: false } }));
}

function init() {
  release?.();
  visitorChose = false;
  const dialog = document.getElementById(PANEL_ID) as HTMLDialogElement | null;
  const dialogs = [...document.querySelectorAll<HTMLDialogElement>("dialog.panel")];
  document.addEventListener("click", onClick, true);
  document.addEventListener("change", onChange, true);
  dialogs.forEach((d) => d.addEventListener("close", onClose));

  // /contact?interest=… preselects, with JavaScript only
  if (!dialog) {
    const form = callForm();
    const interest = new URLSearchParams(location.search).get("interest");
    if (form && isInterest(interest)) applyInterest(form, interest);
  }

  release = () => {
    document.removeEventListener("click", onClick, true);
    document.removeEventListener("change", onChange, true);
    dialogs.forEach((d) => {
      d.removeEventListener("close", onClose);
      if (d.open) d.close();
    });
  };
}

function destroy() {
  release?.();
  release = null;
}

document.addEventListener("astro:page-load", init);
document.addEventListener("astro:before-swap", destroy);
init();
