import type { Oklch } from './oklch.js';
import type { AccentName } from './palette.js';
import { ACCENTS } from './palette.js';

// One order for both schemes, so a legend does not reshuffle when the theme changes. Neighbours
// are far apart for red-green colour blindness too, which is what sets the order: coral beside
// green, or blue beside violet, collapses.
export const CHART_ORDER = ['gold', 'blue', 'coral', 'teal', 'copper', 'violet', 'green'] as const satisfies readonly AccentName[];

// The Light accents are three pale fills and four very dark ones, which stripes a stacked bar.
// These sit in one lightness band and hold 3:1 on the page and on a card.
export const CHART_LIGHT: Record<AccentName, Oklch> = {
  gold:   [0.620, 0.1254,  84],
  blue:   [0.615, 0.1660, 255],
  coral:  [0.520, 0.1660,  24],
  teal:   [0.600, 0.1000, 200],
  copper: [0.600, 0.1600,  48],
  violet: [0.540, 0.1660, 300],
  green:  [0.560, 0.1660, 146],
};

export const chart = {
  dark: CHART_ORDER.map((name): Oklch => ACCENTS[name]),
  light: CHART_ORDER.map((name): Oklch => CHART_LIGHT[name]),
} as const;
