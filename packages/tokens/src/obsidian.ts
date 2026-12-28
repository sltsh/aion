import type { Oklch } from './oklch.js';
import { ACCENTS, BASE_CHROMA, BASE_HUE, CONTRAST_FLOOR, NON_TEXT_FLOOR, neutral } from './palette.js';
import { lightAccentScale, lightComment, lightNeutral, lightSyntax } from './light.js';
import { fgLight } from './semantic.js';
import { solveMarker } from './solve.js';
import { compositeEmitted, solveLightness } from './oklch.js';

// Obsidian's page and code selection must remain visible while its comment text stays readable.
export const obsidianLightSelection: Oklch = solveMarker({
  hues: [210], against: lightNeutral.raised,
  foregrounds: { normal: fgLight.primary, comment: lightComment, ...lightSyntax },
  stacks: [[]], floor: CONTRAST_FLOOR,
  lightness: [0.900, 0.920], chroma: [0.040, 0.060],
})?.colour ?? (() => { throw new Error('No readable Obsidian light selection'); })();

// Obsidian uses the same highlight beneath note text and sidebar search results.
export const obsidianLightHighlight: Oklch = solveMarker({
  hues: [90], against: lightNeutral.page,
  foregrounds: { normal: fgLight.primary, link: fgLight.link, comment: lightComment, ...lightSyntax },
  stacks: [[]], floor: CONTRAST_FLOOR,
  lightness: [0.900, 0.920], chroma: [0.060, 0.080],
})?.colour ?? (() => { throw new Error('No readable Obsidian light highlight'); })();

// A dark gold is brown, so the active file on Dark takes the blue of the web layer's selected row
// and keeps gold for its name. Opaque, because it also sits on a hovered row.
export const obsidianDarkActiveRow: Oklch = compositeEmitted(ACCENTS.blue, 0.18, neutral.sidebar);

export const obsidianLightActiveRow: Oklch = solveMarker({
  hues: [90], against: lightNeutral.surface,
  foregrounds: { active: lightAccentScale('gold').solid },
  stacks: [[]], floor: CONTRAST_FLOOR,
  lightness: [0.870, 0.920], chroma: [0.030, 0.080],
})?.colour ?? (() => { throw new Error('No readable Obsidian light active row'); })();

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
  dark: [solveLightness(BASE_CHROMA, BASE_HUE, neutral.hover, NON_TEXT_FLOOR + 0.1, 'up'), BASE_CHROMA, BASE_HUE],
  light: [solveLightness(BASE_CHROMA, BASE_HUE, lightNeutral.hover, NON_TEXT_FLOOR + 0.1, 'down'), BASE_CHROMA, BASE_HUE],
} as const satisfies Record<'dark' | 'light', Oklch>;
