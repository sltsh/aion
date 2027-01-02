import { SHOWN_ROLES } from './roles.js';

/** `on` is the opaque ground under a see-through `bg`. */
export interface SitePair { readonly fg: string; readonly bg: string; readonly on?: string; readonly floor: number; readonly where: string }

const PAGE = '--n-editor', BARS = '--n-sidebar', BAR = '--aion-bg-surface', PANEL = '--aion-bg-raised';
/** Every foreground the page sets on a background, checked in both schemes. */
export const SITE_PAIRS: readonly SitePair[] = [
  { fg: '--n-text-primary', bg: PAGE, floor: 4.5, where: 'headings and text' },
  { fg: '--n-text-secondary', bg: PAGE, floor: 4.5, where: 'supporting text' },
  { fg: '--a-gold-on-fill', bg: '--a-gold-fill', floor: 4.5, where: 'gold action' },
  { fg: '--aion-blue-text', bg: '--aion-blue-subtle', floor: 4.5, where: 'downloads, own code button, kind of an editor and heading of the blue section' },
  { fg: '--aion-blue-on-fill', bg: '--aion-blue-fill', floor: 4.5, where: 'download under the pointer' },
  { fg: '--aion-teal-text', bg: '--aion-teal-subtle', floor: 4.5, where: 'kind of a terminal' },
  { fg: '--aion-violet-text', bg: '--aion-violet-subtle', floor: 4.5, where: 'kind of a notes app' },
  { fg: '--aion-copper-text', bg: '--aion-copper-subtle', floor: 4.5, where: 'kind of a package' },
  { fg: '--aion-status-error-text', bg: '--aion-bg-popover', floor: 4.5, where: 'copy error' },
  { fg: '--aion-fg-link', bg: PAGE, floor: 4.5, where: 'links' },
  { fg: '--aion-fg-link', bg: PANEL, floor: 4.5, where: 'links in the app panel' },
  { fg: '--aion-fg-primary', bg: '--aion-blue-subtle', floor: 4.5, where: 'text in the blue section' },
  { fg: '--n-text-primary', bg: '--n-widget', floor: 4.5, where: 'seam handle and skip link' },
  { fg: '--n-text-primary', bg: BARS, floor: 4.5, where: 'project name' },
  { fg: '--n-text-primary', bg: BAR, floor: 4.5, where: 'links in the bar' },
  { fg: '--n-text-primary', bg: PANEL, floor: 4.5, where: 'text in the app panel' },
  { fg: '--n-border', bg: PANEL, floor: 3, where: 'edge of the app field and of a button under the pointer' },
  { fg: '--n-text-secondary', bg: '--aion-bg-input', floor: 4.5, where: 'hint in the app field' },
  { fg: '--a-gold-line', bg: BAR, floor: 3, where: 'focus ring in the bar' },
  { fg: '--a-gold-line', bg: PANEL, floor: 3, where: 'focus ring in the app panel' },
  { fg: '--n-text-secondary', bg: BARS, floor: 4.5, where: 'files, status bar and scene titles' },
  { fg: '--aion-status-success-text', bg: '--aion-status-success-subtle', floor: 4.5, where: 'answer to a copy' },
  { fg: '--n-text-secondary', bg: '--n-widget', floor: 4.5, where: 'labels in the app pictures' },
  { fg: '--n-text-secondary', bg: PANEL, floor: 4.5, where: 'app notes' },
  ...[PAGE, BAR].map((on) => ({ fg: '--aion-fg-secondary', bg: '--aion-bg-button', on, floor: 4.5, where: 'resting side of the scheme switch' })),
  { fg: '--aion-fg-on-accent', bg: '--aion-gold-line', floor: 3, where: 'icon on the thumb of the scheme switch' },
  { fg: '--aion-gold-line', bg: PAGE, floor: 3, where: 'thumb of the scheme switch' },
  { fg: '--aion-gold-line', bg: BAR, floor: 3, where: 'thumb of the scheme switch in the bar' },
  { fg: '--a-green', bg: '--a-green-subtle', floor: 4.5, where: 'badge in the CSS picture' },
  { fg: '--n-dim', bg: BARS, floor: 3, where: 'activity icons' },
  { fg: '--a-gold-line', bg: BARS, floor: 3, where: 'open file and active icon' },
  { fg: '--a-gold-line', bg: PAGE, floor: 3, where: 'focus ring, and the seam while it is held' },
  { fg: '--n-muted', bg: PAGE, floor: 3, where: 'line numbers' },
  ...SHOWN_ROLES.map((role) => ({ fg: `--s-${role}`, bg: PAGE, floor: 4.5, where: `${role} code and percentage` })),
  ...SHOWN_ROLES.map((role) => ({ fg: '--n-editor', bg: `--s-${role}`, floor: 4.5, where: `intro ${role} label` })),
];
