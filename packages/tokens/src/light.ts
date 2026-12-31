import type { Oklch } from './oklch.js';
import type {
  AccentName, AccentScale, AnsiChromaticSlot, AnsiSlot, DecorationName, NeutralName, Overlay,
  SecondaryDecorationName, SyntaxRole,
} from './palette.js';
import {
  ACCENTS, ANSI_HUE, BASE_CHROMA, BASE_HUE, SYNTAX, bracketPairs, capitalise,
} from './palette.js';
import { finished } from './finished.js';
import { mapValues } from './util.js';

// `border` is solved against `input`, the darkest surface a control edge encloses, not
// against `page`. A light border is darker than every surface it touches, so the darkest
// surface is the one that binds; `LIGHT_LIGHTNESS.border` is authored at 0.575.
export const LIGHT_LIGHTNESS = {
  page: 0.950, surface: 0.931, raised: 0.907, input: 0.883, hover: 0.854,
  hairline: 0.825, divider: 0.776, border: 0.575, muted: 0.530,
  textSecondary: 0.345, textPrimary: 0.210,
} as const;

export type LightNeutralName = keyof typeof LIGHT_LIGHTNESS;

// sRGB cannot hold chroma next to white, so the tint tapers as lightness approaches 1.
const tint = (L: number): number => Math.min(BASE_CHROMA * 0.5, (1 - L) * 0.35);

export const lightNeutral: Record<LightNeutralName, Oklch> = mapValues(
  LIGHT_LIGHTNESS,
  (L): Oklch => [L, tint(L), BASE_HUE],
);

export const lightNeutralRole = (L: number): Oklch => [L, tint(L), BASE_HUE];

// VS Code names the light editor surfaces differently from the web layer. Keep this
// adapter here so the native theme and the preview use the same authored ramp without
// making the editor generator know about web-specific names.
export const lightEditorNeutral: Record<NeutralName, Oklch> = {
  editor: lightNeutral.page,
  terminal: lightNeutral.surface,
  sidebar: lightNeutral.surface,
  widget: lightNeutral.raised,
  input: lightNeutral.input,
  hover: lightNeutral.hover,
  hairline: lightNeutral.hairline,
  divider: lightNeutral.divider,
  border: lightNeutral.border,
  muted: lightNeutral.muted,
  textSecondary: lightNeutral.textSecondary,
  textPrimary: lightNeutral.textPrimary,
};

// These are separate reading roles even though they share the same neutral hue. The
// light ramp's secondary text is the punctuation colour; comments sit one step quieter,
// dim chrome is a little quieter again, and ANSI white/bright-black retain their terminal
// roles instead of inheriting whichever neutral happened to be emitted first.
// The comment is the budget every light overlay is solved against. 0.452 reads 6.36:1 on the
// editor, which leaves room for a tinted selection under a diff wash and lets every syntax
// accent sit a margin above it.
export const lightComment: Oklch = lightNeutralRole(0.452);
export const lightDimText: Oklch = lightNeutralRole(0.492);
export const lightAnsiWhite: Oklch = lightNeutralRole(0.300);
export const lightAnsiBrightBlack: Oklch = lightNeutralRole(0.487);

// Teal's high-lightness sRGB gamut boundary sits above the 4.5:1 solution even at the
// lower end of the authored band. Its low-lightness branch would make a nearly-black
// cyan, so the light scheme records the narrow, evidenced exception instead.
export const LIGHT_CHROMA_FLOOR_EXCEPTION: Partial<Record<AccentName, number>> = {
  teal: 0.069,
};

// Light syntax clears 4.8:1 on `input`, not 4.5:1. The selection sits under running code,
// and at 4.5:1 no blue fill could move the editor by more than 0.033 in OKLab; this margin
// is what lets the selection be seen.
export const LIGHT_SYNTAX_FLOOR = 4.8;

// Every accent reads this much louder than the comment on the editor, so the comment
// stays the quietest thing a reader reads while the accents keep their own tier.
export const LIGHT_ACCENT_MARGIN = 1.06;

// Seven accents solved to one ratio share one lightness, so only hue tells them apart. Teal
// and blue go deeper than the margin asks: teal is the accent with the least chroma and sits
// closest to the comment, and blue barely loses chroma by it.
export const LIGHT_ACCENT_DEPTH: Partial<Record<AccentName, number>> = { teal: 1.16, blue: 1.22 };

