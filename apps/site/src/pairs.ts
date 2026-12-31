import { SHOWN_ROLES } from './roles.js';

export interface SitePair { readonly fg: string; readonly bg: string; readonly floor: number; readonly where: string }

const PAGE = '--n-editor', BARS = '--n-sidebar';
/** Every foreground the page sets on a background, checked in both schemes. */
export const SITE_PAIRS: readonly SitePair[] = [
  { fg: '--n-text-primary', bg: PAGE, floor: 4.5, where: 'headings and text' },
  { fg: '--n-text-secondary', bg: PAGE, floor: 4.5, where: 'supporting text' },
  { fg: '--a-gold-on-fill', bg: '--a-gold-fill', floor: 4.5, where: 'gold action and closing section' },
  { fg: '--n-editor', bg: '--a-blue', floor: 4.5, where: 'own code button' },
  ...['blue', 'violet', 'green', 'coral', 'gold', 'teal', 'copper'].map((hue) => ({ fg: `--a-${hue}-on-fill`, bg: `--a-${hue}-fill`, floor: 4.5, where: `${hue} app button` })),
  { fg: '--n-text-primary', bg: '--n-widget', floor: 4.5, where: 'seam handle, skip link and copy error' },
  { fg: '--n-text-primary', bg: BARS, floor: 4.5, where: 'project name and command' },
  { fg: '--n-text-primary', bg: '--aion-bg-surface', floor: 4.5, where: 'links in the bar' },
  { fg: '--n-border', bg: '--aion-bg-surface', floor: 3, where: 'edge of the scheme switch in the bar' },
  { fg: '--a-gold-line', bg: '--aion-bg-surface', floor: 3, where: 'focus ring and link underline in the bar' },
  { fg: '--n-text-secondary', bg: BARS, floor: 4.5, where: 'files, status bar and scene titles' },
  { fg: '--n-text-primary', bg: '--n-hover', floor: 4.5, where: 'copy command button' },
  { fg: '--a-gold', bg: '--n-hover', floor: 4.5, where: 'copy command button, pointed at' },
  { fg: '--a-green', bg: '--n-hover', floor: 3, where: 'tick on the copy command button' },
  { fg: '--a-green', bg: PAGE, floor: 3, where: 'tick on a copied colour' },
  { fg: '--n-text-secondary', bg: '--n-widget', floor: 4.5, where: 'labels in the app pictures' },
  { fg: '--n-text-primary', bg: '--n-input', floor: 4.5, where: 'app names' },
  { fg: '--n-text-secondary', bg: '--n-input', floor: 4.5, where: 'app notes and the resting side of the scheme switch' },
  { fg: '--a-gold-line', bg: '--n-input', floor: 3, where: 'focus ring on an app panel' },
  { fg: '--aion-fg-on-accent', bg: '--a-gold-line', floor: 3, where: 'icon on the thumb of the scheme switch' },
  { fg: '--a-gold', bg: '--n-hover', floor: 3, where: 'focus ring on the copy command button' },
  { fg: '--n-border', bg: PAGE, floor: 3, where: 'edge of the scheme switch' },
  { fg: '--a-green', bg: '--a-green-subtle', floor: 4.5, where: 'badge in the CSS picture' },
  { fg: '--n-dim', bg: BARS, floor: 3, where: 'activity icons' },
  { fg: '--a-gold-line', bg: BARS, floor: 3, where: 'open file and active icon' },
  { fg: '--a-gold-line', bg: PAGE, floor: 3, where: 'focus ring, seam and link underline' },
  { fg: '--n-muted', bg: PAGE, floor: 3, where: 'line numbers' },
  ...SHOWN_ROLES.map((role) => ({ fg: `--s-${role}`, bg: PAGE, floor: 4.5, where: `${role} code and percentage` })),
  ...SHOWN_ROLES.map((role) => ({ fg: '--n-editor', bg: `--s-${role}`, floor: 4.5, where: `intro ${role} label` })),
];
