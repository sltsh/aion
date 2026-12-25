import { readFileSync } from 'node:fs';
import { build } from 'plist';
import { SHIPPED, LIGHT_SHIPPED, ANSI_ORDER, buildSchemePalette, hex, stackBackground } from '@sltsh/aion-tokens';
import type { ColourScheme } from '@sltsh/aion-tokens';
import { SCHEME_NAME, terminalColours } from './colours.js';
import { edge, json, text } from './port.js';
import type { Pair } from './port.js';

interface TokenRule {
  readonly name: string;
  readonly scope: readonly string[];
  readonly settings: { readonly foreground?: string; readonly fontStyle?: string };
}

const FILE: Record<ColourScheme, string> = { dark: 'aion', light: 'aion-light' };

// The syntax rules are the extension's own, read from the theme it ships. `aion-theme` is a
// dependency of this package so that a build writes that file first.
export const tokenRules = (scheme: ColourScheme): TokenRule[] => (JSON.parse(
  readFileSync(new URL(`../../vscode/themes/${FILE[scheme]}.json`, import.meta.url), 'utf8'),
) as { tokenColors: TokenRule[] }).tokenColors;

const surfaces = (scheme: ColourScheme) => {
  const { neutral, cursor, findMatch, scales } = buildSchemePalette(scheme);
  const source = scheme === 'dark' ? SHIPPED : LIGHT_SHIPPED;
  // bat paints these without their alpha, so each is written as the colour VS Code ends up with.
  const over = (layer: 'selection' | 'lineHighlight'): string => hex(stackBackground(source, neutral.editor, [layer]));
  return {
    background: hex(neutral.editor),
    foreground: hex(neutral.textSecondary),
    caret: hex(cursor),
    lineHighlight: over('lineHighlight'),
    selection: over('selection'),
    findHighlight: hex(findMatch.current),
    findHighlightForeground: hex(neutral.textPrimary),
    gutter: hex(neutral.editor),
    gutterForeground: hex(neutral.muted),
    guide: hex(neutral.hairline),
    activeGuide: hex(neutral.divider),
    accent: hex(scales.gold.line),
  };
};

export const tmTheme = (scheme: ColourScheme): string => `${build({
  name: SCHEME_NAME[scheme],
  author: 'SLT',
  comment: 'Generated from the Aion tokens; do not edit.',
  semanticClass: `theme.${scheme}.${FILE[scheme]}`,
  settings: [
    { settings: surfaces(scheme) },
    ...tokenRules(scheme).map(({ name, scope, settings: { foreground, fontStyle } }) => ({
      name,
      scope: scope.join(', '),
      settings: {
        ...foreground ? { foreground } : {},
        // bat refuses a whole theme over a style it does not know, and strikethrough is one.
        ...fontStyle && fontStyle !== 'strikethrough' ? { fontStyle } : {},
      },
    })),
  ],
})}\n`;

const syntaxColours = (scheme: ColourScheme): Record<string, string> => Object.fromEntries(
  tokenRules(scheme).flatMap(({ name, settings }) => settings.foreground ? [[name, settings.foreground]] : []));

const onEditor = (scheme: ColourScheme, backgrounds: readonly string[]): Pair[] => {
  const rules = syntaxColours(scheme);
  return text({ ...rules, ...surfaces(scheme) }, ['foreground', ...Object.keys(rules)], backgrounds);
};

export const tmThemePairs = (scheme: ColourScheme): Pair[] => [
  ...onEditor(scheme, ['background', 'lineHighlight', 'selection']),
  ...text(surfaces(scheme), ['findHighlightForeground'], ['findHighlight']),
  // The line number has its own exemption from the text floor; see DESIGN.md §3.
  ...edge(surfaces(scheme), ['gutterForeground', 'caret'], ['gutter']),
];

// Shiki reads a VS Code theme, but only these parts of it. The ANSI slots are for its `ansi` language.
export const shikiTheme = (scheme: ColourScheme): string => {
  const { background, foreground } = surfaces(scheme);
  const { slots } = terminalColours(scheme);
  return json({
    name: FILE[scheme],
    displayName: SCHEME_NAME[scheme],
    type: scheme,
    colors: {
      'editor.background': background,
      'editor.foreground': foreground,
      ...Object.fromEntries(ANSI_ORDER.map((slot) => [`terminal.ansi${slot[0]!.toUpperCase()}${slot.slice(1)}`, slots[slot]])),
    },
    tokenColors: tokenRules(scheme),
  });
};

export const shikiPairs = (scheme: ColourScheme): Pair[] => onEditor(scheme, ['background']);