// Under the shared ceilings Light coral, blue and violet were greyer than sRGB allows at text
// darkness, and neighbouring syntax colours blended. The other four already sit at the edge
// of the gamut.
export const LIGHT_CHROMA_CEILING: Partial<Record<AccentName, number>> = {
  coral: 0.19, blue: 0.17, violet: 0.18,
};

// Degrees of hue an accent may move from its Dark hue where the gamut blocks the margin.
// At text contrast gold and copper are both browns. Copper turns far enough toward red to read
// as rust beside gold, and coral moves toward crimson to keep its distance from copper. Gold
// turns only a little toward orange: at 90 it reads olive, and further round it nears copper.
// Teal turns toward blue, which puts it midway between green and blue; at 192 it sat closer to
// green. Green and blue turn to where the gamut holds more chroma, and violet away from blue.
export const LIGHT_HUE_DRIFT: Partial<Record<AccentName, number>> = {
  coral: -16, copper: -14, gold: -4, green: -4, teal: 8, blue: 4, violet: 6,
};

export const lightAccent = (name: AccentName): Oklch => finished.accents[name].solid;

export const lightAccents: Record<AccentName, Oklch> = mapValues(ACCENTS, (_value, name) =>
  lightAccent(name),
);

export const lightSyntax: Record<SyntaxRole, Oklch> = mapValues(
  SYNTAX,
  (accent): Oklch => lightAccents[accent],
);

// Text contrast makes these accents too dark to read as their own hue. Strokes, icons and
// focus rings only owe 3:1, and a fill only owes its text 4.5:1, so each gets its own value.
// A fill can be light, so it stays close to the hue the accent has on Dark. It is close to the page in
// lightness: a shape without a label takes `line` instead.
export const LIGHT_SPLIT: Partial<Record<AccentName, { readonly lineHue: number; readonly fill: Oklch }>> = {
  copper: { lineHue: 48, fill: [0.730, 0.155, 52] },
  gold: { lineHue: 82, fill: [0.780, 0.150, 88] },
  teal: { lineHue: 200, fill: [0.760, 0.120, 192] },
};

export const lightAccentScale = (name: AccentName): AccentScale => {
  const split = LIGHT_SPLIT[name];
  const { subtle, border, solid, line } = finished.accents[name];
  return {
    subtle,
    border,
    solid,
    line,
    fill: split ? split.fill : solid,
    onFill: split ? lightNeutral.textPrimary : lightNeutral.page,
  };
};

// Near the light editor, sRGB leaves little room for visible pale fills. The hue supplies
// separation while the comment and syntax accents bound lightness on every covered
// stack. The selection remains the strongest reading cue, including through a word or
// another find match.
export const lightOverlay = {
  selection: { color: [0.776, 0.120, 246], alpha: 0.500 },
  findMatchOther: { color: [0.854, 0.100, 84], alpha: 0.500 },
  wordHighlight: { color: [0.873, 0.120, 194], alpha: 0.450 },
  lineHighlight: { color: [0.920, 0.010, 90], alpha: 0.950 },
} as const satisfies Record<string, Overlay>;

// Find and folded ranges need a cyan hue to stay visible without hiding a selection on
// a diff word. Selection highlight is halved by VS Code's CSS after its key is emitted.
export const lightDecoration: Record<DecorationName, Overlay> = {
  selectionHighlight: { color: [0.844, 0.060, 252], alpha: 0.850 },
  inactiveSelection: { color: [0.917, 0.040, 246], alpha: 0.750 },
  findRange: { color: [0.931, 0.070, 196], alpha: 0.450 },
  rangeHighlight: { color: [0.870, 0.060, 262], alpha: 0.350 },
  fold: { color: [0.931, 0.070, 196], alpha: 0.450 },
};

