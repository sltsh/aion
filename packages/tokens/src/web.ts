import type { Oklch } from './oklch.js';
import { compositeEmitted } from './oklch.js';
import type { AccentName, Overlay } from './palette.js';
import { ACCENTS, neutral } from './palette.js';
import { LIGHT_SPLIT, lightAccentScale, lightAccents, lightNeutral } from './light.js';
import { mapValues } from './util.js';

type Scheme = 'dark' | 'light';
const both = <T>(dark: T, light: T): Record<Scheme, T> => ({ dark, light });

// An editor draws one line between two bars; a web page rules every card and table row, so
// the editor's hairline (1.79:1 on Dark) reads as a grid. An alpha of the text colour keeps
// one strength on every surface, where an opaque step fades on the lighter ones.
export const webHairline = both<Overlay>(
  { color: neutral.textPrimary, alpha: 0.09 }, { color: lightNeutral.textPrimary, alpha: 0.11 });
export const webDivider = both<Overlay>(
  { color: neutral.textPrimary, alpha: 0.15 }, { color: lightNeutral.textPrimary, alpha: 0.17 });

// A dark yellow is brown whatever its hue, so a Dark tint cannot be an accent darkened in
// place. It is the accent laid thinly over a neutral instead. The result is opaque: a banner
// in it hides what scrolls beneath.
const WEB_TINT = 0.14;
export const webSubtle: Record<AccentName, Oklch> = mapValues(
  ACCENTS, (accent): Oklch => compositeEmitted(accent, WEB_TINT, neutral.terminal));

// The hover step is neutral, so the selected row takes a hue to stay apart from it.
export const webSelected = both<Overlay>(
  { color: ACCENTS.blue, alpha: 0.16 }, { color: lightAccents.blue, alpha: 0.15 });

// An editor's Light surfaces darken as they rise, which on a page makes a card look sunken and
// a field look disabled. Here cards and fields sit above the page. A hovered row starts from a
// near-white card, so its step is lighter than the editor's too.
const LIGHT_SURFACE = { raised: 0.982, input: 0.993, hover: 0.905 } as const;
export const webLightSurface = mapValues(
  LIGHT_SURFACE, (L): Oklch => [L, L > 0.95 ? 0.004 : lightNeutral.raised[1], lightNeutral.raised[2]]);

const lift = ([L, C, H]: Oklch, by: number): Oklch => [L + by, C, H];
export const webPrimaryHover = both<Oklch>(
  lift(ACCENTS.gold, 0.04), lift(LIGHT_SPLIT.gold?.fill ?? lightAccentScale('gold').fill, 0.04));

// A disabled control owes no contrast floor. Its label stays near 2.5:1 so it can be read.
export const webDisabledText = both<Oklch>(
  [0.500, neutral.muted[1], neutral.muted[2]], [0.640, lightNeutral.muted[1], lightNeutral.muted[2]]);
export const webDisabledFill = both<Overlay>(
  { color: neutral.textPrimary, alpha: 0.05 }, { color: lightNeutral.textPrimary, alpha: 0.05 });
