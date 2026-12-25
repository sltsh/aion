import { ANSI_ORDER } from '@sltsh/aion-tokens';
import type { ColourScheme } from '@sltsh/aion-tokens';
import { SCHEME_NAME, terminalColours } from './colours.js';

// Ghostty reads a theme as another config file and names it after the file.
export const ghosttyTheme = (scheme: ColourScheme): string => {
  const { background, foreground, cursor, cursorText, selection, selectionText, slots } = terminalColours(scheme);
  return [
    `# ${SCHEME_NAME[scheme]} for Ghostty. Generated from the Aion tokens; do not edit.`,
    ...ANSI_ORDER.map((slot, index) => `palette = ${index}=${slots[slot]}`),
    `background = ${background}`,
    `foreground = ${foreground}`,
    `cursor-color = ${cursor}`,
    `cursor-text = ${cursorText}`,
    `selection-background = ${selection}`,
    // Left out, Ghostty swaps in the window background as the text colour.
    `selection-foreground = ${selectionText}`,
    '',
  ].join('\n');
};
