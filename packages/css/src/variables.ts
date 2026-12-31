import {
  ACCENTS, ACCENT_NAMES, ANSI_ORDER, LIGHT_SPLIT, SYNTAX, accentScale, ansi, comment, cursor, dimText, diff, diffWash,
  findMatch, hex, hexAlpha, lightAccentScale, lightAnsi, lightComment, lightCursor, lightDimText,
  lightNeutral,
  chart, neutral, overlay, status, statusLight, STATUS,
  webDarkSurface, webDisabledFill, webDisabledText, webDivider, webHairline, webLightBorder, webLightError, webLightErrorBorder,
  webLightLabel, webLightSurface, webPopover, webPrimaryHover, webScrim,
  webSelected, webShadow, webSubtle, webSunken,
  webBlueHover, webButton, webButtonHover, webDarkDim, webDarkError, webErrorHover, webHover, webLightBlueFill, webLightWarningSubtle,
} from '@sltsh/aion-tokens';
import type { AccentName, AccentScale, Oklch, Overlay, SyntaxRole } from '@sltsh/aion-tokens';

export type Variables = Record<string, string>;

const kebab = (value: string): string => value.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

// A web page names its surfaces by depth, not by editor part. Both schemes stay monotonic.
const DARK_SURFACE: Record<string, Oklch> = {
  page: neutral.editor, surface: neutral.terminal, raised: neutral.widget,
  input: neutral.input, hover: neutral.hover,
};

const LIGHT_SURFACE: Record<string, Oklch> = {
  page: lightNeutral.page, surface: lightNeutral.surface, raised: lightNeutral.raised,
  input: lightNeutral.input, hover: lightNeutral.hover,
};

const wash = ({ color, alpha }: Overlay): string => hexAlpha(color, alpha);

const scheme = (
  surfaces: Record<string, Oklch>,
  text: { primary: Oklch; secondary: Oklch; dim: Oklch; muted: Oklch; onAccent: Oklch },
  borders: { hairline: Oklch; divider: Oklch; ui: Oklch; focus: Oklch },
  accent: (name: AccentName) => AccentScale,
  statuses: typeof status,
): Variables => {
  const out: Variables = {};
  for (const [name, colour] of Object.entries(surfaces)) out[`--aion-bg-${name}`] = hex(colour);
  for (const [name, colour] of Object.entries(text)) out[`--aion-fg-${kebab(name)}`] = hex(colour);
  for (const [name, colour] of Object.entries(borders)) out[`--aion-border-${name}`] = hex(colour);
  for (const name of ACCENT_NAMES) {
    const scale = accent(name);
    out[`--aion-${name}-subtle`] = hex(scale.subtle);
    out[`--aion-${name}-border`] = hex(scale.border);
    out[`--aion-${name}-text`] = hex(scale.solid);
    out[`--aion-${name}-solid`] = hex(scale.solid);
    out[`--aion-${name}-line`] = hex(scale.line);
    out[`--aion-${name}-fill`] = hex(scale.fill);
    out[`--aion-${name}-on-fill`] = hex(scale.onFill);
  }
  for (const [name, scale] of Object.entries(statuses)) {
    out[`--aion-status-${name}-text`] = hex(scale.text);
    out[`--aion-status-${name}-fill`] = hex(scale.solid);
    out[`--aion-status-${name}-on-fill`] = hex(scale.onSolid);
    out[`--aion-status-${name}-solid`] = hex(scale.solid);
    out[`--aion-status-${name}-subtle`] = hex(scale.subtle);
    out[`--aion-status-${name}-border`] = hex(scale.border);
    out[`--aion-status-${name}-on-solid`] = hex(scale.onSolid);
  }
  return out;
};

const syntax = (colour: (role: SyntaxRole) => Oklch, commentColour: Oklch, punctuation: Oklch): Variables => {
  const out: Variables = {};
  for (const role of Object.keys(SYNTAX) as SyntaxRole[]) out[`--aion-syntax-${role}`] = hex(colour(role));
  out['--aion-syntax-comment'] = hex(commentColour);
  out['--aion-syntax-punctuation'] = hex(punctuation);
  return out;
};

// The palette as the editor themes ship it, under the same names. The site's copy buttons and
// the Obsidian theme read these; a stylesheet for a page reads `dark` and `light` below.
export const editorDark = (): Variables => ({
  ...scheme(
    DARK_SURFACE,
    { primary: neutral.textPrimary, secondary: neutral.textSecondary, dim: dimText, muted: neutral.muted, onAccent: neutral.editor },
    { hairline: neutral.hairline, divider: neutral.divider, ui: neutral.border, focus: ACCENTS.gold },
    accentScale,
    status,
  ),
  ...syntax((role) => ACCENTS[SYNTAX[role]], comment, neutral.textSecondary),
  '--aion-fg-link': hex(ACCENTS.blue),
  '--aion-caret': hex(cursor),
  '--aion-overlay-selection': hexAlpha(overlay.selection.color, overlay.selection.alpha),
  '--aion-overlay-find-match': hex(findMatch.current),
  '--aion-overlay-line-highlight': hexAlpha(overlay.lineHighlight.color, overlay.lineHighlight.alpha),
  '--aion-diff-added': hexAlpha(diffWash.addedLine.color, diffWash.addedLine.alpha),
  '--aion-diff-removed': hexAlpha(diffWash.removedLine.color, diffWash.removedLine.alpha),
  '--aion-diff-added-gutter': hex(diff.addedGutter),
  '--aion-diff-removed-gutter': hex(diff.removedGutter),
  ...Object.fromEntries(ANSI_ORDER.map((slot) => [`--aion-ansi-${kebab(slot)}`, hex(ansi[slot])])),
});

