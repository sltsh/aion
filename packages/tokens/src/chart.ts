import type { Oklch } from './oklch.js';
import type { AccentName } from './palette.js';
import { ACCENTS } from './palette.js';

// One order for both schemes, so a legend does not reshuffle when the theme changes. The order
// keeps neighbours far apart for red-green colour blindness too. Copper is left out: without
// green cones it is the same colour as gold, and no order hides that in a legend.
export const CHART_ORDER = ['gold', 'blue', 'coral', 'teal', 'violet', 'green'] as const satisfies readonly AccentName[];
type ChartName = (typeof CHART_ORDER)[number];

// The accent violet is one step deeper here, or it matches blue without green cones.
const DARK: Record<ChartName, Oklch> = { ...ACCENTS, violet: [0.680, 0.1350, 305] };

// The Light accents are three pale fills and four very dark ones, which stripes a stacked bar.
// These sit in one lightness band and hold 3:1 on the page, a panel and a card.
const LIGHT: Record<ChartName, Oklch> = {
  gold:   [0.609, 0.1235,  84],
  blue:   [0.573, 0.1627, 253],
  coral:  [0.526, 0.1627,  23],
  teal:   [0.589, 0.0980, 196],
  violet: [0.503, 0.1627, 306],
  green:  [0.590, 0.1550, 151],
};

export const chart = {
  dark: CHART_ORDER.map((name): Oklch => DARK[name]),
  light: CHART_ORDER.map((name): Oklch => LIGHT[name]),
} as const;
