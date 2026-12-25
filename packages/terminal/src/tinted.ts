import { buildSchemePalette, hex } from '@sltsh/aion-tokens';
import type { ColourScheme } from '@sltsh/aion-tokens';
import { SCHEME_NAME, terminalColours } from './colours.js';
import { text } from './port.js';
import type { Pair } from './port.js';

// Base16 is what editor templates read, so its accents are the syntax colours and `base03` is
// the comment. Ovis has its own mapping: there `base03` is a dot and never text.
export const base16 = (scheme: ColourScheme): Record<string, string> => {
  const { neutral, accents, comment } = buildSchemePalette(scheme);
  return {
    base00: hex(neutral.editor),
    base01: hex(neutral.widget),
    base02: hex(neutral.input),
    base03: hex(comment),
    // The ramp has to rise from here, and the dim token is quieter than the comment.
    base04: hex(comment),
    base05: hex(neutral.textSecondary),
    base06: hex(neutral.textPrimary),
    base07: hex(neutral.textPrimary),
    base08: hex(accents.coral),
    base09: hex(accents.copper),
    base0A: hex(accents.gold),
    base0B: hex(accents.green),
    base0C: hex(accents.teal),
    base0D: hex(accents.blue),
    base0E: hex(accents.violet),
    base0F: hex(accents.coral),
  };
};

// Base24 adds the bright ANSI slots, so it is the terminal scheme: the accents are the normal
// slots, and the two raised surfaces are the ones those slots are measured on.
export const base24 = (scheme: ColourScheme): Record<string, string> => {
  const { slots, selection } = terminalColours(scheme);
  const { neutral } = buildSchemePalette(scheme);
  const shared = base16(scheme);
  return {
    ...shared,
    base01: hex(neutral.terminal),
    base02: selection,
    base03: slots.brightBlack,
    base08: slots.red,
    base0A: slots.yellow,
    base0B: slots.green,
    base0C: slots.cyan,
    base0D: slots.blue,
    base0E: slots.magenta,
    // Meant to be deeper than the background. The editor already is the deepest surface.
    base10: shared.base00!,
    base11: shared.base00!,
    base12: slots.brightRed,
    base13: slots.brightYellow,
    base14: slots.brightGreen,
    base15: slots.brightCyan,
    base16: slots.brightBlue,
    base17: slots.brightMagenta,
  };
};

export const tintedScheme = (system: 'base16' | 'base24', scheme: ColourScheme): string => [
  '# Generated from the Aion tokens; do not edit.',
  `system: "${system}"`,
  `name: "${SCHEME_NAME[scheme]}"`,
  'author: "SLT (https://github.com/sltsh/aion)"',
  `variant: "${scheme}"`,
  'palette:',
  ...Object.entries({ base16, base24 }[system](scheme)).map(([key, value]) => `  ${key}: "${value}"`),
  '',
].join('\n');

const SURFACES = ['base00', 'base01', 'base02'];

export const tintedPairs = (system: 'base16' | 'base24') => (scheme: ColourScheme): Pair[] => {
  const colours = { base16, base24 }[system](scheme);
  return text(colours, Object.keys(colours).filter((key) => ![...SURFACES, 'base10', 'base11'].includes(key)), SURFACES);
};