// Tier 3 (LIGHT_TIER) is painted 0.03-0.035 from the editor; strongWord and searchMatch
// are tier 2. Each is solved with solveOverlay against the comment over every covered stack,
// at least 0.03 from each diff fill unless the distinctness test names the pair exempt.
export const lightSecondaryDecoration: Record<SecondaryDecorationName, Overlay> = {
  hover: { color: [0.888, 0.050, 259], alpha: 0.450 },
  symbol: { color: [0.931, 0.050, 90], alpha: 0.500 },
  strongWord: { color: [0.873, 0.120, 194], alpha: 0.450 },
  stackFrame: { color: [0.931, 0.050, 90], alpha: 0.500 },
  focusedStackFrame: { color: [0.926, 0.120, 107], alpha: 0.250 },
  bracketMatch: { color: [0.931, 0.050, 90], alpha: 0.500 },
  commentRange: { color: [0.931, 0.050, 90], alpha: 0.500 },
  activeCommentRange: { color: [0.931, 0.050, 90], alpha: 0.500 },
  unchangedCode: { color: [0.887, 0.000, 264], alpha: 0.500 },
  mergeCurrentHeader: { color: [0.926, 0.120, 107], alpha: 0.250 },
  mergeIncomingHeader: { color: [0.888, 0.050, 259], alpha: 0.450 },
  mergeCommonHeader: { color: [0.887, 0.000, 264], alpha: 0.500 },
  mergeChange: { color: [0.926, 0.120, 107], alpha: 0.250 },
  mergeChangeWord: { color: [0.926, 0.120, 107], alpha: 0.250 },
  searchMatch: { color: [0.854, 0.100, 84], alpha: 0.500 },
  covered: { color: [0.931, 0.060, 148], alpha: 0.450 },
  uncovered: { color: [0.887, 0.020, 22], alpha: 0.500 },
};

// A command in the chat input or in a sent request. `hover` is solved on the editor and moved
// the darker input by 0.0195. The low alpha is deliberate: VS Code paints this over the
// selection, and a stronger blue at 12% hides less of it than the pale hover at 45%.
export const lightSlashCommand: Overlay = { color: [0.650, 0.160, 259], alpha: 0.120 };

export type LightDecorationName = DecorationName;

export const lightFindMatch = {
  current: lightAccentScale('gold').subtle,
} as const;

// Solved with the Light secondaries: each line and word clears the 0.03 visibility floor
// (the word against its own line), keeps the selection cue through the wash above half,
// and leaves the comment above 4.5:1 on every reading stack they land in.
export const lightDiffWash = {
  addedLine: { color: [0.770, 0.110, 144], alpha: 0.150 },
  addedWord: { color: [0.825, 0.190, 148], alpha: 0.290 },
  removedLine: { color: [0.840, 0.070, 30], alpha: 0.250 },
  removedWord: { color: [0.834, 0.070, 28], alpha: 0.350 },
} as const satisfies Record<string, Overlay>;

export const lightDiff = {
  addedStrip: finished.strip.added,
  removedStrip: finished.strip.removed,
  addedGutter: lightAccents.green,
  removedGutter: lightAccents.coral,
} as const satisfies Record<string, Oklch>;

export const lightCoverageGutter = {
  covered: finished.coverage.covered,
  uncovered: finished.coverage.uncovered,
} as const satisfies Record<string, Oklch>;

export const lightBrackets: readonly Oklch[] = bracketPairs.map((name) => lightAccents[name]);
export const lightCursor: Oklch = lightAccentScale('gold').line;

// Measured on the light panel (`surface`), which is the darker of the two backgrounds a slot
// lands on. A standalone terminal takes the editor value, where every slot reads higher.
export const lightAnsi: Record<AnsiSlot, Oklch> = (() => {
  const out = {} as Record<AnsiSlot, Oklch>;
  for (const [slot, accent] of Object.entries(ANSI_HUE) as [AnsiChromaticSlot, AccentName][]) {
    const [L, C, H] = lightAccents[accent];
    out[slot] = finished.ansi[slot];
    out[`bright${capitalise(slot)}`] = [L, C, H];
  }
  out.black = [0.160, BASE_CHROMA, BASE_HUE];
  out.brightBlack = lightAnsiBrightBlack;
  out.white = lightAnsiWhite;
  out.brightWhite = lightNeutral.textPrimary;
  return out;
})();

// Terminal selections are opaque in native terminals, so this is a light neutral rather
// than the translucent editor selection. It leaves every non-black ANSI slot readable.
export const lightTerminalSelection: Oklch = lightNeutral.raised;
