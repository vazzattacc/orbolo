/**
 * The time-zone list of the contact form (FR-CON-004, research.md R10):
 * built once at build time from the runtime's IANA names. Node's list has
 * no "UTC" and uses some older names (Asia/Calcutta), so UTC is added here
 * and the browser adds the visitor's detected zone when the list lacks it.
 */
export function timeZoneList(): string[] {
  return [...new Set([...Intl.supportedValuesOf("timeZone"), "UTC"])].sort();
}

/** The list with `zone` in it (added if missing), still sorted. */
export function withZone(list: readonly string[], zone: string): string[] {
  return list.includes(zone) ? [...list] : [...list, zone].sort();
}
