/**
 * The "I'm in" counter (specs/006-site-restructure FR-OPP-004, API6-003).
 * One request for all projects at page load, only when the forms send (the
 * section then carries `data-counts-url`), with a 5 s limit and no
 * credentials. A card shows "{n} people are in." from the threshold up;
 * otherwise, on error or timeout, it keeps "Be one of the first.", which the
 * page already shows without JavaScript.
 */
import { counterText, parseCounts } from "@/lib/projects/counter";

const TIMEOUT_MS = 5_000;
let controller: AbortController | null = null;
// the module can run before or after astro:page-load; count each page once
const counted = new WeakSet<HTMLElement>();

async function init() {
  const section = document.querySelector<HTMLElement>("[data-section='projects'][data-counts-url]");
  if (!section || counted.has(section)) return;
  counted.add(section);
  controller?.abort();
  controller = new AbortController();
  const timer = window.setTimeout(() => controller?.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(section.dataset.countsUrl!, {
      credentials: "omit",
      signal: controller.signal,
    });
    if (!response.ok) return;
    const counts = parseCounts(await response.json());
    const threshold = Number(section.dataset.threshold);
    const text = { first: section.dataset.first ?? "", count: section.dataset.count ?? "" };
    section.querySelectorAll<HTMLElement>("[data-project]").forEach((card) => {
      const line = card.querySelector<HTMLElement>("[data-counter]");
      if (line) line.textContent = counterText(counts[card.dataset.project!], threshold, text);
    });
  } catch {
    // network error or the 5 s limit: the fallback line stays
  } finally {
    window.clearTimeout(timer);
  }
}

function destroy() {
  controller?.abort();
  controller = null;
}

document.addEventListener("astro:page-load", init);
document.addEventListener("astro:before-swap", destroy);
init();
