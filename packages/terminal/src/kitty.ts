import { ANSI_ORDER, buildSchemePalette, hex } from '@sltsh/aion-tokens';
import type { ColourScheme } from '@sltsh/aion-tokens';
import { SCHEME_NAME, terminalColours, terminalPairs } from './colours.js';
import { edge, text } from './port.js';
import type { Pair } from './port.js';

// The rest of kitty's own window. Its default tabs are pale grey in either scheme.
const chrome = (scheme: ColourScheme): Record<string, string> => {
  const { neutral, scales } = buildSchemePalette(scheme);
  return {
    url_color: hex(scales.blue.solid),
    active_border_color: hex(scales.gold.line),
    inactive_border_color: hex(neutral.divider),
    bell_border_color: hex(scales.copper.line),
    tab_bar_background: hex(neutral.sidebar),
    active_tab_background: hex(neutral.editor),
    active_tab_foreground: hex(neutral.textPrimary),
    inactive_tab_background: hex(neutral.sidebar),
    inactive_tab_foreground: hex(neutral.textSecondary),
  };
};

export const kittyTheme = (scheme: ColourScheme): string => {
  const { background, foreground, cursor, cursorText, selection, slots } = terminalColours(scheme);
  const settings = {
    background,
    foreground,
    cursor,
    cursor_text_color: cursorText,
    selection_background: selection,
    // Selected text keeps its colour, and every slot is measured on the selection.
    selection_foreground: 'none',
    ...chrome(scheme),
    ...Object.fromEntries(ANSI_ORDER.map((slot, index) => [`color${index}`, slots[slot]])),
  };
  return [
    '# vim:ft=kitty',
    `## name: ${SCHEME_NAME[scheme]}`,
    '## author: SLT',
    '## license: MIT',
    '## upstream: https://github.com/sltsh/aion',
    '## blurb: Generated from the Aion tokens; do not edit.',
    ...Object.entries(settings).map(([key, value]) => `${key} ${value}`),
    '',
  ].join('\n');
};

export const kittyPairs = (scheme: ColourScheme): Pair[] => {
  const colours = { ...chrome(scheme), background: terminalColours(scheme).background };
  return [
    ...terminalPairs(scheme),
    ...text(colours, ['active_tab_foreground'], ['active_tab_background']),
    ...text(colours, ['inactive_tab_foreground'], ['inactive_tab_background']),
    ...edge(colours, ['url_color', 'active_border_color', 'bell_border_color'], ['background']),
  ];
};
