import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import {
  CONTRAST_FLOOR, NON_TEXT_FLOOR, buildSchemePalette, compositeEmitted, contrastEmitted,
  distanceEmitted, hex, hexToOklch, readingForegrounds, t3codeDiffMark,
} from '@sltsh/aion-tokens';
import { t3codeColors, t3codeCss, t3codeLightButton, t3codeSyntax, t3codeTheme } from '../src/t3code.js';

// The colour roles T3 Code 0.1.17 accepts. It rejects a file that holds any other name.
const ROLES = `canvas chrome toolbar toolbarForeground toolbarBorder toolbarControl
  toolbarControlForeground toolbarControlHover surface surfaceRaised surfaceOverlay text textMuted
  border input focus accent accentForeground secondary secondaryForeground muted mutedForeground
  placeholder secondaryLabel iconMuted error errorForeground errorSurface warning warningForeground
  warningSurface update updateForeground updateSurface accentSurface accentSurfaceForeground
  messageSurface messageForeground messageAction messageActionForeground messageActionHover
  codeBackground codeForeground searchMatchBackground searchMatchForeground
  searchMatchActiveBackground searchMatchActiveForeground sidebar sidebarForeground
  sidebarMutedForeground sidebarControlSurface sidebarRowHover sidebarRowActive sidebarRowSelected
  sidebarBorder terminalBackground terminalForeground terminalCursor terminalSelection
  terminalScrollbar terminalScrollbarHover`.split(/\s+/);

const SIDEBAR = ['sidebar', 'sidebarRowHover', 'sidebarRowActive', 'sidebarRowSelected'];
const CONTENT = ['canvas', 'surface', 'surfaceRaised', 'surfaceOverlay', 'accentSurface'];

const TEXT: [string, string[]][] = [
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

const EDGES: [string, string[]][] = [
  ['input', ['canvas', 'surface', 'surfaceOverlay']],
  ['toolbarBorder', ['canvas', 'surfaceRaised', 'toolbarControl']],
  ['focus', ['canvas', 'surfaceRaised', 'sidebar', 'sidebarRowActive']],
  ['iconMuted', [...CONTENT, ...SIDEBAR]],
  ['terminalCursor', ['terminalBackground']],
];

// Changed-line backgrounds read from T3 Code 0.1.17 in Chromium at its default contrast. Its
// diff renderer mixes them twice, so they are pinned here and not modelled.
const PAINTED_LINE = {
  dark: { added: '#181f22', removed: '#1e1b22' },
  light: { added: '#e7efef', removed: '#f0e9ef' },
} as const;
const WORD_ALPHA = { dark: 0.2, light: 0.15 } as const;

test('the committed T3 Code theme matches the generated theme', () => {
  const onDisk = readFileSync(new URL('../t3code/aion.json', import.meta.url), 'utf8');
  expect(onDisk).toBe(`${JSON.stringify(t3codeTheme(), null, 2)}\n`);
});

test('the CSS loads nothing, which T3 Code would refuse', () => {
  expect(t3codeCss()).not.toMatch(/@import|url\(|image-set/);
});

test('Light buttons get the bright gold and controls the line gold', () => {
  const { fill, hover, onFill } = t3codeLightButton();
  const { gold } = buildSchemePalette('light').scales;
  const rule = (selector: string): string => {
    const start = t3codeCss().indexOf(`:root:not(.dark) ${selector} {`);
    expect(start, selector).toBeGreaterThanOrEqual(0);
    return t3codeCss().slice(start, t3codeCss().indexOf('}', start));
  };
  expect(fill).toBe(hex(gold.fill));
  expect(hover).not.toBe(fill);
  for (const background of [fill, hover]) {
    expect(contrastEmitted(hexToOklch(onFill), hexToOklch(background))).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
  }
  const button = rule('.bg-primary.text-primary-foreground');
  expect(button).toContain(`--primary: ${fill};`);
  expect(button).toContain(`--primary-foreground: ${onFill};`);
  const message = rule('.bg-message-action');
  expect(message).toContain(`--message-action: ${fill};`);
  expect(message).toContain(`--message-action-hover: ${hover};`);
  expect(message).toContain(`--message-action-foreground: ${onFill};`);
  expect(rule(':is([data-slot="checkbox"], [data-slot="radio"], [data-slot="switch"])')).toContain(`--primary: ${hex(gold.line)};`);
  for (const surface of ['canvas', 'surface', 'surfaceRaised']) {
    expect(contrastEmitted(gold.line, hexToOklch(t3codeColors('light')[surface]!)), surface).toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
  }
});

describe.each(['dark', 'light'] as const)('the %s side', (scheme) => {
  const colors = t3codeColors(scheme);
  const colour = (role: string) => hexToOklch(colors[role]!);

  test('sets every role T3 Code accepts and no other', () => {
    expect(Object.keys(colors)).toEqual(ROLES);
    for (const [role, value] of Object.entries(colors)) expect(value, role).toMatch(/^#[0-9a-f]{6}$/);
  });

  test('text clears the text floor on every surface it lands on', () => {
    for (const [role, surfaces] of TEXT) {
      for (const surface of surfaces) {
        expect(contrastEmitted(colour(role), colour(surface)), `${role} on ${surface}`)
          .toBeGreaterThanOrEqual(CONTRAST_FLOOR);
      }
    }
  });

  test('control edges, icons and the caret clear the non-text floor', () => {
    for (const [role, surfaces] of EDGES) {
      for (const surface of surfaces) {
        expect(contrastEmitted(colour(role), colour(surface)), `${role} on ${surface}`)
          .toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
      }
    }
  });

  test('a focus ring drawn at 70% still clears the non-text floor', () => {
    for (const surface of ['canvas', 'surfaceRaised', 'sidebar']) {
      expect(contrastEmitted(compositeEmitted(colour('focus'), 0.7, colour(surface)), colour(surface)), surface)
        .toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
    }
  });

  test('the open thread and a selected one look different', () => {
    expect(distanceEmitted(colour('sidebarRowActive'), colour('sidebarRowSelected'))).toBeGreaterThanOrEqual(0.03);
  });

  test('syntax clears the text floor on the code surface, with no italics', () => {
    for (const [type, style] of Object.entries(t3codeSyntax(scheme))) {
      expect(contrastEmitted(hexToOklch(style.color), colour('codeBackground')), type)
        .toBeGreaterThanOrEqual(CONTRAST_FLOOR);
      expect(style, type).not.toHaveProperty('font_style');
    }
  });

  test.each(['added', 'removed'] as const)('code reads on %s lines and words, and the word shows', (side) => {
    const line = hexToOklch(PAINTED_LINE[scheme][side]);
    const mark = t3codeDiffMark[scheme][side];
    const word = compositeEmitted(mark, WORD_ALPHA[scheme], line);
    for (const [name, foreground] of Object.entries(readingForegrounds(buildSchemePalette(scheme)))) {
      expect(contrastEmitted(foreground, line), `${name} on the line`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
      expect(contrastEmitted(foreground, word), `${name} on the word`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
    }
    expect(contrastEmitted(mark, line), 'line number').toBeGreaterThanOrEqual(CONTRAST_FLOOR);
    expect(distanceEmitted(word, line)).toBeGreaterThanOrEqual(0.03);
  });
});
