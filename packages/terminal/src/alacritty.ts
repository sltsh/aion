import { ANSI_ORDER, buildSchemePalette, hex } from '@sltsh/aion-tokens';
import type { AnsiSlot, ColourScheme } from '@sltsh/aion-tokens';
import { SCHEME_NAME, terminalColours, terminalPairs } from './colours.js';
import { text } from './port.js';
import type { Pair } from './port.js';

// Alacritty's own search, hint and footer colours are fixed reds and yellows in either scheme.
const marks = (scheme: ColourScheme) => {
  const { neutral, scales } = buildSchemePalette(scheme);
  const quiet = { foreground: hex(neutral.textPrimary), background: hex(scales.gold.subtle) };
  const loud = { foreground: hex(scales.gold.onFill), background: hex(scales.gold.fill) };
  return {
    'search.matches': quiet,
    'search.focused_match': loud,
    'hints.start': loud,
    'hints.end': quiet,
    footer_bar: { foreground: hex(neutral.textPrimary), background: hex(neutral.widget) },
  };
};

const table = (name: string, entries: Record<string, string>): string[] =>
  ['', `[colors.${name}]`, ...Object.entries(entries).map(([key, value]) => `${key} = "${value}"`)];

export const alacrittyTheme = (scheme: ColourScheme): string => {
  const { background, foreground, cursor, cursorText, selection, slots } = terminalColours(scheme);
  const named = (names: readonly AnsiSlot[]) => Object.fromEntries(
    names.map((slot, index) => [ANSI_ORDER[index]!, slots[slot]]));
  return [
    `# ${SCHEME_NAME[scheme]} for Alacritty. Generated from the Aion tokens; do not edit.`,
    ...table('primary', { background, foreground }),
    ...table('cursor', { text: cursorText, cursor }),
    // Vi mode draws a second cursor, inverted unless it is set.
    ...table('vi_mode_cursor', { text: cursorText, cursor }),
    ...table('selection', { text: 'CellForeground', background: selection }),
    ...Object.entries(marks(scheme)).flatMap(([name, colours]) => table(name, colours)),
    ...table('normal', named(ANSI_ORDER.slice(0, 8))),
    ...table('bright', named(ANSI_ORDER.slice(8))),
    '',
  ].join('\n');
};

export const alacrittyPairs = (scheme: ColourScheme): Pair[] => [
  ...terminalPairs(scheme),
  ...Object.entries(marks(scheme)).flatMap(([name, colours]) =>
    text(colours, ['foreground'], ['background']).map((pair) => ({ ...pair, name: `${name}: ${pair.name}` }))),
];
