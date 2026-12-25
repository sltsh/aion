import { buildSchemePalette, hex } from '@sltsh/aion-tokens';
import type { ColourScheme } from '@sltsh/aion-tokens';
import { edge, text } from './port.js';
import type { Pair } from './port.js';

// Ovis reads sixteen Base16 seeds a side and derives the rest. It moves any seed that
// misses its own contrast floors, so each one is chosen to be drawn as written. `base04` is
// the exception: the dim token misses 4.5:1 on a selected row, and Ovis nudges it clear.
// The comment would pass unmoved but sits too near the text to read as dim.
export const ovisSeeds = (scheme: ColourScheme): Record<string, string> => {
  const { neutral, dim, accents, statuses } = buildSchemePalette(scheme);
  return {
    base00: hex(neutral.editor),
    base01: hex(neutral.widget),
    // Hovered and selected rows carry dim and status text. `hover` is too close to both;
    // `input` is the selected list row in VS Code and every accent is solved on it.
    base02: hex(neutral.input),
    base03: hex(neutral.border),
    base04: hex(dim),
    base05: hex(neutral.textSecondary),
    base06: hex(neutral.textPrimary),
    base07: hex(neutral.textPrimary),
    base08: hex(statuses.error.text),
    base09: hex(accents.copper),
    base0A: hex(accents.gold),
    base0B: hex(accents.green),
    base0C: hex(accents.teal),
    // Functions and the interface accent share this seed, so gold cannot be the accent
    // here without turning every function name gold.
    base0D: hex(accents.blue),
    base0E: hex(accents.violet),
    base0F: hex(accents.coral),
  };
};

export const ovisTheme = () => ({
  name: 'Aion',
  dark: ovisSeeds('dark'),
  light: ovisSeeds('light'),
});

const ACCENT_SEEDS = ['base08', 'base09', 'base0A', 'base0B', 'base0C', 'base0D', 'base0E'];

// The dim seed is held off a selected row only: see `base04` above. `base03` is the idle dot.
export const ovisPairs = (scheme: ColourScheme): Pair[] => {
  const seeds = ovisSeeds(scheme);
  return [
    ...text(seeds, ['base05', ...ACCENT_SEEDS], ['base00', 'base01', 'base02']),
    ...text(seeds, ['base04'], ['base00', 'base01']),
    ...edge(seeds, ['base03'], ['base00', 'base01', 'base02']),
  ];
};
