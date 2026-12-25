import { buildSchemePalette, compositeEmitted, hex, t3codeDiffMark } from '@sltsh/aion-tokens';
import type { ColourScheme } from '@sltsh/aion-tokens';
import { edge, text } from './port.js';
import type { Pair } from './port.js';

export const T3CODE_VERSION = '0.1.17';

// Every role is set. T3 Code fills a missing one from its own pink palette, not from ours.
export const t3codeColors = (scheme: ColourScheme): Record<string, string> => {
  const {
    neutral, dim, accents, scales, statuses, ansi, overlay, cursor, terminalSelection,
  } = buildSchemePalette(scheme);
  const primary = hex(neutral.textPrimary);
  const secondary = hex(neutral.textSecondary);
  const editor = hex(neutral.editor);
  const widget = hex(neutral.widget);
  const input = hex(neutral.input);
  const gold = hex(accents.gold);
  const onAccent = hex(statuses.info.onSolid);
  return {
    canvas: editor,
    chrome: editor,
    toolbar: editor,
    toolbarForeground: primary,
    // Also the outline of the message composer, so it is a control edge and not a hairline.
    toolbarBorder: hex(neutral.border),
    toolbarControl: input,
    toolbarControlForeground: primary,
    toolbarControlHover: hex(neutral.hover),
    surface: hex(neutral.terminal),
    surfaceRaised: widget,
    surfaceOverlay: widget,
    text: primary,
    textMuted: secondary,
    border: hex(neutral.hairline),
    // The edge of fields and checkboxes, and the track of a switch that is off.
    input: hex(neutral.border),
    // Some focus rings are drawn at 70%, where the line gold would miss the floor on Light.
    focus: gold,
    accent: gold,
    accentForeground: onAccent,
    secondary: input,
    secondaryForeground: primary,
    muted: input,
    mutedForeground: secondary,
    placeholder: secondary,
    // Row metadata sits on hovered and selected rows, where the dim token misses the floor.
    secondaryLabel: secondary,
    iconMuted: hex(dim),
    error: hex(statuses.error.solid),
    errorForeground: hex(statuses.error.text),
    errorSurface: hex(statuses.error.subtle),
    // T3 Code writes whole sentences in this, so not the light fill that `solid` is on Light.
    warning: hex(statuses.warning.text),
    warningForeground: hex(statuses.warning.text),
    warningSurface: hex(statuses.warning.subtle),
    update: hex(statuses.info.solid),
    updateForeground: hex(statuses.info.text),
    updateSurface: hex(statuses.info.subtle),
    // Highlighted menu rows carry accent text, which `hover` does not guarantee.
    accentSurface: input,
    accentSurfaceForeground: primary,
    messageSurface: input,
    messageForeground: primary,
    // T3 Code reads its primary colour from this role and writes text in it, so it stays the text
    // gold. The CSS below gives Light buttons the brighter fill.
    messageAction: gold,
    messageActionForeground: onAccent,
    messageActionHover: hex(ansi.yellow),
    codeBackground: editor,
    codeForeground: primary,
    searchMatchBackground: hex(compositeEmitted(
      overlay.findMatchOther.color, overlay.findMatchOther.alpha, neutral.editor,
    )),
    searchMatchForeground: primary,
    // T3 Code replaces the text colour on a match, so the current one can be solid gold.
    searchMatchActiveBackground: hex(scales.gold.fill),
    searchMatchActiveForeground: hex(scales.gold.onFill),
    sidebar: hex(neutral.sidebar),
    sidebarForeground: primary,
    sidebarMutedForeground: secondary,
    sidebarControlSurface: input,
    sidebarRowHover: widget,
    // The open thread and a multi-selected one can be on screen together.
    sidebarRowActive: input,
    sidebarRowSelected: hex(scales.gold.subtle),
    sidebarBorder: hex(neutral.hairline),
    terminalBackground: hex(neutral.terminal),
    terminalForeground: primary,
    terminalCursor: hex(cursor),
    terminalSelection: hex(terminalSelection),
    terminalScrollbar: hex(neutral.hairline),
    terminalScrollbarHover: hex(neutral.divider),
  };
};

interface SyntaxStyle { readonly color: string; readonly font_weight?: 700 }

// Highlights token types. A subtype that is not listed, such as `keyword.import`, takes its
// parent's colour.
export const t3codeSyntax = (scheme: ColourScheme): Record<string, SyntaxStyle> => {
  const { neutral, accents, syntax, comment } = buildSchemePalette(scheme);
  const colours = {
    foreground: neutral.textPrimary,
    comment,
    string: syntax.string,
    'string.escape': syntax.escape,
    number: syntax.number,
    boolean: syntax.constant,
    constant: syntax.constant,
    keyword: syntax.keyword,
    operator: syntax.operator,
    function: syntax.function,
    type: syntax.type,
    namespace: syntax.type,
    variable: syntax.variable,
    'variable.special': syntax.keyword,
    property: syntax.variable,
    punctuation: neutral.textSecondary,
    tag: syntax.variable,
    attribute: syntax.number,
    title: accents.coral,
    emphasis: accents.violet,
    link_text: accents.blue,
    link_uri: accents.teal,
    'text.literal': accents.green,
    'diff.plus': accents.green,
    'diff.minus': accents.coral,
  };
  return {
    ...Object.fromEntries(Object.entries(colours).map(([type, colour]) => [type, { color: hex(colour) }])),
    'emphasis.strong': { color: hex(accents.copper), font_weight: 700 },
  };
};

const SELECTOR: Record<ColourScheme, string> = { dark: ':root.dark', light: ':root:not(.dark)' };

