/** Ascending by `order`; entries without one keep their place at the end. */
export function byOrder<T extends { order?: number }>(a: T, b: T): number {
  if (a.order === undefined && b.order === undefined) return 0;
  if (a.order === undefined) return 1;
  if (b.order === undefined) return -1;
  return a.order - b.order;
}
