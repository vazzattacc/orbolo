/**
 * The "I'm in" counter (specs/006-site-restructure FR-OPP-004, OQ-006-O1).
 * Pure, so the threshold rule is unit-tested; src/scripts/counter.ts uses it
 * in the browser. From `threshold` registrations up a card shows "{n} people
 * are in."; below that, and whenever the count is unknown (no JavaScript,
 * gate closed, error, timeout), it shows "Be one of the first."
 */
export interface CounterText {
  first: string;
  /** Contains {n}. */
  count: string;
}

export function counterText(
  count: number | undefined,
  threshold: number,
  text: CounterText,
): string {
  if (count === undefined || !Number.isInteger(count) || count < threshold) return text.first;
  return text.count.replace("{n}", String(count));
}

/** The counts from the endpoint's answer (contracts/forms-endpoint.md); anything malformed is ignored. */
export function parseCounts(body: unknown): Record<string, number> {
  const counts = (body as { counts?: unknown } | null)?.counts;
  if (!counts || typeof counts !== "object") return {};
  return Object.fromEntries(
    Object.entries(counts as Record<string, unknown>).filter(
      (entry): entry is [string, number] => Number.isInteger(entry[1]) && (entry[1] as number) >= 0,
    ),
  );
}

/** Where the counts are read: `{endpoint}/counts`. */
export function countsUrl(endpoint: string): string {
  return `${endpoint.replace(/\/+$/, "")}/counts`;
}
