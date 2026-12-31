import { readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
import {
  ACCENTS, ANSI_ORDER, CONTRAST_FLOOR, MEANING_PAIR_GAP, NON_TEXT_FLOOR, accentScale, ansi,
  buildLightPalette, compositeEmitted,
  contrastEmitted, decoration, diff, diffWash, distanceEmitted, findMatch, hex, hexAlpha, hexToOklch, lightAnsi,
  lightDecoration, lightDiff, lightEditorNeutral, lightPalette, lightSecondaryDecoration,
  lightTerminalSelection, LIGHT_SHIPPED, SHIPPED, neutral, overlay, readingForegrounds, readingStates,
  secondaryDecoration, statusLight,
} from '@sltsh/aion-tokens';
import type { Oklch, StackLayer } from '@sltsh/aion-tokens';
import { lightTheme, theme } from '../src/theme.js';
import { UNUSED_OPACITY, buildColors, colors } from '../src/colors.js';
import { semanticTokenColors, tokenColors } from '../src/tokens.js';

const built = theme();
const opaque = (value: string): boolean => value.length === 7;

// The committed themes/aion.json is the snapshot. A palette change shows up as a JSON diff.
test('the committed theme file matches the generated theme', () => {
  const onDisk = JSON.parse(readFileSync(new URL('../themes/aion.json', import.meta.url), 'utf8'));
  expect(onDisk).toEqual(JSON.parse(JSON.stringify(built)));
});

const lightBuilt = lightTheme();

test('the committed light theme matches the generated light theme', () => {
  const onDisk = JSON.parse(readFileSync(new URL('../themes/aion-light.json', import.meta.url), 'utf8'));
  expect(onDisk).toEqual(JSON.parse(JSON.stringify(lightBuilt)));
});

// Dark leaves both gutter keys to VS Code's diff-derived default, and adding them there would
// change the Dark theme. Light sets them so the line number reads on the coverage cell.
const LIGHT_ONLY_KEYS = ['testing.coveredGutterBackground', 'testing.uncoveredGutterBackground'];

test('the light theme keeps the dark theme structure', () => {
  expect(lightBuilt.name).toBe('Aion Light');
  expect(lightBuilt.type).toBe('light');
  expect(Object.keys(lightBuilt.colors).filter((key) => !LIGHT_ONLY_KEYS.includes(key)).sort())
    .toEqual(Object.keys(built.colors).sort());
  expect(Object.keys(lightBuilt.colors).filter((key) => LIGHT_ONLY_KEYS.includes(key)).sort())
    .toEqual([...LIGHT_ONLY_KEYS].sort());
  expect(lightBuilt.tokenColors.map((rule) => [rule.name, rule.scope])).toEqual(
    built.tokenColors.map((rule) => [rule.name, rule.scope]),
  );
  expect(Object.keys(lightBuilt.semanticTokenColors).sort()).toEqual(
    Object.keys(built.semanticTokenColors).sort(),
  );
});

// VS Code reads the banner from the manifest rather than from the theme file, so a
// palette change reaches every surface except this one.
test('the Marketplace banner is the editor surface', () => {
  const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  expect(manifest.galleryBanner.color).toBe(colors['editor.background']);
  expect(manifest.galleryBanner.theme).toBe('dark');
});

test('the theme covers the surface VS Code asks for', () => {
  expect(Object.keys(built.colors).length).toBeGreaterThanOrEqual(300);
  expect(built.tokenColors.length).toBeGreaterThanOrEqual(40);
  expect(built.semanticHighlighting).toBe(true);
  expect(built.type).toBe('dark');
});

test('every colour value is a hex string', () => {
  for (const [key, value] of Object.entries(built.colors)) {
    expect(value, key).toMatch(/^#[0-9a-f]{6}([0-9a-f]{2})?$/);
  }
  for (const [key, value] of Object.entries(semanticTokenColors)) {
    expect(value, key).toMatch(/^#[0-9a-f]{6}$/);
  }
});

test('the sidebar is raised above the editor', () => {
  const lightness = (value: string): number => hexToOklch(value)[0];
  expect(lightness(colors['editor.background']!)).toBeLessThan(lightness(colors['sideBar.background']!));
  expect(lightness(colors['editor.background']!)).toBeLessThan(lightness(colors['panel.background']!));
  expect(lightness(colors['panel.background']!)).toBeLessThan(lightness(colors['sideBar.background']!));
  expect(colors['tab.activeBackground']).toBe(colors['editor.background']);
  expect(colors['terminal.background']).toBe(colors['panel.background']);
});

test('the integrated terminal ships the sixteen ANSI slots unchanged', () => {
  const key = (slot: string): string =>
    `terminal.ansi${slot.charAt(0).toUpperCase()}${slot.slice(1)}`.replace('ansiBright', 'ansiBright');
  for (const slot of ANSI_ORDER) {
    expect(colors[key(slot)], slot).toBe(hex(ansi[slot]));
  }
});

test('the light integrated terminal uses its light ANSI palette on both light surfaces', () => {
  for (const slot of ANSI_ORDER) {
    const value = lightBuilt.colors[`terminal.ansi${slot.charAt(0).toUpperCase()}${slot.slice(1)}`]!;
    expect(value, slot).toBe(hex(lightAnsi[slot]));
    const panelRatio = contrastEmitted(hexToOklch(value), lightEditorNeutral.terminal);
    const selectionRatio = contrastEmitted(hexToOklch(value), lightTerminalSelection);
    expect(panelRatio, `${slot} on light panel`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
    expect(selectionRatio, `${slot} on light terminal selection`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
  }
});

test('the light minimap slider stays visible and strengthens across interaction states', () => {
  const background = hexToOklch(lightBuilt.colors['minimap.background']!);
  const states = [
    ['minimapSlider.background', 0.28],
    ['minimapSlider.hoverBackground', 0.42],
    ['minimapSlider.activeBackground', 0.56],
  ] as const;
  let previous = 1;
  const ratios: number[] = [];

  for (const [key, alpha] of states) {
    const value = lightBuilt.colors[key]!;
    expect(value).toBe(hexAlpha(lightEditorNeutral.border, alpha));
    const composited = compositeEmitted(
      hexToOklch(value.slice(0, 7)),
      parseInt(value.slice(7), 16) / 255,
      background,
    );
    const ratio = contrastEmitted(composited, background);
    expect(ratio, `${key} = ${ratio.toFixed(2)}`).toBeGreaterThan(previous);
    ratios.push(ratio);
    previous = ratio;
  }

  expect(ratios[0]!).toBeGreaterThan(1.3);
  expect(previous).toBeGreaterThan(1.9);
});

// A scroll bar sits over the editor and over the sidebar, and the sidebar is the lighter
// of the two light surfaces it can land on in a list. Measure it on both.
test('the light scroll bars stay visible and strengthen on every surface they occupy', () => {
  for (const prefix of ['scrollbarSlider', 'notebookScrollbarSlider']) {
    for (const surface of ['editor.background', 'sideBar.background']) {
      const background = hexToOklch(lightBuilt.colors[surface]!);
      let previous = 1;
      for (const [state, alpha] of [['background', 0.28], ['hoverBackground', 0.42], ['activeBackground', 0.56]] as const) {
        const key = `${prefix}.${state}`;
        const value = lightBuilt.colors[key]!;
        expect(value).toBe(hexAlpha(lightEditorNeutral.border, alpha));
        const composited = compositeEmitted(
          hexToOklch(value.slice(0, 7)),
          parseInt(value.slice(7), 16) / 255,
          background,
        );
        const ratio = contrastEmitted(composited, background);
        expect(ratio, `${key} on ${surface} = ${ratio.toFixed(2)}`).toBeGreaterThan(Math.max(previous, 1.3));
        previous = ratio;
      }
    }
  }
});

// Marks beside the text carry no glyph, so they answer to visibility and not to the reading
// floor. The pattern finds the keys, so a new mark cannot be left out.
const QUIET_MARKS: Readonly<Record<string, number>> = {
  'editorOverviewRuler.wordHighlightForeground': 2.4,
  'editorOverviewRuler.rangeHighlightForeground': 1.5,
  'editorOverviewRuler.selectionHighlightForeground': 1.5,
  'minimap.selectionHighlight': 1.5,
  'minimap.selectionOccurrenceHighlight': 1.35,
};

test.each([['Aion', built.colors], ['Aion Light', lightBuilt.colors]] as const)(
  'the marks on the scroll bar and the minimap can be seen in %s', (_name, themeColors) => {
    const background = hexToOklch(themeColors['editor.background']!);
    const marks = Object.keys(themeColors).filter((key) =>
      /OverviewRuler\.\w+Foreground$|OverViewRuler$|^diffEditorOverview\.|^minimap\.\w+Highlight$/.test(key));
    expect(marks.length).toBeGreaterThanOrEqual(22);
    for (const key of Object.keys(QUIET_MARKS)) expect(marks).toContain(key);
    for (const key of marks) {
      const value = themeColors[key]!;
      const alpha = value.length === 9 ? parseInt(value.slice(7), 16) / 255 : 1;
      const ratio = contrastEmitted(compositeEmitted(hexToOklch(value.slice(0, 7)), alpha, background), background);
      expect(ratio, `${key} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(QUIET_MARKS[key] ?? 3);
    }
  });

test('light inline git blame uses the secondary reading role', () => {
  const key = 'git.blame.editorDecorationForeground';
  const value = lightBuilt.colors[key]!;
  const background = hexToOklch(lightBuilt.colors['editor.background']!);
  const blameRatio = contrastEmitted(hexToOklch(value), background);
  const dimRatio = contrastEmitted(
    hexToOklch(lightBuilt.colors['editorCodeLens.foreground']!),
    background,
  );

  expect(value).toBe(hex(lightEditorNeutral.textSecondary));
  expect(blameRatio).toBeGreaterThan(dimRatio);
  expect(blameRatio).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
});

test('the light terminal keeps slot 0 as a foreground-only guarantee', () => {
  const black = hexToOklch(lightBuilt.colors['terminal.ansiBlack']!);
  expect(contrastEmitted(black, lightEditorNeutral.terminal)).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
  expect(contrastEmitted(black, lightTerminalSelection)).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
  for (const slot of ['white', 'brightWhite'] as const) {
    const foreground = hexToOklch(lightBuilt.colors[`terminal.ansi${slot.charAt(0).toUpperCase()}${slot.slice(1)}`]!);
    expect(contrastEmitted(foreground, black), `${slot} on light slot 0`).toBeLessThan(CONTRAST_FLOOR);
  }
});

test('the light status mappings use the measured status roles', () => {
  expect(lightBuilt.colors['editorError.foreground']).toBe(hex(statusLight.error.text));
  expect(lightBuilt.colors['statusBarItem.errorBackground']).toBe(hex(statusLight.error.solid));
  expect(lightBuilt.colors['statusBarItem.errorForeground']).toBe(hex(statusLight.error.onSolid));
  expect(lightBuilt.colors['inputValidation.errorBackground']).toBe(hex(statusLight.error.subtle));
  expect(lightBuilt.colors['inputValidation.errorBorder']).toBe(hex(statusLight.error.border));
  expect(statusLight.success.solid[0] - statusLight.error.solid[0]).toBeGreaterThanOrEqual(MEANING_PAIR_GAP);
});

test('light draws lines, fills and text in the three values of a split accent', () => {
  const { gold, copper, teal } = lightPalette.scales;
  for (const [key, colour] of [
    ['focusBorder', gold.line], ['tab.activeBorderTop', gold.line], ['editorCursor.foreground', gold.line],
    ['button.background', gold.fill], ['button.foreground', gold.onFill], ['badge.background', gold.fill],
    ['editorBracketHighlight.foreground1', gold.solid], ['menu.selectionForeground', gold.solid],
    ['editorOverviewRuler.warningForeground', copper.line], ['statusBarItem.warningBackground', copper.fill],
    ['statusBarItem.warningForeground', copper.onFill],
    ['gitDecoration.modifiedResourceForeground', copper.solid],
    ['symbolIcon.operatorForeground', teal.line], ['gitDecoration.untrackedResourceForeground', teal.solid],
  ] as const) expect(lightBuilt.colors[key], key).toBe(hex(colour));
});

test('light substitution preserves roles when dark literals collide', () => {
  expect(lightBuilt.colors['terminal.selectionBackground']).toBe(hex(lightTerminalSelection));
  expect(lightBuilt.colors['inputValidation.infoBackground']).toBe(hex(lightPalette.scales.blue.subtle));
  expect(lightBuilt.colors['merge.incomingContentBackground']).toBe(hex(lightPalette.scales.blue.subtle));
  expect(lightBuilt.colors['terminal.selectionBackground']).not.toBe(
    lightBuilt.colors['inputValidation.infoBackground'],
  );
  expect(lightBuilt.colors['terminal.inactiveSelectionBackground']).toBe(
    hexAlpha(lightTerminalSelection, 0.5),
  );
  expect(lightBuilt.colors['editorIndentGuide.background1']).toBe(hex(lightEditorNeutral.hover));
  expect(lightBuilt.colors['editorWhitespace.foreground']).toBe(hex(lightEditorNeutral.hairline));
  expect(lightBuilt.colors['editor.selectionBackground']).toBe(
    hexAlpha(lightPalette.overlay.selection.color, lightPalette.overlay.selection.alpha),
  );
  expect(lightBuilt.colors['editor.lineHighlightBackground']).toBe(
    hexAlpha(lightPalette.overlay.lineHighlight.color, lightPalette.overlay.lineHighlight.alpha),
  );
  expect(lightBuilt.colors['diffEditor.insertedLineBackground']).toBe(
    hexAlpha(lightPalette.diffWash.addedLine.color, lightPalette.diffWash.addedLine.alpha),
  );
  expect(lightBuilt.colors['diffEditor.removedTextBackground']).toBe(
    hexAlpha(lightPalette.diffWash.removedWord.color, lightPalette.diffWash.removedWord.alpha),
  );
});

test('light diff gutter strips keep inactive line numbers above the non-text floor', () => {
  const pairs = [
    ['diffEditorGutter.insertedLineBackground', 'addedStrip'],
    ['diffEditorGutter.removedLineBackground', 'removedStrip'],
  ] as const;
  const foreground = hexToOklch(lightBuilt.colors['editorLineNumber.foreground']!);
  for (const [key, side] of pairs) {
    expect(lightBuilt.colors[key]).toBe(hex(lightDiff[side]));
    const ratio = contrastEmitted(foreground, hexToOklch(lightBuilt.colors[key]!));
    expect(ratio, `${key} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
  }
});

// VS Code draws these as icons or bars, so they owe the non-text floor.
const ICON_FOREGROUNDS = new Set([
  'activityBar.foreground', 'checkbox.foreground', 'settings.checkboxForeground',
  'welcomePage.progress.foreground',
]);

test('light automatically paired foregrounds clear the floor on their own backgrounds', () => {
  const pairs = Object.keys(lightBuilt.colors)
    .filter((key) => key.endsWith('oreground'))
    .map((key) => [key, key.replace(/[fF]oreground$/, (m) => (m === 'Foreground' ? 'Background' : 'background'))] as const)
    .filter(([, background]) => lightBuilt.colors[background] !== undefined);
  expect(pairs.length).toBeGreaterThan(15);
  for (const [foreground, background] of pairs) {
    const front = lightBuilt.colors[foreground]!;
    const back = lightBuilt.colors[background]!;
    if (front.length !== 7 || back.length !== 7) continue;
    const ratio = contrastEmitted(hexToOklch(front), hexToOklch(back));
    expect(ratio, `${foreground} on ${background} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(
      ICON_FOREGROUNDS.has(foreground) ? NON_TEXT_FLOOR : CONTRAST_FLOOR);
  }
});

test('opaque foreground keys clear the floor on the surface they sit on', () => {
  const pairs: [string, string][] = [
    ['editor.foreground', 'editor.background'],
    ['editorLineNumber.activeForeground', 'editor.background'],
    ['sideBar.foreground', 'sideBar.background'],
    ['sideBarSectionHeader.foreground', 'sideBarSectionHeader.background'],
    ['statusBar.foreground', 'statusBar.background'],
    ['titleBar.activeForeground', 'titleBar.activeBackground'],
    ['tab.activeForeground', 'tab.activeBackground'],
    ['tab.inactiveForeground', 'tab.inactiveBackground'],
    ['terminal.foreground', 'terminal.background'],
    ['panelTitle.activeForeground', 'panel.background'],
    ['list.activeSelectionForeground', 'list.activeSelectionBackground'],
    ['list.hoverForeground', 'list.hoverBackground'],
    ['quickInput.foreground', 'quickInput.background'],
    ['quickInputList.focusForeground', 'quickInputList.focusBackground'],
    ['menu.foreground', 'menu.background'],
    ['menu.selectionForeground', 'menu.selectionBackground'],
    ['input.foreground', 'input.background'],
    ['dropdown.foreground', 'dropdown.background'],
    ['button.foreground', 'button.background'],
    ['button.secondaryForeground', 'button.secondaryBackground'],
    ['badge.foreground', 'badge.background'],
    ['activityBarBadge.foreground', 'activityBarBadge.background'],
    ['notifications.foreground', 'notifications.background'],
    ['editorSuggestWidget.foreground', 'editorSuggestWidget.background'],
    ['editorSuggestWidget.selectedForeground', 'editorSuggestWidget.selectedBackground'],
    ['editorHoverWidget.foreground', 'editorHoverWidget.background'],
    ['peekViewResult.fileForeground', 'peekViewResult.background'],
    ['statusBarItem.remoteForeground', 'statusBarItem.remoteBackground'],
    ['statusBarItem.remoteHoverForeground', 'statusBarItem.remoteHoverBackground'],
    ['extensionBadge.remoteForeground', 'extensionBadge.remoteBackground'],
    ['statusBarItem.errorForeground', 'statusBarItem.errorBackground'],
    ['statusBarItem.warningForeground', 'statusBarItem.warningBackground'],
    ['statusBar.debuggingForeground', 'statusBar.debuggingBackground'],
    ['extensionButton.prominentForeground', 'extensionButton.prominentBackground'],
    ['debugView.exceptionLabelForeground', 'debugView.exceptionLabelBackground'],
  ];
  for (const [fg, bg] of pairs) {
    const front = colors[fg];
    const back = colors[bg];
    expect(front, fg).toBeDefined();
    expect(back, bg).toBeDefined();
    if (!opaque(front!) || !opaque(back!)) continue;
    const ratio = contrastEmitted(hexToOklch(front!), hexToOklch(back!));
    expect(ratio, `${fg} on ${bg} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
  }
});

// Any key named X.foreground that has a matching X.background is a real text pairing.
// Pairing them automatically is what caught dimmed text sitting below the floor.
test('every automatically paired foreground clears the floor on its own background', () => {
  const pairs = Object.keys(colors)
    .filter((key) => key.endsWith('oreground'))
    .map((key) => [key, key.replace(/[fF]oreground$/, (m) => (m === 'Foreground' ? 'Background' : 'background'))] as const)
    .filter(([, bg]) => colors[bg] !== undefined);
  expect(pairs.length).toBeGreaterThan(15);
  for (const [fg, bg] of pairs) {
    if (!opaque(colors[fg]!) || !opaque(colors[bg]!)) continue;
    const ratio = contrastEmitted(hexToOklch(colors[fg]!), hexToOklch(colors[bg]!));
    expect(ratio, `${fg} on ${bg} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
  }
});

test('dimmed chrome text clears the floor on the chrome it sits on', () => {
  const pairs: [string, string][] = [
    ['descriptionForeground', 'editorWidget.background'],
    ['disabledForeground', 'editorWidget.background'],
    ['sideBarTitle.foreground', 'sideBar.background'],
    ['activityBar.inactiveForeground', 'activityBar.background'],
    ['activityBarTop.inactiveForeground', 'activityBar.background'],
    ['breadcrumb.foreground', 'breadcrumb.background'],
    ['panelTitle.inactiveForeground', 'panel.background'],
    ['titleBar.inactiveForeground', 'titleBar.inactiveBackground'],
    ['tab.inactiveForeground', 'tab.inactiveBackground'],
    ['tab.unfocusedInactiveForeground', 'tab.unfocusedInactiveBackground'],
    
    ['editorCodeLens.foreground', 'editor.background'],
    ['list.deemphasizedForeground', 'sideBar.background'],
    ['peekViewTitleDescription.foreground', 'peekViewTitle.background'],
    ['editorSuggestWidgetStatus.foreground', 'editorSuggestWidget.background'],
    ['debugConsole.sourceForeground', 'panel.background'],
    ['search.resultsInfoForeground', 'sideBar.background'],
    ['gitDecoration.ignoredResourceForeground', 'sideBar.background'],
    ['statusBar.noFolderForeground', 'statusBar.noFolderBackground'],
    ['editorGhostText.foreground', 'editor.background'],
    ['diffEditor.unchangedRegionForeground', 'diffEditor.unchangedRegionBackground'],
  ];
  for (const [fg, bg] of pairs) {
    expect(colors[fg], fg).toBeDefined();
    expect(colors[bg], bg).toBeDefined();
    const ratio = contrastEmitted(hexToOklch(colors[fg]!), hexToOklch(colors[bg]!));
    expect(ratio, `${fg} on ${bg} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
  }
});

test('focus and structural borders clear the non-text floor', () => {
  const pairs: [string, string][] = [
    ['focusBorder', 'editor.background'],
    ['activityBar.activeBorder', 'activityBar.background'],
    ['tab.activeBorderTop', 'editorGroupHeader.tabsBackground'],
    ['panelTitle.activeBorder', 'panel.background'],
    ['editorCursor.foreground', 'editor.background'],
    ['progressBar.background', 'editor.background'],
  ];
  for (const [border, surface] of pairs) {
    const ratio = contrastEmitted(hexToOklch(colors[border]!), hexToOklch(colors[surface]!));
    expect(ratio, `${border} on ${surface} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
  }
});

test('no token rule uses italic', () => {
  for (const rule of tokenColors) {
    expect(rule.settings.fontStyle ?? '', rule.name).not.toContain('italic');
  }
});

test('bracket pairs cycle gold, teal and violet', () => {
  expect(colors['editorBracketHighlight.foreground1']).toBe(colors['editorBracketHighlight.foreground4']);
  expect(colors['editorBracketHighlight.foreground2']).toBe(colors['editorBracketHighlight.foreground5']);
  expect(colors['editorBracketHighlight.foreground3']).toBe(colors['editorBracketHighlight.foreground6']);
});

test('secondary interface accents are blue and teal stays out of them', () => {
  const { border, solid } = accentScale('blue');
  expect(colors['textBlockQuote.border']).toBe(hex(border));
  for (const key of ['statusBarItem.remoteBackground', 'statusBarItem.remoteHoverBackground',
    'extensionBadge.remoteBackground', 'extensionIcon.verifiedForeground']) {
    expect(colors[key], key).toBe(hex(solid));
  }
});

test('the six language overrides are present', () => {
  const names = tokenColors.map((r) => r.name).join(' ');
  for (const language of ['Markdown', 'JSON', 'YAML', 'HTML', 'CSS', 'JSX']) {
    expect(names, language).toContain(language);
  }
});

// Every key whose value carries an alpha byte, and the opaque key it is painted over.
// The old suite skipped these, which is how a comment at 2.12:1 on a find match shipped.
// A new alpha key with no entry here fails the classification test below.
const OVER: Record<string, { under: string; reads: 'code' | 'terminal' | 'uiText' | 'none' }> = {
  'editor.findRangeHighlightBackground': { under: 'editor.background', reads: 'code' },
  'editor.focusedStackFrameHighlightBackground': { under: 'editor.background', reads: 'code' },
  'editor.hoverHighlightBackground': { under: 'editor.background', reads: 'code' },
  'editor.inactiveSelectionBackground': { under: 'editor.background', reads: 'code' },
  'editor.foldBackground': { under: 'editor.background', reads: 'code' },
  'editor.lineHighlightBackground': { under: 'editor.background', reads: 'code' },
  'editor.rangeHighlightBackground': { under: 'editor.background', reads: 'code' },
  'editor.selectionBackground': { under: 'editor.background', reads: 'code' },
  // A diff wash paints over the selection rather than under it, so the worst case is not
  // the editor background. `readingStates` measures the real stack; this entry names the
  // opaque key the wash is guaranteed against on its own.
  'diffEditor.insertedLineBackground': { under: 'editor.background', reads: 'code' },
  'diffEditor.removedLineBackground': { under: 'editor.background', reads: 'code' },
  'diffEditor.insertedTextBackground': { under: 'editor.background', reads: 'code' },
  'diffEditor.removedTextBackground': { under: 'editor.background', reads: 'code' },
  'editor.selectionHighlightBackground': { under: 'editor.background', reads: 'code' },
  'editor.stackFrameHighlightBackground': { under: 'editor.background', reads: 'code' },
  'editor.symbolHighlightBackground': { under: 'editor.background', reads: 'code' },
  'editor.wordHighlightBackground': { under: 'editor.background', reads: 'code' },
  'editor.wordHighlightStrongBackground': { under: 'editor.background', reads: 'code' },
  'editorBracketMatch.background': { under: 'editor.background', reads: 'code' },
  'editorCommentsWidget.rangeBackground': { under: 'editor.background', reads: 'code' },
  'editorCommentsWidget.rangeActiveBackground': { under: 'editor.background', reads: 'code' },
  'diffEditor.unchangedCodeBackground': { under: 'editor.background', reads: 'code' },
  'merge.currentHeaderBackground': { under: 'editor.background', reads: 'code' },
  'merge.incomingHeaderBackground': { under: 'editor.background', reads: 'code' },
  'merge.commonHeaderBackground': { under: 'editor.background', reads: 'code' },
  'mergeEditor.change.background': { under: 'editor.background', reads: 'code' },
  'mergeEditor.change.word.background': { under: 'editor.background', reads: 'code' },
  'notebook.symbolHighlightBackground': { under: 'notebook.editorBackground', reads: 'code' },
  'notebook.cellHoverBackground': { under: 'notebook.cellEditorBackground', reads: 'code' },
  'notebook.focusedCellBackground': { under: 'notebook.cellEditorBackground', reads: 'code' },
  'peekViewEditor.matchHighlightBackground': { under: 'peekViewEditor.background', reads: 'code' },
  'peekViewResult.matchHighlightBackground': { under: 'peekViewResult.background', reads: 'code' },
  'searchEditor.findMatchBackground': { under: 'editor.background', reads: 'code' },
  'editor.linkedEditingBackground': { under: 'editor.background', reads: 'code' },
  'editor.snippetTabstopHighlightBackground': { under: 'editor.background', reads: 'code' },
  'mergeEditor.changeBase.background': { under: 'editor.background', reads: 'code' },
  'mergeEditor.changeBase.word.background': { under: 'editor.background', reads: 'code' },
  'testing.coveredBackground': { under: 'editor.background', reads: 'code' },
  'testing.uncoveredBackground': { under: 'editor.background', reads: 'code' },
  'terminal.inactiveSelectionBackground': { under: 'terminal.background', reads: 'terminal' },
  'terminal.findMatchBackground': { under: 'terminal.background', reads: 'terminal' },
  'terminal.findMatchHighlightBackground': { under: 'terminal.background', reads: 'terminal' },
  'list.filterMatchBackground': { under: 'list.focusBackground', reads: 'uiText' },
  'settings.focusedRowBackground': { under: 'editor.background', reads: 'uiText' },
  'settings.rowHoverBackground': { under: 'editor.background', reads: 'uiText' },
  'keybindingTable.rowsBackground': { under: 'keybindingTable.headerBackground', reads: 'uiText' },
  'tree.tableOddRowsBackground': { under: 'sideBar.background', reads: 'uiText' },
  'selection.background': { under: 'input.background', reads: 'uiText' },
  // Only the command itself lands on it; its own test below measures every surface it stands on.
  'chat.slashCommandBackground': { under: 'input.background', reads: 'uiText' },
  'editor.findMatchHighlightBackground': { under: 'editor.background', reads: 'code' },
  // Nothing is ever drawn on top of these: rulers, sliders, shadows and drop targets sit
  // beside the text or behind it, never under a glyph. A key that scales the glyph itself
  // is not in this table at all; see the unused-code tests below.
  'button.separator': { under: 'button.background', reads: 'none' },
  'extensionButton.separator': { under: 'extensionButton.background', reads: 'none' },
  'diffEditorOverview.insertedForeground': { under: 'editor.background', reads: 'none' },
  'diffEditorOverview.removedForeground': { under: 'editor.background', reads: 'none' },
  'editorOverviewRuler.addedForeground': { under: 'editor.background', reads: 'none' },
  'editorOverviewRuler.deletedForeground': { under: 'editor.background', reads: 'none' },
  'editorOverviewRuler.findMatchForeground': { under: 'editor.background', reads: 'none' },
  'editorOverviewRuler.modifiedForeground': { under: 'editor.background', reads: 'none' },
  'editorOverviewRuler.rangeHighlightForeground': { under: 'editor.background', reads: 'none' },
  'editorOverviewRuler.selectionHighlightForeground': { under: 'editor.background', reads: 'none' },
  'editorOverviewRuler.wordHighlightForeground': { under: 'editor.background', reads: 'none' },
  'editorOverviewRuler.wordHighlightStrongForeground': { under: 'editor.background', reads: 'none' },
  // The minimap draws one or two pixels per character rather than a glyph a reader reads.
  'minimap.foregroundOpacity': { under: 'minimap.background', reads: 'none' },
  'minimap.findMatchHighlight': { under: 'minimap.background', reads: 'none' },
  'minimap.selectionHighlight': { under: 'minimap.background', reads: 'none' },
  'minimap.selectionOccurrenceHighlight': { under: 'minimap.background', reads: 'none' },
  'minimapSlider.background': { under: 'minimap.background', reads: 'none' },
  'minimapSlider.hoverBackground': { under: 'minimap.background', reads: 'none' },
  'minimapSlider.activeBackground': { under: 'minimap.background', reads: 'none' },
  'mergeEditor.conflict.handled.minimapOverViewRuler': { under: 'editor.background', reads: 'none' },
  'mergeEditor.conflict.unhandled.minimapOverViewRuler': { under: 'editor.background', reads: 'none' },
  'scrollbar.shadow': { under: 'editor.background', reads: 'none' },
  'scrollbarSlider.background': { under: 'editor.background', reads: 'none' },
  'scrollbarSlider.hoverBackground': { under: 'editor.background', reads: 'none' },
  'scrollbarSlider.activeBackground': { under: 'editor.background', reads: 'none' },
  'notebookScrollbarSlider.background': { under: 'notebook.editorBackground', reads: 'none' },
  'notebookScrollbarSlider.hoverBackground': { under: 'notebook.editorBackground', reads: 'none' },
  'notebookScrollbarSlider.activeBackground': { under: 'notebook.editorBackground', reads: 'none' },
  'diffEditor.unchangedRegionShadow': { under: 'diffEditor.unchangedRegionBackground', reads: 'none' },
  'inlineEdit.gutterIndicator.background': { under: 'editor.background', reads: 'none' },
  'widget.shadow': { under: 'editor.background', reads: 'none' },
  'listFilterWidget.shadow': { under: 'editorWidget.background', reads: 'none' },
  'list.dropBackground': { under: 'sideBar.background', reads: 'none' },
  'sideBar.dropBackground': { under: 'sideBar.background', reads: 'none' },
  'editorGroup.dropBackground': { under: 'editor.background', reads: 'none' },
  'panelSection.dropBackground': { under: 'panel.background', reads: 'none' },
  'terminal.dropBackground': { under: 'terminal.background', reads: 'none' },
};

const DECORATION_KEYS = {
  'editor.selectionHighlightBackground': ['decoration', 'selectionHighlight'],
  'editor.inactiveSelectionBackground': ['decoration', 'inactiveSelection'],
  'editor.findRangeHighlightBackground': ['decoration', 'findRange'],
  'editor.rangeHighlightBackground': ['decoration', 'rangeHighlight'],
  'editor.foldBackground': ['decoration', 'fold'],
  'editor.hoverHighlightBackground': ['secondaryDecoration', 'hover'],
  'editor.symbolHighlightBackground': ['secondaryDecoration', 'symbol'],
  'editor.wordHighlightStrongBackground': ['secondaryDecoration', 'strongWord'],
  'editor.stackFrameHighlightBackground': ['secondaryDecoration', 'stackFrame'],
  'editor.focusedStackFrameHighlightBackground': ['secondaryDecoration', 'focusedStackFrame'],
  'editorBracketMatch.background': ['secondaryDecoration', 'bracketMatch'],
  'editorCommentsWidget.rangeBackground': ['secondaryDecoration', 'commentRange'],
  'editorCommentsWidget.rangeActiveBackground': ['secondaryDecoration', 'activeCommentRange'],
  'diffEditor.unchangedCodeBackground': ['secondaryDecoration', 'unchangedCode'],
  'merge.currentHeaderBackground': ['secondaryDecoration', 'mergeCurrentHeader'],
  'merge.incomingHeaderBackground': ['secondaryDecoration', 'mergeIncomingHeader'],
  'merge.commonHeaderBackground': ['secondaryDecoration', 'mergeCommonHeader'],
  'mergeEditor.change.background': ['secondaryDecoration', 'mergeChange'],
  'mergeEditor.change.word.background': ['secondaryDecoration', 'mergeChangeWord'],
  'searchEditor.findMatchBackground': ['secondaryDecoration', 'searchMatch'],
  'testing.coveredBackground': ['secondaryDecoration', 'covered'],
  'testing.uncoveredBackground': ['secondaryDecoration', 'uncovered'],
} as const;

const LAYER_KEYS: Record<StackLayer, string> = {
  lineHighlight: 'editor.lineHighlightBackground',
  selection: 'editor.selectionBackground',
  inactiveSelection: 'editor.inactiveSelectionBackground',
  wordHighlight: 'editor.wordHighlightBackground',
  findMatchOther: 'editor.findMatchHighlightBackground',
  addedLine: 'diffEditor.insertedLineBackground',
  addedWord: 'diffEditor.insertedTextBackground',
  removedLine: 'diffEditor.removedLineBackground',
  removedWord: 'diffEditor.removedTextBackground',
  selectionHighlight: 'editor.selectionHighlightBackground',
  findRange: 'editor.findRangeHighlightBackground',
  rangeHighlight: 'editor.rangeHighlightBackground',
  fold: 'editor.foldBackground',
  hover: 'editor.hoverHighlightBackground',
  symbol: 'editor.symbolHighlightBackground',
  strongWord: 'editor.wordHighlightStrongBackground',
  stackFrame: 'editor.stackFrameHighlightBackground',
  focusedStackFrame: 'editor.focusedStackFrameHighlightBackground',
  bracketMatch: 'editorBracketMatch.background',
  commentRange: 'editorCommentsWidget.rangeBackground',
  activeCommentRange: 'editorCommentsWidget.rangeActiveBackground',
  unchangedCode: 'diffEditor.unchangedCodeBackground',
  mergeCurrentHeader: 'merge.currentHeaderBackground',
  mergeIncomingHeader: 'merge.incomingHeaderBackground',
  mergeCommonHeader: 'merge.commonHeaderBackground',
  mergeChange: 'mergeEditor.change.background',
  mergeChangeWord: 'mergeEditor.change.word.background',
  searchMatch: 'searchEditor.findMatchBackground',
  covered: 'testing.coveredBackground',
  uncovered: 'testing.uncoveredBackground',
};

const NOT_A_TEXT_LAYER: Record<string, string> = {};

// Keys that paint the value of a modelled layer where that layer can stand, so the states
// measured for the layer hold for them as well.
const SAME_LAYER: Record<string, StackLayer> = {
  'editor.linkedEditingBackground': 'symbol',
  'editor.snippetTabstopHighlightBackground': 'symbol',
  'mergeEditor.changeBase.background': 'removedLine',
  'mergeEditor.changeBase.word.background': 'removedWord',
};

test('a key that borrows a modelled layer paints exactly its value, in both schemes', () => {
  for (const [key, layer] of Object.entries(SAME_LAYER)) {
    for (const themeColors of [built.colors, lightBuilt.colors]) {
      expect(themeColors[key], key).toBe(themeColors[LAYER_KEYS[layer]]);
    }
  }
});

test('every decoration key painted under code comes from the token maps, in both schemes', () => {
  for (const [key, [layer, name]] of Object.entries(DECORATION_KEYS)) {
    const dark = layer === 'decoration' ? decoration[name] : secondaryDecoration[name];
    const light = layer === 'decoration' ? lightDecoration[name] : lightSecondaryDecoration[name];
    expect(built.colors[key], key).toBe(hexAlpha(dark.color, dark.alpha));
    expect(lightBuilt.colors[key], key).toBe(hexAlpha(light.color, light.alpha));
  }
  const unclassified = Object.entries(OVER)
    .filter(([, value]) => value.reads === 'code' && value.under === 'editor.background')
    .map(([key]) => key)
    .filter((key) => !Object.values(LAYER_KEYS).includes(key) && !(key in NOT_A_TEXT_LAYER) && !(key in SAME_LAYER));
  expect(unclassified).toEqual([]);
});

test('the modelled layers are exactly the emitted editor text-layer keys', () => {
  const emitted = Object.entries(OVER)
    .filter(([, value]) => value.reads === 'code' && value.under === 'editor.background')
    .map(([key]) => key)
    .filter((key) => !(key in NOT_A_TEXT_LAYER) && !(key in SAME_LAYER));
  const mapped = Object.values(LAYER_KEYS);
  expect(new Set(mapped).size).toBe(mapped.length);
  expect(new Set(mapped)).toEqual(new Set(emitted));
});

test('custom light previews keep accent and neutral secondary decorations linked to their palette', () => {
  const palette = buildLightPalette({ accentChroma: 0.8, baseHue: 200 });
  const custom = buildColors(palette);
  for (const [key, name] of [
    ['editor.hoverHighlightBackground', 'hover'],
    ['mergeEditor.change.background', 'mergeChange'],
  ] as const) {
    const shipped = lightSecondaryDecoration[name];
    const linked = palette.secondaryDecoration[name];
    expect(custom[key], key).toBe(hexAlpha(linked.color, linked.alpha));
    expect(linked.alpha, key).toBe(shipped.alpha);
    expect(linked.color[2], key).toBeCloseTo(shipped.color[2], 6);
    expect(linked.color[1], key).not.toBeCloseTo(shipped.color[1], 3);
  }
  expect(custom['diffEditor.unchangedCodeBackground']).toBe(
    hexAlpha(palette.secondaryDecoration.unchangedCode.color, lightSecondaryDecoration.unchangedCode.alpha));
  expect(custom['editor.hoverHighlightBackground']).not.toBe(lightBuilt.colors['editor.hoverHighlightBackground']);
});

// An alpha byte means one of two different things. In most keys it is the opacity of a
// wash the renderer blends into the surface, and the text on top reads against the blend.
// In these it is the opacity of the glyph itself, so the pair to measure is the faded
// foreground against the surface it stands on. They have their own tests.
const FOREGROUND_OPACITY = new Set(['editorUnnecessaryCode.opacity']);

const alphaKeys = (): string[] =>
  Object.entries(colors)
    .filter(([key]) => !FOREGROUND_OPACITY.has(key))
    .filter(([, value]) => value.length === 9 && !value.endsWith('00'))
    .map(([key]) => key);

test('every alpha key names the surface it is painted over', () => {
  const unclassified = alphaKeys().filter((key) => OVER[key] === undefined);
  expect(unclassified, `classify these in OVER: ${unclassified.join(', ')}`).toEqual([]);
  const stale = Object.keys(OVER).filter((key) => colors[key] === undefined);
  expect(stale, `OVER names keys the theme no longer emits: ${stale.join(', ')}`).toEqual([]);
});

const composited = (key: string): Oklch => {
  const value = colors[key]!;
  const under = hexToOklch(colors[OVER[key]!.under]!);
  return compositeEmitted(hexToOklch(value.slice(0, 7)), parseInt(value.slice(7), 16) / 255, under);
};

// The whole point of finding 1: a decoration that tints the background changes what the
// text on top of it reads at, and the gate has to measure the tinted value.
test('text keeps the floor on every decoration painted under it', () => {
  const groups: Record<string, Record<string, Oklch>> = {
    code: readingForegrounds(),
    terminal: Object.fromEntries(ANSI_ORDER.filter((s) => s !== 'black').map((s) => [s, ansi[s]])),
    uiText: { primary: neutral.textPrimary, secondary: neutral.textSecondary },
  };
  for (const source of [SHIPPED, LIGHT_SHIPPED]) {
    for (const state of readingStates(source)) {
      for (const [name, colour] of Object.entries(readingForegrounds(source))) {
        const ratio = contrastEmitted(colour, state.background);
        expect(ratio, `${name} on ${state.name} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
      }
    }
  }
  for (const key of alphaKeys()) {
    const { reads, under } = OVER[key]!;
    if (reads === 'none' || (reads === 'code' && under === 'editor.background')) continue;
    const background = composited(key);
    for (const [name, colour] of Object.entries(groups[reads]!)) {
      const ratio = contrastEmitted(colour, background);
      expect(ratio, `${name} on ${key} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
    }
  }
});

// `findWidget.ts` applies `editorFindMatchForeground` to `.findMatchInline`, the class on
// the OTHER matches, and `editorFindMatchHighlightForeground` to `.currentFindMatchInline`.
// Both names and both descriptions say the opposite. A theme that sets them ships each
// foreground on the wrong fill; Aion measured 1.42:1 and 1.39:1 that way. So the fills
// carry the job alone and every syntax colour is gated on them.
test('the find match keys set no foreground, and the fills carry the syntax under them', () => {
  expect(colors['editor.findMatchForeground'], 'findWidget.ts puts this on the other matches').toBeUndefined();
  expect(colors['editor.findMatchHighlightForeground'], 'findWidget.ts puts this on the current match').toBeUndefined();
  expect(colors['editor.findMatchBackground']).toBe(hex(findMatch.current));
  expect(opaque(colors['editor.findMatchBackground']!), 'the current match takes the full budget').toBe(true);
  // The other matches are registered with "The color must not be opaque so as not to hide
  // underlying decorations", so this one keeps an alpha byte.
  expect(opaque(colors['editor.findMatchHighlightBackground']!)).toBe(false);
  for (const [role, colour] of Object.entries(readingForegrounds())) {
    const current = contrastEmitted(colour, findMatch.current);
    expect(current, `${role} on the current match = ${current.toFixed(2)}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
    const other = contrastEmitted(colour, composited('editor.findMatchHighlightBackground'));
    expect(other, `${role} on an other match = ${other.toFixed(2)}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
  }
});


// A ratio against the editor alone says nothing about the field the border encloses.
test('functional boundaries clear the non-text floor on both surfaces they touch', () => {
  const pairs: [string, string, string][] = [
    ['input.border', 'input.background', 'editorWidget.background'],
    ['dropdown.border', 'dropdown.background', 'editorWidget.background'],
    ['checkbox.border', 'checkbox.background', 'editorWidget.background'],
    ['settings.textInputBorder', 'settings.textInputBackground', 'editor.background'],
    ['settings.dropdownBorder', 'settings.dropdownBackground', 'editor.background'],
    ['settings.checkboxBorder', 'settings.checkboxBackground', 'editor.background'],
    ['panelInput.border', 'input.background', 'panel.background'],
    ['searchEditor.textInputBorder', 'input.background', 'sideBar.background'],
    ['list.focusOutline', 'list.focusBackground', 'sideBar.background'],
    ['list.focusAndSelectionOutline', 'list.activeSelectionBackground', 'sideBar.background'],
    ['list.inactiveFocusOutline', 'list.inactiveFocusBackground', 'sideBar.background'],
    ['focusBorder', 'input.background', 'editor.background'],
    ['focusBorder', 'quickInput.background', 'editor.background'],
  ];
  for (const [edge, inside, outside] of pairs) {
    for (const surface of [inside, outside]) {
      const ratio = contrastEmitted(hexToOklch(colors[edge]!), hexToOklch(colors[surface]!));
      expect(ratio, `${edge} on ${surface} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
    }
  }
});

// Violet is a syntax hue. These are the only interface keys allowed to carry it: the
// bracket cycle the design specifies, the symbol icon that mirrors the keyword colour,
// and the chart key that names the hue an extension asks for by name.
const VIOLET_ALLOWED = new Set([
  'editorBracketHighlight.foreground3',
  'editorBracketHighlight.foreground6',
  'symbolIcon.keywordForeground',
  'charts.purple',
  // Slot 13 is the violet accent by design: the terminal and the editor are one palette.
  'terminal.ansiBrightMagenta',
]);

test('violet reaches no interface key outside the documented allowlist', () => {
  const violet = hex(ACCENTS.violet);
  const scale = accentScale('violet');
  const shades = new Set([violet, hex(scale.solid), hex(scale.border), hex(scale.subtle)]);
  const found = Object.entries(colors)
    .filter(([, value]) => shades.has(value.slice(0, 7)))
    .map(([key]) => key)
    .filter((key) => !VIOLET_ALLOWED.has(key));
  expect(found, `violet leaked into: ${found.join(', ')}`).toEqual([]);
  for (const key of VIOLET_ALLOWED) expect(colors[key], key).toBe(violet);
});

// Every foreground the theme emits, derived from the theme rather than listed beside it.
// Four rules shipped `dimText`, which `readingForegrounds()` does not name, so the gate
// never measured them and no overlay was ever solved against them: they read 3.37:1 on a
// selected word inside an added diff line. A rule may only take a colour the budget names.
test('every emitted foreground is in the budget and clears the floor on every state', () => {
  const emitted = new Map<string, string[]>();
  const add = (value: string, name: string) =>
    emitted.set(value, [...(emitted.get(value) ?? []), name]);
  for (const rule of tokenColors) {
    if (rule.settings.foreground !== undefined) add(rule.settings.foreground, rule.name);
  }
  for (const [token, value] of Object.entries(semanticTokenColors)) add(value, token);

  const budget = new Map(
    Object.entries(readingForegrounds()).map(([role, colour]) => [hex(colour), role]),
  );
  const outside = [...emitted].filter(([value]) => !budget.has(value));
  expect(
    outside.map(([value, names]) => `${value} (${names.join(', ')})`),
    'these ship as code and no decoration was solved against them',
  ).toEqual([]);

  for (const [value, names] of emitted) {
    for (const state of readingStates()) {
      const ratio = contrastEmitted(hexToOklch(value), state.background);
      expect(ratio, `${names.join(', ')} on ${state.name} = ${ratio.toFixed(2)}`)
        .toBeGreaterThanOrEqual(CONTRAST_FLOOR);
    }
  }
});

// `codeEditorWidget.ts` writes `opacity: <alpha>` on the inline decoration from
// `editorUnnecessaryCode.opacity`, so the key fades the glyph rather than tinting the
// background under it. The underline is a separate decoration and does not fade.
const SCHEMES = [
  ['dark', colors, SHIPPED], ['light', lightBuilt.colors, LIGHT_SHIPPED],
] as const;
const fadeOf = (themeColors: Readonly<Record<string, string>>): number =>
  parseInt(themeColors['editorUnnecessaryCode.opacity']!.slice(7), 16) / 255;

// Unused code is a documented exemption: it leaves the text floor and holds the non-text
// floor on the surfaces it is normally read on. Under a selection or a stack of
// decorations it can fall below 3:1, and DESIGN.md says so.
test.each(SCHEMES)('unused code fades and still holds 3:1 on a plain line in %s', (_name, themeColors, source) => {
  const fade = fadeOf(themeColors);
  expect(fade).toBeCloseTo(UNUSED_OPACITY, 2);
  const plain = readingStates(source)
    .filter(({ name }) => ['editor', 'editor + lineHighlight', 'peekEditor'].includes(name));
  expect(plain).toHaveLength(3);
  for (const state of plain) {
    for (const [role, colour] of Object.entries(readingForegrounds(source))) {
      const ratio = contrastEmitted(compositeEmitted(colour, fade, state.background), state.background);
      expect(ratio, `unused ${role} on ${state.name} = ${ratio.toFixed(2)}`)
        .toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
    }
  }
});

test.each(SCHEMES)('the unused underline reads on every state in %s', (_name, themeColors, source) => {
  const border = hexToOklch(themeColors['editorUnnecessaryCode.border']!);
  for (const state of readingStates(source)) {
    const ratio = contrastEmitted(border, state.background);
    expect(ratio, `the unused underline on ${state.name} = ${ratio.toFixed(2)}`)
      .toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
  }
});

// Glyph interiors read from VS Code 1.151.1 (Linux, Xvfb) on 2026-12-28, bold at 28px.
test.each([
  ['dark variable', SHIPPED, 'variable', [0xab, 0x60, 0x60]],
  ['dark constant', SHIPPED, 'constant', [0xa9, 0x6f, 0x4b]],
  ['light variable', LIGHT_SHIPPED, 'variable', [0xb9, 0x46, 0x7b]],
  ['light constant', LIGHT_SHIPPED, 'constant', [0xb0, 0x65, 0x48]],
] as const)('the fade model matches the painted %s', (_name, source, role, painted) => {
  const fade = fadeOf(source === SHIPPED ? colors : lightBuilt.colors);
  const modelled = hex(compositeEmitted(readingForegrounds(source)[role]!, fade, source.neutral.editor));
  painted.forEach((channel, index) => {
    const offset = 1 + index * 2;
    expect(Math.abs(parseInt(modelled.slice(offset, offset + 2), 16) - channel), modelled)
      .toBeLessThanOrEqual(1);
  });
});

// The documents quote these ratios by hand, so hold them to the emitted values.
test('the documents quote the faded ratios the theme emits', () => {
  const lowest = (themeColors: Readonly<Record<string, string>>, source: typeof SHIPPED, name?: string): string =>
    Math.min(...readingStates(source).filter((state) => name === undefined || state.name === name)
      .flatMap((state) => Object.values(readingForegrounds(source)).map((colour) =>
        contrastEmitted(compositeEmitted(colour, fadeOf(themeColors), state.background), state.background))))
      .toFixed(2);
  const quoted = SCHEMES.flatMap(([, themeColors, source]) =>
    [lowest(themeColors, source, 'editor'), lowest(themeColors, source)]);
  for (const path of ['../../../DESIGN.md', '../README.md']) {
    const text = readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\s+/g, ' ');
    const entry = text.match(/- \**Unused code.*?(?= - |###|## )/)?.[0] ?? '';
    for (const ratio of quoted) expect(entry, path).toContain(`${ratio}:1`);
  }
});

test('the theme emits the current line and selection the budget is measured on', () => {
  expect(colors['editor.lineHighlightBackground']).toBe(
    hexAlpha(overlay.lineHighlight.color, overlay.lineHighlight.alpha),
  );
  expect(colors['editor.selectionBackground']).toBe(
    hexAlpha(overlay.selection.color, overlay.selection.alpha),
  );
});

// A diff has no word level marker. A second wash on the line fill leaves no syntax colour
// above the floor even at 6% alpha, and the outline VS Code offers instead is a high
// contrast affordance that boxes every line. The gutter and the line fill carry it.
test('a diff washes words and lines, and outlines neither', () => {
  // The two border keys are registered for the high contrast themes only. A whole inserted
  // line is one changed range, so setting them in a dark theme boxes every line of a diff.
  for (const key of ['diffEditor.insertedTextBorder', 'diffEditor.removedTextBorder']) {
    expect(colors[key], key).toBe('#00000000');
  }
  // The two washes carry an alpha byte. VS Code paints them over the selection, so an
  // opaque value would hide it on every changed line.
  for (const key of [
    'diffEditor.insertedLineBackground', 'diffEditor.removedLineBackground',
    'diffEditor.insertedTextBackground', 'diffEditor.removedTextBackground',
  ]) {
    expect(colors[key], key).toMatch(/^#[0-9a-f]{6}[0-9a-f]{2}$/);
    expect(opaque(colors[key]!), `${key} is opaque and would hide the selection`).toBe(false);
  }
  // A changed word reads louder than the line it sits on, and the gutter strip is opaque
  // because nothing paints over the margin.
  for (const side of ['added', 'removed'] as const) {
    const line = compositeEmitted(diffWash[`${side}Line`].color, diffWash[`${side}Line`].alpha, neutral.editor);
    const word = compositeEmitted(diffWash[`${side}Word`].color, diffWash[`${side}Word`].alpha, line);
    expect(contrastEmitted(word, neutral.editor), `${side} word over line`)
      .toBeGreaterThan(contrastEmitted(line, neutral.editor));
  }
  expect(colors['diffEditorGutter.insertedLineBackground']).toBe(hex(diff.addedStrip));
  expect(colors['diffEditorGutter.removedLineBackground']).toBe(hex(diff.removedStrip));
  expect(colors['editorGutter.addedBackground']).toBe(hex(diff.addedGutter));
  expect(colors['editorGutter.deletedBackground']).toBe(hex(diff.removedGutter));
});


// Every scope the six declared grammars emit, read from the VS Code repository at the
// revision recorded in the fixture. A theme is only "supports Markdown" to the extent
// that its selectors match what the grammar actually produces, and a selector written
// with a language suffix silently stops matching its own variants: `constant.character
// .entity.html` never matched `constant.character.entity.numeric.decimal.html`.
const scopes = JSON.parse(
  readFileSync(new URL('./scopes.json', import.meta.url), 'utf8'),
) as { revision: string; read: string; grammars: Record<string, string[]> };

// A TextMate selector matches a scope when it is a dotted prefix of it. A selector with
// spaces is a descendant match: every part has to match some scope in the stack.
const selectorMatches = (selector: string, scope: string): boolean => {
  const parts = selector.split(/\s+/).filter(Boolean);
  if (parts.length > 1) {
    return parts.every((part) => scope.split(/\s+/).some((s) => selectorMatches(part, s)));
  }
  return scope === selector || scope.startsWith(`${selector}.`);
};

// These carry no colour on purpose. A heading or a list scope wraps a whole block, so
// colouring it would tint the text inside rather than the marker; the `*.expr.tsx` scopes
// are structural and have no visible token of their own.
const UNCOLOURED = new Set([
  'heading.1.markdown', 'heading.2.markdown', 'heading.3.markdown',
  'heading.4.markdown', 'heading.5.markdown', 'heading.6.markdown',
  'markup.list.numbered.markdown', 'markup.list.unnumbered.markdown',
  'case-clause.expr.tsx', 'new.expr.tsx',
  'switch-block.expr.tsx', 'switch-expression.expr.tsx', 'switch-statement.expr.tsx',
]);

test('the scope fixture records where it came from', () => {
  expect(scopes.revision).toMatch(/^[0-9a-f]{40}$/);
  expect(scopes.read).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(Object.keys(scopes.grammars).sort())
    .toEqual(['css', 'html', 'json', 'markdown', 'tsx', 'yaml']);
});

test.each(Object.keys(scopes.grammars))('every %s scope is coloured or listed as uncoloured', (language) => {
  const selectors = tokenColors.flatMap((r) => r.scope);
  const uncovered = scopes.grammars[language]!
    .filter((scope) => !UNCOLOURED.has(scope))
    .filter((scope) => !selectors.some((selector) => selectorMatches(selector, scope)));
  expect(uncovered, `${language} scopes no rule matches: ${uncovered.join(', ')}`).toEqual([]);
});

test('nothing in the uncoloured list is a scope the grammars stopped emitting', () => {
  const all = new Set(Object.values(scopes.grammars).flat());
  const stale = [...UNCOLOURED].filter((scope) => !all.has(scope));
  expect(stale, `UNCOLOURED names scopes no grammar emits: ${stale.join(', ')}`).toEqual([]);
});

// VS Code registers these with `light: null, dark: null` and a value only for the high
// contrast themes. Setting one in a dark theme draws something VS Code deliberately does
// not: `editor.wordHighlightBorder` boxes every occurrence of the word under the caret,
// and `diffEditor.insertedTextBorder` boxes every line of a diff, because a whole
// inserted line is one changed range.
const highContrastOnly = JSON.parse(
  readFileSync(new URL('./high-contrast-only.json', import.meta.url), 'utf8'),
) as { revision: string; read: string; keys: string[] };

// A border between two regions is a different thing from an outline round every match.
// These draw one edge, so a dark theme may set them; each is part of Aion's chrome.
const STRUCTURAL = new Set([
  'activityBar.border', 'diffEditor.border', 'editorGroupHeader.border',
  'editorStickyScroll.border', 'menu.border', 'menu.selectionBorder',
  'menubar.selectionBorder', 'merge.border', 'notebook.inactiveSelectedCellBorder',
  'sideBar.border', 'statusBar.border', 'titleBar.border', 'widget.border',
  // The edge of a control a keyboard user has to find. This is the point of §3.
  'input.border',
  // A background, not an outline.
  'dropdown.listBackground',
  // One match at a time, and the terminal wash has to stay translucent, so it is faint
  // enough that the border is what makes the current match findable.
  'terminal.findMatchBorder',
  // One dashed underline under one unused range, beside a fade too mild to find a single
  // name by. `editor.css` draws it as `border-bottom`, not as an outline round the range.
  'editorUnnecessaryCode.border',
]);

test('the high contrast key fixture records where it came from', () => {
  expect(highContrastOnly.revision).toMatch(/^[0-9a-f]{40}$/);
  expect(highContrastOnly.keys.length).toBeGreaterThan(30);
});

test('no high contrast only key is set outside the structural allowlist', () => {
  const drawn = highContrastOnly.keys
    .filter((key) => colors[key] !== undefined && colors[key] !== '#00000000')
    .filter((key) => !STRUCTURAL.has(key));
  expect(drawn, `these outline every match in a dark editor: ${drawn.join(', ')}`).toEqual([]);
});

test('the structural allowlist names no key that stopped being high contrast only', () => {
  const stale = [...STRUCTURAL].filter((key) => !highContrastOnly.keys.includes(key));
  expect(stale, `no longer high contrast only: ${stale.join(', ')}`).toEqual([]);
});

test('the light theme sets both coverage borders and both coverage gutters, and the number reads on each gutter', () => {
  for (const key of ['testing.coveredBorder', 'testing.uncoveredBorder', ...LIGHT_ONLY_KEYS]) {
    expect(lightBuilt.colors[key], key).toBeDefined();
  }
  const number = lightEditorNeutral.muted;
  for (const key of LIGHT_ONLY_KEYS) {
    const ratio = contrastEmitted(number, hexToOklch(lightBuilt.colors[key]!));
    expect(ratio, `${key} carries the line number at ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
  }
  for (const key of LIGHT_ONLY_KEYS) expect(built.colors[key], `Dark leaves ${key} to the default`).toBeUndefined();
});

// Read from the VS Code source by `scripts/vscode-colours.mjs`, at the revision in the fixture.
const fixedDefaults = JSON.parse(
  readFileSync(new URL('./fixed-defaults.json', import.meta.url), 'utf8'),
) as { revision: string; read: string; accepted: Record<string, string>; keys: string[] };

test('no recorded key is left to a stock VS Code colour', () => {
  expect(fixedDefaults.revision).toMatch(/^[0-9a-f]{40}$/);
  expect(fixedDefaults.keys.length).toBeGreaterThan(200);
  for (const themeColors of [built.colors, lightBuilt.colors]) {
    const stock = fixedDefaults.keys.filter((key) => !(key in themeColors) && !(key in fixedDefaults.accepted));
    expect(stock, `map these, or accept them with a reason: ${stock.join(', ')}`).toEqual([]);
  }
  const stale = Object.keys(fixedDefaults.accepted).filter((key) => !fixedDefaults.keys.includes(key) || key in built.colors);
  expect(stale, `accepted, but set or gone: ${stale.join(', ')}`).toEqual([]);
});

const washed = (themeColors: Readonly<Record<string, string>>, key: string, under: Oklch): Oklch =>
  compositeEmitted(hexToOklch(themeColors[key]!.slice(0, 7)), parseInt(themeColors[key]!.slice(7), 16) / 255, under);

// VS Code composes these from keys that do not share a name, so the automatic pairs miss them.
test.each(SCHEMES)('text in chat, agent, debug and merge areas clears the floor in %s', (_name, themeColors) => {
  const on: Record<string, readonly string[]> = {
    'chat.editedFileForeground': ['editor.background', 'sideBar.background', 'input.background'],
    'chat.linesAddedForeground': ['editor.background', 'sideBar.background', 'editorWidget.background', 'list.activeSelectionBackground'],
    'chat.linesRemovedForeground': ['editor.background', 'sideBar.background', 'editorWidget.background', 'list.activeSelectionBackground'],
    'chat.mcpCompatibilityWarningForeground': ['editor.background', 'editorWidget.background'],
    'agentSessionNeedsInput.foreground': ['sideBar.background', 'titleBar.activeBackground', 'list.activeSelectionBackground'],
    'agentsMobileDiff.addedForeground': ['editor.background', 'sideBar.background'],
    'agentsMobileDiff.deletedForeground': ['editor.background', 'sideBar.background'],
    'list.invalidItemForeground': ['sideBar.background', 'list.activeSelectionBackground'],
    'scmGraph.historyItemHoverAdditionsForeground': ['editorHoverWidget.background'],
    'scmGraph.historyItemHoverDeletionsForeground': ['editorHoverWidget.background'],
    'terminal.initialHintForeground': ['terminal.background'],
    'foreground': ['chat.avatarBackground', 'mergeEditor.conflictingLines.background', 'multiDiffEditor.headerBackground'],
    ...Object.fromEntries(['name', 'type', 'value', 'string', 'boolean', 'number', 'error'].map((part) =>
      [`debugTokenExpression.${part}`, ['sideBar.background', 'panel.background', 'editorHoverWidget.background', 'list.activeSelectionBackground']])),
  };
  for (const [text, surfaces] of Object.entries(on)) {
    for (const surface of surfaces) {
      const ratio = contrastEmitted(hexToOklch(themeColors[text]!), hexToOklch(themeColors[surface]!));
      expect(ratio, `${text} on ${surface} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
    }
  }
  for (const slot of ANSI_ORDER.filter((name) => name !== 'black')) {
    const text = themeColors[`terminal.ansi${slot.charAt(0).toUpperCase()}${slot.slice(1)}`]!;
    const ratio = contrastEmitted(hexToOklch(text), hexToOklch(themeColors['terminalStickyScrollHover.background']!));
    expect(ratio, `${slot} on terminalStickyScrollHover.background = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
  }
});

// Each entry leaves the 0.03 visibility floor for a stated reason and holds the floor given here.
const COMMAND_EXEMPT: Record<string, { floor: number; reason: string }> = {
  'dark editorWidget.background + hovered bubble': {
    floor: 0.024,
    reason: 'a sent request in quick chat, only while the pointer is on it; the blue text still marks the command',
  },
};

// A command stands in the chat input, or in a sent request: a bubble VS Code derives as 30% of
// the selection, 60% under the pointer, over the background of the view that holds the chat.
test.each(SCHEMES)('a slash command is seen, reads and keeps the selection on every chat surface in %s', (scheme, themeColors) => {
  const colour = (key: string): Oklch => hexToOklch(themeColors[key]!);
  const selection = themeColors['editor.selectionBackground']!;
  const selected = (under: Oklch, share = 1): Oklch =>
    compositeEmitted(hexToOklch(selection.slice(0, 7)), parseInt(selection.slice(7), 16) / 255 * share, under);
  const command = (under: Oklch): Oklch => washed(themeColors, 'chat.slashCommandBackground', under);
  const surfaces: Record<string, Oklch> = { 'input.background': colour('input.background') };
  for (const view of ['editor.background', 'sideBar.background', 'editorWidget.background']) {
    surfaces[view] = colour(view);
    surfaces[`${view} + bubble`] = selected(colour(view), 0.3);
    surfaces[`${view} + hovered bubble`] = selected(colour(view), 0.6);
  }
  const text = colour('chat.slashCommandForeground');
  for (const [name, under] of Object.entries(surfaces)) {
    const label = `${scheme} ${name}`;
    const shift = distanceEmitted(command(under), under);
    expect(shift, `${label} moves by ${shift.toFixed(4)}`).toBeGreaterThanOrEqual(COMMAND_EXEMPT[label]?.floor ?? 0.03);
    const cue = distanceEmitted(selected(under), under);
    expect(shift, `${label} against the selection's ${cue.toFixed(4)}`).toBeLessThan(cue);
    const through = distanceEmitted(command(selected(under)), command(under));
    expect(through, `${label}, the selection through a command`).toBeGreaterThan(cue * 0.5);
    for (const background of [command(under), command(selected(under))]) {
      const ratio = contrastEmitted(text, background);
      expect(ratio, `${label} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
    }
  }
});

test.each(SCHEMES)('the ellipsis of a folded range clears the floor on every fold in %s', (_name, themeColors, source) => {
  const folds = readingStates(source).filter(({ name }) => name.startsWith('editor +') && name.includes('+ fold'));
  expect(folds.length).toBeGreaterThan(3);
  for (const state of folds) {
    const ratio = contrastEmitted(hexToOklch(themeColors['editor.foldPlaceholderForeground']!), state.background);
    expect(ratio, `${state.name} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
  }
});

test.each(SCHEMES)('the edges and marks of chat, inline edits and moved code clear the non-text floor in %s', (_name, themeColors) => {
  const on: Record<string, readonly string[]> = {
    'inlineChatInput.border': ['input.background', 'editorWidget.background', 'editor.background'],
    'inlineEdit.modifiedBorder': ['editor.background'],
    'inlineEdit.originalBorder': ['editor.background'],
    'diffEditor.move.border': ['editor.background'],
    'diffEditor.moveActive.border': ['editor.background'],
    'editor.compositionBorder': ['editor.background'],
    'editor.snippetFinalTabstopHighlightBorder': ['editor.background'],
    'agentsCIBanner.border': ['editorWidget.background', 'editor.background'],
    'chat.workingProgressStableIconForeground': ['editor.background', 'sideBar.background'],
    'chat.workingProgressInsidersIconForeground': ['editor.background', 'sideBar.background'],
    'mcpIcon.starForeground': ['sideBar.background', 'editor.background'],
    'terminalOverviewRuler.cursorForeground': ['terminal.background'],
  };
  for (const [mark, surfaces] of Object.entries(on)) {
    for (const surface of surfaces) {
      const ratio = contrastEmitted(hexToOklch(themeColors[mark]!), hexToOklch(themeColors[surface]!));
      expect(ratio, `${mark} on ${surface} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
    }
  }
});
