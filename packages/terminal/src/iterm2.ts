import { build } from 'plist';
import { ANSI_ORDER, buildSchemePalette, hex } from '@sltsh/aion-tokens';
import type { ColourScheme } from '@sltsh/aion-tokens';
import { terminalColours, terminalPairs } from './colours.js';
import { text } from './port.js';
import type { Pair } from './port.js';

const component = (value: string, at: number): number => Number((parseInt(value.slice(at, at + 2), 16) / 255).toFixed(6));

const colour = (value: string) => ({
  'Alpha Component': 1,
  'Blue Component': component(value, 5),
  'Color Space': 'sRGB',
  'Green Component': component(value, 3),
  'Red Component': component(value, 1),
});

const extras = (scheme: ColourScheme): Record<string, string> => {
  const { neutral, scales } = buildSchemePalette(scheme);
  return { bold: hex(neutral.textPrimary), link: hex(scales.blue.solid), background: hex(neutral.editor) };
};

// iTerm2 names a preset after its file.
export const itermPreset = (scheme: ColourScheme): string => {
  const { background, foreground, cursor, cursorText, selection, selectionText, slots } = terminalColours(scheme);
  const { bold, link } = extras(scheme);
  const colours = {
    ...Object.fromEntries(ANSI_ORDER.map((slot, index) => [`Ansi ${index} Color`, slots[slot]])),
    'Background Color': background,
    'Bold Color': bold!,
    'Cursor Color': cursor,
    'Cursor Text Color': cursorText,
    'Foreground Color': foreground,
    'Link Color': link!,
    'Selected Text Color': selectionText,
    'Selection Color': selection,
  };
  return `${build(Object.fromEntries(Object.entries(colours).map(([key, value]) => [key, colour(value)])))}\n`;
};

export const itermPairs = (scheme: ColourScheme): Pair[] =>
  [...terminalPairs(scheme), ...text(extras(scheme), ['bold', 'link'], ['background'])];
