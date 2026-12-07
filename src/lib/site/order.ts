/**
 * Whether the order page is published (FR-ORD-003): only once the form gate
 * is open and the page's content exists. Its fields and copy come from
 * Florian (OQ-006-M3), so for now there is no content and the answer is
 * always no; both "Request a quote" buttons render nothing.
 */
export function isOrderPublished(): boolean {
  return false;
}
