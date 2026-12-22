export const SHOWN_ROLES = ['keyword', 'function', 'type', 'string', 'number', 'variable', 'operator', 'comment'] as const;
export type ShownRole = typeof SHOWN_ROLES[number];
