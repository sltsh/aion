import type { Oklch } from './oklch.js';
import { compositeEmitted } from './oklch.js';
import { ACCENTS, BASE_CHROMA, BASE_HUE, neutral } from './palette.js';
import { finished } from './finished.js';

export const obsidianLightSelection: Oklch = finished.obsidian.selection;

// Obsidian uses the same highlight beneath note text and sidebar search results.
export const obsidianLightHighlight: Oklch = finished.obsidian.highlight;

// A dark gold is brown, so the active file on Dark takes the blue of the web layer's selected row
// and keeps gold for its name. Opaque, because it also sits on a hovered row.
export const obsidianDarkActiveRow: Oklch = compositeEmitted(ACCENTS.blue, 0.18, neutral.sidebar);

export const obsidianLightActiveRow: Oklch = finished.obsidian.activeRow;

export const obsidianLightLink = {
  normal: [0.405, 0.160, 259],
  hover: [0.375, 0.150, 259],
} as const satisfies Record<'normal' | 'hover', Oklch>;

// The general input step makes comments on code, including selected code, too faint.
export const obsidianCodeBackground = {
  dark: [0.260, BASE_CHROMA, BASE_HUE],
  light: [0.900, 0.008, BASE_HUE],
} as const satisfies Record<'dark' | 'light', Oklch>;

export const obsidianPink = {
  dark: [0.750, 0.145, 345],
  light: [0.525, 0.170, 345],
} as const satisfies Record<'dark' | 'light', Oklch>;

// Button hover fills are stronger than input fills, so their edge needs its own step.
export const obsidianHoverEdge = {
  dark: [finished.obsidian.hoverEdgeLightness.dark, BASE_CHROMA, BASE_HUE],
  light: [finished.obsidian.hoverEdgeLightness.light, BASE_CHROMA, BASE_HUE],
} as const satisfies Record<'dark' | 'light', Oklch>;