export const editorLight = (): Variables => ({
  ...scheme(
    LIGHT_SURFACE,
    { primary: lightNeutral.textPrimary, secondary: lightNeutral.textSecondary, dim: lightDimText, muted: lightNeutral.muted, onAccent: lightNeutral.page },
    { hairline: lightNeutral.hairline, divider: lightNeutral.divider, ui: lightNeutral.border, focus: lightAccentScale('gold').line },
    lightAccentScale,
    statusLight,
  ),
  ...syntax((role) => lightAccentScale(SYNTAX[role]).solid, lightComment, lightNeutral.textSecondary),
  '--aion-fg-link': hex(lightAccentScale('blue').solid),
  '--aion-caret': hex(lightCursor),
  '--aion-overlay-selection': hexAlpha(lightNeutral.hover, 0.9),
  '--aion-overlay-find-match': hex(lightAccentScale('gold').subtle),
  '--aion-overlay-line-highlight': hex(lightNeutral.surface),
  '--aion-diff-added': hex(lightAccentScale('green').subtle),
  '--aion-diff-removed': hex(lightAccentScale('coral').subtle),
  '--aion-diff-added-gutter': hex(lightAccentScale('green').solid),
  '--aion-diff-removed-gutter': hex(lightAccentScale('coral').solid),
  ...Object.fromEntries(ANSI_ORDER.map((slot) => [`--aion-ansi-${kebab(slot)}`, hex(lightAnsi[slot])])),
});

const webLayer = (mode: 'dark' | 'light'): Variables => ({
  '--aion-bg-popover': hex(webPopover[mode]),
  '--aion-bg-sunken': hex(webSunken[mode]),
  '--aion-bg-scrim': wash(webScrim[mode]),
  '--aion-bg-hover': wash(webHover[mode]),
  '--aion-bg-button': wash(webButton[mode]),
  '--aion-bg-button-hover': wash(webButtonHover[mode]),
  '--aion-bg-selected': wash(webSelected[mode]),
  '--aion-bg-disabled': wash(webDisabledFill[mode]),
  '--aion-fg-disabled': hex(webDisabledText[mode]),
  '--aion-border-hairline': wash(webHairline[mode]),
  '--aion-border-divider': wash(webDivider[mode]),
  '--aion-gold-fill-hover': hex(webPrimaryHover[mode]),
  '--aion-blue-fill-hover': hex(webBlueHover[mode]),
  '--aion-status-error-fill-hover': hex(webErrorHover[mode]),
  '--aion-shadow': wash(webShadow[mode]),
  ...Object.fromEntries(chart[mode].map((colour, i) => [`--aion-chart-${i + 1}`, hex(colour)])),
});

const roles = (prefix: string, names: readonly string[], colour: Oklch): Variables =>
  Object.fromEntries(names.map((name) => [`${prefix}-${name}`, hex(colour)]));

// `muted` is the editor's line-number step. On a page its name asks for a caption, so it is dim text.
const captions = (colour: Oklch): Variables => roles('--aion-fg', ['dim', 'muted'], colour);

// Code sits on the scheme's own extreme: the lightest quiet surface in Light, the darkest in Dark.
export const dark = (): Variables => ({
  ...editorDark(),
  ...webLayer('dark'),
  '--aion-bg-surface': hex(webDarkSurface),
  '--aion-bg-code': hex(webSunken.dark),
  ...captions(webDarkDim),
  ...roles('--aion-status-error', ['text', 'fill', 'solid'], webDarkError),
  ...Object.fromEntries(ACCENT_NAMES.map((name) => [`--aion-${name}-subtle`, hex(webSubtle[name])])),
  ...Object.fromEntries(Object.entries(STATUS).map(([name, accent]) => [`--aion-status-${name}-subtle`, hex(webSubtle[accent])])),
});

// `solid` is the older name of `text` and `fill`, and `on-solid` of `on-fill`, so they move together.
const lightLabels = (): Variables => {
  const out: Variables = {};
  for (const name of ACCENT_NAMES) if (!(name in LIGHT_SPLIT)) out[`--aion-${name}-on-fill`] = hex(webLightLabel);
  for (const [name, accent] of Object.entries(STATUS)) {
    if (accent in LIGHT_SPLIT) continue;
    for (const role of ['on-fill', 'on-solid']) out[`--aion-status-${name}-${role}`] = hex(webLightLabel);
  }
  return {
    ...out,
    ...roles('--aion-status-error', ['text', 'fill', 'solid'], webLightError),
    '--aion-status-error-border': hex(webLightErrorBorder),
    '--aion-blue-fill': hex(webLightBlueFill),
    ...roles('--aion-status-info', ['fill', 'solid'], webLightBlueFill),
    '--aion-status-warning-subtle': hex(webLightWarningSubtle),
  };
};

export const light = (): Variables => ({
  ...editorLight(),
  ...webLayer('light'),
  ...Object.fromEntries(Object.entries(webLightSurface).map(([name, colour]) => [`--aion-bg-${name}`, hex(colour)])),
  '--aion-bg-code': hex(webLightSurface.raised),
  '--aion-border-ui': hex(webLightBorder),
  ...captions(lightDimText),
  ...lightLabels(),
});
