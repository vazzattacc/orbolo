import { INTEREST_CODES } from "./rules";

/**
 * Which interest the Request a call form shows when a button opens it
 * (FR-CON-006, data-model.md §5). Until the visitor picks one themselves,
 * every opening sets the opener's interest, or nothing if it has none; once
 * they have picked, no button changes it until the next page load. Without
 * JavaScript nothing is preselected (delta 2026-11-25).
 */
export function interestOnOpen(
  visitorChose: boolean,
  current: string | undefined,
  opener: string | undefined,
): string | undefined {
  if (visitorChose) return current;
  return isInterest(opener) ? opener : undefined;
}

export function isInterest(
  value: string | null | undefined,
): value is (typeof INTEREST_CODES)[number] {
  return (INTEREST_CODES as readonly string[]).includes(value ?? "");
}
