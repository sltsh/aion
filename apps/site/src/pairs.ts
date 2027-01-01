import { SHOWN_ROLES } from './roles.js';

export interface SitePair { readonly fg: string; readonly bg: string; readonly floor: number; readonly where: string }

const PAGE = '--n-editor', BARS = '--n-sidebar', PANEL = '--aion-bg-surface';
/** Every foreground the page sets on a background, checked in both schemes. */
export const SITE_PAIRS: readonly SitePair[] = [
  { fg: '--n-text-primary', bg: PAGE, floor: 4.5, where: 'headings and text' },
  { fg: '--n-text-secondary', bg: PAGE, floor: 4.5, where: 'supporting text' },
  { fg: '--a-gold-on-fill', bg: '--a-gold-fill', floor: 4.5, where: 'gold action' },
  { fg: '--n-editor', bg: '--a-blue', floor: 4.5, where: 'own code button' },
  { fg: '--aion-fg-link', bg: PAGE, floor: 4.5, where: 'links' },
  { fg: '--aion-fg-link', bg: PANEL, floor: 4.5, where: 'links in the app panel' },
  { fg: '--aion-blue-text', bg: '--aion-blue-subtle', floor: 4.5, where: 'heading of the blue section' },
  { fg: '--aion-fg-primary', bg: '--aion-blue-subtle', floor: 4.5, where: 'text in the blue section' },
  { fg: '--n-text-primary', bg: '--n-widget', floor: 4.5, where: 'seam handle, skip link and copy error' },
  { fg: '--n-text-primary', bg: BARS, floor: 4.5, where: 'project name' },
  { fg: '--n-text-primary', bg: PANEL, floor: 4.5, where: 'links in the bar and text in the app panel' },
  { fg: '--n-border', bg: PANEL, floor: 3, where: 'edge of the scheme switch in the bar' },
  { fg: '--a-gold-line', bg: PANEL, floor: 3, where: 'focus ring in the bar and the app panel' },
  { fg: '--n-text-secondary', bg: BARS, floor: 4.5, where: 'files, status bar and scene titles' },
  { fg: '--a-green', bg: PAGE, floor: 3, where: 'tick on a copied colour' },
  { fg: '--n-text-secondary', bg: '--n-widget', floor: 4.5, where: 'labels in the app pictures' },
  { fg: '--n-text-secondary', bg: PANEL, floor: 4.5, where: 'app notes' },
  { fg: '--n-text-secondary', bg: '--n-input', floor: 4.5, where: 'resting side of the scheme switch' },
  { fg: '--aion-fg-on-accent', bg: '--a-gold-line', floor: 3, where: 'icon on the thumb of the scheme switch' },
  { fg: '--n-border', bg: PAGE, floor: 3, where: 'edge of the scheme switch' },
  { fg: '--a-green', bg: '--a-green-subtle', floor: 4.5, where: 'badge in the CSS picture' },
  { fg: '--n-dim', bg: BARS, floor: 3, where: 'activity icons' },
  { fg: '--a-gold-line', bg: BARS, floor: 3, where: 'open file and active icon' },
  { fg: '--a-gold-line', bg: PAGE, floor: 3, where: 'focus ring, and the seam while it is held' },
  { fg: '--n-muted', bg: PAGE, floor: 3, where: 'line numbers' },
  ...SHOWN_ROLES.map((role) => ({ fg: `--s-${role}`, bg: PAGE, floor: 4.5, where: `${role} code and percentage` })),
  ...SHOWN_ROLES.map((role) => ({ fg: '--n-editor', bg: `--s-${role}`, floor: 4.5, where: `intro ${role} label` })),
];
