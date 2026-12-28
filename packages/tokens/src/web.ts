import type { Oklch } from './oklch.js';
import { compositeEmitted } from './oklch.js';
import type { AccentName, Overlay } from './palette.js';
import { ACCENTS, ACCENT_NAMES, accentScale, neutral } from './palette.js';
import { lightAccents, lightNeutral, lightNeutralRole } from './light.js';
import { mapValues } from './util.js';

type Scheme = 'dark' | 'light';
const both = <T>(dark: T, light: T): Record<Scheme, T> => ({ dark, light });

const neutralAt = (L: number): Oklch => [L, neutral.terminal[1], neutral.terminal[2]];

// The editor's Dark panel sits 1.03:1 from the page, enough beside a tab bar and invisible as
// a page's sidebar or code block. The ceiling is dim text, which must still read on it.
export const webDarkSurface: Oklch = neutralAt(0.225);

// An editor's Light surfaces darken as they rise, which on a page makes a card look sunken and
// a field look disabled. Here cards and fields sit above the page. A hovered row starts from a
// near-white card, so its step is lighter than the editor's too.
export const webLightSurface: Record<'raised' | 'input' | 'hover', Oklch> = mapValues(
  { raised: 0.982, input: 0.993, hover: 0.905 }, lightNeutralRole);

// With no dark field left to outline, the control edge can be softer and still hold 3:1.
export const webLightBorder: Oklch = lightNeutralRole(0.605);
export const webLightLabel: Oklch = webLightSurface.input;

// The Light error role is coral darkened below success, which on a button reads as wine beside
// a bright orange warning. This one is red, and keeps the lightness gap from the other side.
export const webLightError: Oklch = [0.500, 0.190, 24];
export const webLightErrorBorder: Oklch = [0.590, 0.085, 24];

// Three grounds an editor's own frame provides and a page has to bring: a menu or dialog that
// floats above a card, a well below the page, and the veil and shadow that part a floating
// layer from what it covers. Shadow and scrim are near-black in both schemes.
export const webPopover = both<Oklch>(neutralAt(0.270), lightNeutralRole(0.996));
export const webSunken = both<Oklch>([0.165, 0.014, neutral.editor[2]], [0.895, 0.008, lightNeutral.page[2]]);
export const webScrim = both<Overlay>(
  { color: [0.100, 0.010, neutral.editor[2]], alpha: 0.65 }, { color: [0.180, 0.010, lightNeutral.page[2]], alpha: 0.40 });
export const webShadow = both<Overlay>(
  { color: [0.080, 0.010, neutral.editor[2]], alpha: 0.72 }, { color: [0.210, 0.010, lightNeutral.page[2]], alpha: 0.12 });

// An editor draws one line between two bars; a web page rules every card and table row, so
// the editor's hairline (1.79:1 on Dark) reads as a grid. An alpha of the text colour keeps
// one strength on every surface, where an opaque step fades on the lighter ones.
export const webHairline = both<Overlay>(
  { color: neutral.textPrimary, alpha: 0.09 }, { color: lightNeutral.textPrimary, alpha: 0.11 });
export const webDivider = both<Overlay>(
  { color: neutral.textPrimary, alpha: 0.15 }, { color: lightNeutral.textPrimary, alpha: 0.17 });

// A dark yellow or orange is brown, so those two Dark tints cannot be an accent darkened in
// place. They are the accent laid thinly over a neutral instead; the other hues stay clean
// when darkened and keep their colour. Every tint is opaque: a banner in one hides what
// scrolls beneath.
const WEB_TINT = 0.14;
const BROWN_WHEN_DARK: ReadonlySet<AccentName> = new Set(['gold', 'copper']);
export const webSubtle = Object.fromEntries(ACCENT_NAMES.map((name) => [name,
  BROWN_WHEN_DARK.has(name) ? compositeEmitted(ACCENTS[name], WEB_TINT, neutral.terminal) : accentScale(name).subtle,
])) as Record<AccentName, Oklch>;

// The hover step is neutral, so the selected row takes a hue to stay apart from it.
export const webSelected = both<Overlay>(
  { color: ACCENTS.blue, alpha: 0.18 }, { color: lightAccents.blue, alpha: 0.18 });

// Hover moves away from the page in both schemes: brighter on Dark, deeper on Light.
export const webPrimaryHover = both<Oklch>(
  [ACCENTS.gold[0] + 0.04, ACCENTS.gold[1], ACCENTS.gold[2]], [0.735, 0.150, 86]);

// A disabled control owes no contrast floor. Its label stays near 2.5:1 so it can be read.
export const webDisabledText = both<Oklch>(
  [0.500, neutral.muted[1], neutral.muted[2]], [0.642, lightNeutral.muted[1], lightNeutral.muted[2]]);
export const webDisabledFill = both<Overlay>(
  { color: neutral.textPrimary, alpha: 0.05 }, { color: lightNeutral.textPrimary, alpha: 0.05 });
