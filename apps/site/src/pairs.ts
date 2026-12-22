import { SHOWN_ROLES } from './roles.js';

export interface SitePair { readonly fg: string; readonly bg: string; readonly floor: number; readonly where: string }

const PAGE = '--n-editor', BARS = '--n-sidebar';
/** Every foreground the page sets on a background, checked in both schemes. */
export const SITE_PAIRS: readonly SitePair[] = [
  { fg: '--n-text-primary', bg: PAGE, floor: 4.5, where: 'headings and text' },
  { fg: '--n-text-secondary', bg: PAGE, floor: 4.5, where: 'supporting text' },
  { fg: '--n-editor', bg: '--a-gold', floor: 4.5, where: 'gold action and closing section' },
  { fg: '--n-editor', bg: '--a-blue', floor: 4.5, where: 'own code button and VS Code' },
  ...['violet', 'green', 'coral', 'teal', 'copper'].map((hue) => ({ fg: '--n-editor', bg: `--a-${hue}`, floor: 4.5, where: `${hue} app button` })),
  { fg: '--n-text-primary', bg: '--n-widget', floor: 4.5, where: 'seam handle, skip link and copy error' },
  { fg: '--n-text-primary', bg: BARS, floor: 4.5, where: 'project name and command' },
  { fg: '--n-text-secondary', bg: BARS, floor: 4.5, where: 'files, status bar and scene titles' },
  { fg: '--n-text-primary', bg: '--n-hover', floor: 4.5, where: 'copy command button' },
  { fg: '--a-gold', bg: '--n-hover', floor: 4.5, where: 'copy command button, pointed at' },
  { fg: '--a-green', bg: '--n-hover', floor: 3, where: 'tick on the copy command button' },
  { fg: '--a-green', bg: PAGE, floor: 3, where: 'tick on a copied colour, added lines' },
  { fg: '--n-text-secondary', bg: '--n-widget', floor: 4.5, where: 'labels in the app pictures' },
  { fg: '--n-text-primary', bg: '--n-input', floor: 4.5, where: 'messages in the app pictures' },
  { fg: '--a-coral', bg: '--n-widget', floor: 4.5, where: 'question on the pictured phones' },
  { fg: '--n-dim', bg: PAGE, floor: 4.5, where: 'quiet line in the pictured chat' },
  { fg: '--n-dim', bg: BARS, floor: 3, where: 'activity icons' },
  { fg: '--a-gold', bg: BARS, floor: 3, where: 'open file and active icon' },
  { fg: '--a-gold', bg: PAGE, floor: 3, where: 'focus ring, seam and link underline' },
  { fg: '--n-muted', bg: PAGE, floor: 3, where: 'line numbers' },
  ...SHOWN_ROLES.map((role) => ({ fg: `--s-${role}`, bg: PAGE, floor: 4.5, where: `${role} code and percentage` })),
  ...SHOWN_ROLES.map((role) => ({ fg: '--n-editor', bg: `--s-${role}`, floor: 4.5, where: `intro ${role} label` })),
];
