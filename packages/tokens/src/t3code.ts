import { ACCENTS } from './palette.js';
import { lightAccents } from './light.js';
import type { Oklch } from './oklch.js';

// T3 Code draws a diff's line numbers and gutter bars in one colour and tints changed words
// with the same colour at a fixed alpha, 20% on dark and 15% on light. Dark green and Light
// coral are therefore a step weaker than their accents: the accent itself put coral code on
// an added word at 4.17:1. The other two accents pass unmoved.
export const t3codeDiffMark = {
  dark: { added: [0.660, 0.120, ACCENTS.green[2]], removed: ACCENTS.coral },
  light: { added: lightAccents.green, removed: [0.510, 0.120, lightAccents.coral[2]] },
} as const satisfies Record<'dark' | 'light', Record<'added' | 'removed', Oklch>>;