// Success and info have no colour role, so they are set on the variables T3 Code reads.
const statusCss = (scheme: ColourScheme): string => {
  const { statuses } = buildSchemePalette(scheme);
  return [
    `${SELECTOR[scheme]} {`,
    `  --success: ${hex(statuses.success.solid)};`,
    `  --success-foreground: ${hex(statuses.success.text)};`,
    `  --info: ${hex(statuses.info.solid)};`,
    `  --info-foreground: ${hex(statuses.info.text)};`,
    `  --aion-diff-added: ${hex(t3codeDiffMark[scheme].added)};`,
    `  --aion-diff-removed: ${hex(t3codeDiffMark[scheme].removed)};`,
    '}',
  ].join('\n');
};

// The primary colour is text, button and switch at once. On Light each needs its own gold.
export const t3codeLightButton = (): Record<'fill' | 'hover' | 'onFill', string> => {
  const { neutral, scales: { gold } } = buildSchemePalette('light');
  return {
    fill: hex(gold.fill), hover: hex(compositeEmitted(neutral.editor, 0.2, gold.fill)), onFill: hex(gold.onFill),
  };
};

const lightAccentCss = (): string => {
  const { gold } = buildSchemePalette('light').scales;
  const { fill, hover, onFill } = t3codeLightButton();
  return [
    `${SELECTOR.light} .bg-primary.text-primary-foreground {`,
    `  --primary: ${fill};`,
    `  --primary-foreground: ${onFill};`,
    '}',
    '',
    `${SELECTOR.light} .bg-message-action {`,
    `  --message-action: ${fill};`,
    `  --message-action-hover: ${hover};`,
    `  --message-action-foreground: ${onFill};`,
    '}',
    '',
    `${SELECTOR.light} :is([data-slot="checkbox"], [data-slot="radio"], [data-slot="switch"]) {`,
    `  --primary: ${hex(gold.line)};`,
    '}',
  ].join('\n');
};

export const t3codeCss = (): string => [
  statusCss('dark'),
  statusCss('light'),
  lightAccentCss(),
  // Someone who picked the blue and orange diff colours keeps them.
  [
    ':root:not([data-diff-color-scheme="blue-orange"]) {',
    '  --diff-addition-foreground: var(--success-foreground);',
    '  --diff-deletion-foreground: var(--error-foreground);',
    '  --diffs-addition-color-override: var(--aion-diff-added);',
    '  --diffs-deletion-color-override: var(--aion-diff-removed);',
    '}',
  ].join('\n'),
  // T3 Code writes white on the error colour, which is 2.7:1 on the dark coral.
  '[data-slot="button"].bg-destructive {\n  color: var(--primary-foreground);\n}',
].join('\n\n');

export const t3codeTheme = () => ({
  version: 1,
  id: 'aion',
  name: 'Aion',
  appearance: 'dark',
  colors: t3codeColors('dark'),
  variants: { light: t3codeColors('light') },
  syntax: { dark: t3codeSyntax('dark'), light: t3codeSyntax('light') },
  css: t3codeCss(),
});

const SIDEBAR = ['sidebar', 'sidebarRowHover', 'sidebarRowActive', 'sidebarRowSelected'];
const CONTENT = ['canvas', 'surface', 'surfaceRaised', 'surfaceOverlay', 'accentSurface'];

const TEXT: readonly [string, readonly string[]][] = [
  ['text', [...CONTENT, 'muted']],
  ['textMuted', CONTENT],
  ['mutedForeground', [...CONTENT, 'muted']],
  ['secondaryLabel', [...CONTENT, ...SIDEBAR]],
  ['placeholder', ['canvas', 'surfaceRaised']],
  ['toolbarForeground', ['toolbar']],
  ['toolbarControlForeground', ['toolbarControl', 'toolbarControlHover']],
  ['secondaryForeground', ['secondary']],
  ['accentSurfaceForeground', ['accentSurface']],
  ['accentForeground', ['accent']],
  ['messageForeground', ['messageSurface']],
  ['messageActionForeground', ['messageAction', 'messageActionHover']],
  // The action, error, warning and update colours are also written as text.
  ['messageAction', CONTENT],
  ['error', CONTENT],
  ['errorForeground', [...CONTENT, ...SIDEBAR, 'errorSurface']],
  ['warning', [...CONTENT, ...SIDEBAR]],
  ['warningForeground', [...CONTENT, ...SIDEBAR, 'warningSurface']],
  ['updateForeground', [...CONTENT, 'updateSurface']],
  ['codeForeground', ['codeBackground']],
  ['searchMatchForeground', ['searchMatchBackground']],
  ['searchMatchActiveForeground', ['searchMatchActiveBackground']],
  ['sidebarForeground', [...SIDEBAR, 'sidebarControlSurface']],
  ['sidebarMutedForeground', SIDEBAR],
  ['terminalForeground', ['terminalBackground', 'terminalSelection']],
];

const EDGES: readonly [string, readonly string[]][] = [
  ['input', ['canvas', 'surface', 'surfaceOverlay']],
  ['toolbarBorder', ['canvas', 'surfaceRaised', 'toolbarControl']],
  ['focus', ['canvas', 'surfaceRaised', 'sidebar', 'sidebarRowActive']],
  ['iconMuted', [...CONTENT, ...SIDEBAR]],
  ['terminalCursor', ['terminalBackground']],
];

export const t3codePairs = (scheme: ColourScheme): Pair[] => {
  const colours = t3codeColors(scheme);
  return [
    ...TEXT.flatMap(([role, surfaces]) => text(colours, [role], surfaces)),
    ...EDGES.flatMap(([role, surfaces]) => edge(colours, [role], surfaces)),
  ];
};
