import type { ShownRole } from '../roles.js';

export type RoleCounts = Readonly<Partial<Record<ShownRole, number>>>;

/** A row holds its own text, so an empty one needs something to keep its height. */
export const lineMarkup = (inner: string): string => `<div class="code-line"><span>${inner || ' '}</span></div>`;

/** The rows that differ, so one keystroke in a long file redraws one row. */
export function changedLines(previous: readonly string[], next: readonly string[]): { start: number; removed: number; added: readonly string[] } {
  const shorter = Math.min(previous.length, next.length);
  let start = 0, end = 0;
  while (start < shorter && previous[start] === next[start]) start += 1;
  while (end < shorter - start && previous[previous.length - 1 - end] === next[next.length - 1 - end]) end += 1;
  return { start, removed: previous.length - start - end, added: next.slice(start, next.length - end) };
}

/** Each role's part of the coloured characters, and that part against the largest one. Code without any keeps the strip even. */
export function roleShares(counts: RoleCounts, roles: readonly ShownRole[]): Record<ShownRole, { width: number; bar: number; percent: number }> {
  const total = roles.reduce((sum, role) => sum + (counts[role] ?? 0), 0), most = Math.max(...roles.map((role) => counts[role] ?? 0));
  return Object.fromEntries(roles.map((role) => {
    const share = total ? (counts[role] ?? 0) / total : 0;
    return [role, { width: Number((total ? share : 1 / roles.length).toFixed(4)), bar: Number((total ? (counts[role] ?? 0) / most : 0).toFixed(4)), percent: Math.round(share * 100) }];
  })) as Record<ShownRole, { width: number; bar: number; percent: number }>;
}
