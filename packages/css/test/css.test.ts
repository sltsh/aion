import { readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
import {
  ACCENT_NAMES, CONTRAST_FLOOR, NON_TEXT_FLOOR, compositeEmitted, contrastEmitted, distanceEmitted, hexToOklch,
} from '@sltsh/aion-tokens';
import type { Oklch } from '@sltsh/aion-tokens';
import { dark, editorDark, editorLight, light } from '../src/variables.js';

const read = (name: string): string =>
  readFileSync(new URL(`../css/${name}`, import.meta.url), 'utf8');

const sheet = read('aion.css');
const vars = read('aion.vars.css');
const tailwind = read('aion.theme.css');
const opaque = (value: string): boolean => value.length === 7;

test('both schemes define exactly the same variable names', () => {
  expect(Object.keys(dark()).sort()).toEqual(Object.keys(light()).sort());
});

test('every variable value is a hex colour', () => {
  for (const variables of [dark(), light()]) {
    for (const [name, value] of Object.entries(variables)) {
      expect(value, name).toMatch(/^#[0-9a-f]{6}([0-9a-f]{2})?$/);
    }
  }
});

test('the stylesheet carries all four scheme selectors', () => {
  expect(sheet).toContain(':root {');
  expect(sheet).toContain('@media (prefers-color-scheme: light)');
  expect(sheet).toContain(':root:not([data-theme])');
  expect(sheet).toContain('[data-theme="light"] {');
  expect(sheet).toContain('[data-theme="dark"] {');
  expect(sheet).toContain('color-scheme: dark;');
  expect(sheet).toContain('color-scheme: light;');
});

test('the committed stylesheet contains every generated variable', () => {
  for (const [name, value] of Object.entries(dark())) expect(sheet, name).toContain(`${name}: ${value};`);
  for (const [name, value] of Object.entries(light())) expect(sheet, name).toContain(`${name}: ${value};`);
});

test('the base layer styles a page that sets no colours of its own', () => {
  for (const selector of ['html, [data-theme] {', 'body {', '::selection', '::placeholder', ':focus-visible', 'a {', 'pre {', 'input, textarea, select {', 'button, input:is(']) {
    expect(sheet, selector).toContain(selector);
  }
  expect(sheet).toContain('background-color: var(--aion-bg-page)');
  expect(sheet).toContain('color: var(--aion-fg-primary)');
});

// The rule text as it ships, not the variable names the package happens to define. The
// control border was checked through `--aion-border-ui` while the rule used the hairline,
// so the test passed and the field shipped a 1.21:1 edge.
const rule = (selector: string): string => {
  const start = sheet.indexOf(`${selector} {`);
  expect(start, `${selector} is not in the stylesheet`).toBeGreaterThan(-1);
  return sheet.slice(start, sheet.indexOf('}', start));
};

const SURFACES = ['page', 'surface', 'raised', 'input', 'hover'] as const;

const over = (value: string, under: Oklch): Oklch =>
  value.length === 9
    ? compositeEmitted(hexToOklch(value.slice(0, 7)), parseInt(value.slice(7), 16) / 255, under)
    : hexToOklch(value);

// An unlayered element rule beats every layered one, whatever its specificity, so the base
// `button` background won over a Tailwind `bg-bg-raised` utility. Tailwind v4 puts its
// utilities in the `utilities` layer; these have to be in a layer to lose to it.
test('every element rule is inside the base cascade layer', () => {
  const base = sheet.slice(sheet.indexOf('@layer base {'));
  const outside = sheet.slice(0, sheet.indexOf('@layer base {'));
  expect(base, 'the base layer is not emitted').toContain('@layer base {');
  for (const selector of ['html, [data-theme]', 'body', '::selection', 'input, textarea, select']) {
    expect(base, selector).toContain(`${selector} {`);
  }
  // Only the four scheme blocks may sit outside a layer, and they define variables alone.
  const selectors = [...outside.matchAll(/^\s*([^@\s][^{\n]*)\{/gm)].map((m) => m[1]!.trim());
  expect(selectors).toEqual([':root', ':root:not([data-theme])', '[data-theme="light"]', '[data-theme="dark"]']);
});

// A Tailwind alias resolves where it is defined. A plain `@theme` block defines them at
// the root, so a utility inside a nested `[data-theme="light"]` region kept the root's
// dark value. `inline` substitutes the var() into the utility instead.
test('the Tailwind aliases resolve at the element that uses them', () => {
  expect(tailwind).toContain('@theme inline {');
});

// The selection is the one decoration in this sheet that replaces the foreground under it,
// so the pair to measure is its own foreground on it, on every surface it can land on.
test('selected text clears the floor in both schemes', () => {
  expect(rule('::selection')).toContain('color: var(--aion-fg-primary)');
  for (const [name, variables] of [['dark', dark()], ['light', light()]] as const) {
    for (const surface of SURFACES) {
      const background = over(variables['--aion-overlay-selection']!, hexToOklch(variables[`--aion-bg-${surface}`]!));
      const ratio = contrastEmitted(hexToOklch(variables['--aion-fg-primary']!), background);
      expect(ratio, `${name} selected text on bg-${surface} = ${ratio.toFixed(2)}`)
        .toBeGreaterThanOrEqual(CONTRAST_FLOOR);
    }
  }
});

// The edge of a control a keyboard user has to find, measured on the field it encloses and
// on each surface the field can sit on. A ratio against the page alone is how the light
// border shipped at 2.56:1 against the input it delimits.
test('blue frames a quote and gold marks a hovered link, readable on every page surface', () => {
  expect(rule('blockquote')).toContain('var(--aion-blue-border)');
  expect(rule('a:hover')).toContain('var(--aion-gold-text)');
  for (const [name, variables] of [['dark', dark()], ['light', light()]] as const) {
    for (const surface of ['page', 'surface', 'raised']) {
      const ratio = contrastEmitted(
        hexToOklch(variables['--aion-gold-solid']!),
        hexToOklch(variables[`--aion-bg-${surface}`]!),
      );
      expect(ratio, `${name} hovered link on bg-${surface} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
    }
  }
});

const PLAIN_BUTTON = 'button, input:is([type="submit"], [type="button"], [type="reset"])';

test('the control rules use a functional border and clear the non-text floor', () => {
  for (const selector of ['input, textarea, select', PLAIN_BUTTON]) {
    expect(rule(selector), selector).toContain('var(--aion-border-ui)');
  }
  for (const [name, variables] of [['dark', dark()], ['light', light()]] as const) {
    const edge = hexToOklch(variables['--aion-border-ui']!);
    for (const surface of ['input', 'page', 'surface', 'raised'] as const) {
      const ratio = contrastEmitted(edge, hexToOklch(variables[`--aion-bg-${surface}`]!));
      expect(ratio, `${name} border-ui on bg-${surface} = ${ratio.toFixed(2)}`)
        .toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
    }
  }
});

test('the Tailwind theme maps every colour variable except the overlays and shadcn/ui\'s chart names', () => {
  for (const name of Object.keys(dark())) {
    const alias = `--color-${name.replace('--aion-', '')}`;
    if (name.startsWith('--aion-overlay') || name.startsWith('--aion-chart')) {
      expect(tailwind, name).not.toContain(`${alias}:`);
      continue;
    }
    expect(tailwind, name).toContain(`${alias}: var(${name});`);
  }
});

test('a card and a field sit above the page in both schemes, and hover shows on each', () => {
  const lightness = (variables: Record<string, string>, name: string): number =>
    hexToOklch(variables[`--aion-bg-${name}`]!)[0];
  for (const [name, variables] of [['dark', dark()], ['light', light()]] as const) {
    expect(lightness(variables, 'raised'), name).toBeGreaterThan(lightness(variables, 'page'));
    expect(lightness(variables, 'input'), name).toBeGreaterThan(lightness(variables, 'raised'));
    for (const surface of ['page', 'surface', 'raised', 'input']) {
      expect(distanceEmitted(hexToOklch(variables['--aion-bg-hover']!), hexToOklch(variables[`--aion-bg-${surface}`]!)), `${name} ${surface}`)
        .toBeGreaterThanOrEqual(0.02);
    }
  }
});

test('text and syntax clear the floor on the page in both schemes', () => {
  for (const [name, variables] of [['dark', dark()], ['light', light()]] as const) {
    const page = hexToOklch(variables['--aion-bg-page']!);
    const text = Object.entries(variables).filter(([key]) =>
      key.startsWith('--aion-fg-') || key.startsWith('--aion-syntax-'));
    for (const [key, value] of text) {
      if (key === '--aion-fg-on-accent' || key === '--aion-fg-muted' || key === '--aion-fg-disabled') continue;
      const ratio = contrastEmitted(hexToOklch(value), page);
      expect(ratio, `${name} ${key} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
    }
  }
});

test('text clears the floor on every surface it can sit on', () => {
  for (const [name, variables] of [['dark', dark()], ['light', light()]] as const) {
    for (const surface of [...SURFACES, 'popover', 'sunken']) {
      for (const text of ['primary', 'secondary']) {
        const ratio = contrastEmitted(
          hexToOklch(variables[`--aion-fg-${text}`]!),
          hexToOklch(variables[`--aion-bg-${surface}`]!),
        );
        expect(ratio, `${name} fg-${text} on bg-${surface} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
      }
    }
  }
});

test('the focus ring and the UI border clear the non-text floor', () => {
  for (const [name, variables] of [['dark', dark()], ['light', light()]] as const) {
    const page = hexToOklch(variables['--aion-bg-page']!);
    for (const border of ['focus', 'ui']) {
      const value = variables[`--aion-border-${border}`]!;
      if (!opaque(value)) continue;
      const ratio = contrastEmitted(hexToOklch(value), page);
      expect(ratio, `${name} border-${border} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
    }
  }
});

test('status text clears the floor on its own subtle fill', () => {
  for (const [name, variables] of [['dark', dark()], ['light', light()]] as const) {
    for (const level of ['success', 'warning', 'error', 'info']) {
      const ratio = contrastEmitted(
        hexToOklch(variables[`--aion-status-${level}-text`]!),
        hexToOklch(variables[`--aion-status-${level}-subtle`]!),
      );
      expect(ratio, `${name} status-${level} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
    }
  }
});

test('the package root export emits the same names in both schemes', async () => {
  const entry = await import('@sltsh/aion-css');
  const darkKeys = Object.keys(entry.dark()).sort();
  const lightKeys = Object.keys(entry.light()).sort();
  expect(darkKeys).toEqual(lightKeys);
  expect(darkKeys.length).toBeGreaterThan(0);
});

const SCHEMES = [['dark', dark()], ['light', light()]] as const;
const DEPTH = ['page', 'surface', 'raised', 'popover'] as const;

test('the variables file holds the schemes and the page colours, and no other element rule', () => {
  expect(sheet.startsWith(vars)).toBe(true);
  const layered = vars.slice(vars.indexOf('@layer base {'));
  expect([...layered.matchAll(/^  (\S[^{\n]*) \{/gm)].map((m) => m[1])).toEqual(['html, [data-theme]']);
  expect(layered).toContain('background-color: var(--aion-bg-page);');
  expect(layered).toContain('    color: var(--aion-fg-primary);');
});

test('gold is a button that asks for it', () => {
  expect(rule(PLAIN_BUTTON)).not.toContain('gold');
  expect(rule(':is(button, input)[data-variant="primary"]')).toContain('var(--aion-gold-fill)');
  expect(sheet).not.toContain('filter:');
});

test('a hovered button keeps an edge above the non-text floor', () => {
  expect(rule(`:is(${PLAIN_BUTTON}):hover:not(:disabled)`)).toContain('border-color: var(--aion-fg-dim)');
  for (const [name, variables] of SCHEMES) {
    const ratio = contrastEmitted(hexToOklch(variables['--aion-fg-dim']!), hexToOklch(variables['--aion-bg-hover']!));
    expect(ratio, name).toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
  }
});

test('an invalid field has an edge above the non-text floor and unlike a valid one', () => {
  expect(rule(':is(input, textarea, select):is([aria-invalid="true"], :user-invalid)')).toContain('var(--aion-status-error-text)');
  for (const [name, variables] of SCHEMES) {
    const edge = hexToOklch(variables['--aion-status-error-text']!);
    for (const surface of ['input', ...DEPTH]) {
      expect(contrastEmitted(edge, hexToOklch(variables[`--aion-bg-${surface}`]!)), `${name} ${surface}`).toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
    }
    expect(distanceEmitted(edge, hexToOklch(variables['--aion-border-ui']!)), name).toBeGreaterThan(0.1);
  }
});

// Disabled text is exempt from the contrast floor. It still has to be legible, and duller than live text.
test('a disabled control is legible and clearly duller than a live one', () => {
  for (const [name, variables] of SCHEMES) {
    for (const surface of DEPTH) {
      const fill = over(variables['--aion-bg-disabled']!, hexToOklch(variables[`--aion-bg-${surface}`]!));
      const ratio = contrastEmitted(hexToOklch(variables['--aion-fg-disabled']!), fill);
      expect(ratio, `${name} ${surface}`).toBeGreaterThan(2.2);
      expect(ratio, `${name} ${surface}`).toBeLessThan(3);
    }
  }
});

test('a line keeps one quiet strength on every surface, and the divider is the stronger', () => {
  for (const [name, variables] of SCHEMES) {
    for (const surface of SURFACES) {
      const under = hexToOklch(variables[`--aion-bg-${surface}`]!);
      const [hairline, divider] = ['hairline', 'divider'].map((line) =>
        contrastEmitted(over(variables[`--aion-border-${line}`]!, under), under)) as [number, number];
      expect(hairline, `${name} hairline on ${surface}`).toBeGreaterThan(1.2);
      expect(hairline, `${name} hairline on ${surface}`).toBeLessThan(1.35);
      expect(divider, `${name} divider on ${surface}`).toBeGreaterThan(hairline + 0.1);
      expect(divider, `${name} divider on ${surface}`).toBeLessThan(1.6);
    }
  }
});

test('a selected row shows on its surface and apart from a hovered one', () => {
  for (const [name, variables] of SCHEMES) {
    for (const surface of DEPTH) {
      const under = hexToOklch(variables[`--aion-bg-${surface}`]!);
      const selected = over(variables['--aion-bg-selected']!, under);
      expect(distanceEmitted(selected, under), `${name} ${surface}`).toBeGreaterThanOrEqual(0.03);
      expect(distanceEmitted(selected, hexToOklch(variables['--aion-bg-hover']!)), `${name} ${surface}`).toBeGreaterThanOrEqual(0.02);
    }
  }
});

test('a dark tint shows on every surface, and gold and copper are grey rather than brown', () => {
  const variables = dark();
  for (const accent of ACCENT_NAMES) {
    const tint = hexToOklch(variables[`--aion-${accent}-subtle`]!);
    for (const surface of DEPTH) {
      expect(distanceEmitted(tint, hexToOklch(variables[`--aion-bg-${surface}`]!)), `${accent} ${surface}`).toBeGreaterThanOrEqual(0.03);
    }
    if (accent === 'gold' || accent === 'copper') expect(tint[1], accent).toBeLessThan(0.02);
    else expect(variables[`--aion-${accent}-subtle`], accent).toBe(editorDark()[`--aion-${accent}-subtle`]);
  }
});

test('the text and fill names carry the values of the names they replace', () => {
  for (const [, variables] of SCHEMES) {
    for (const accent of ACCENT_NAMES) expect(variables[`--aion-${accent}-text`]).toBe(variables[`--aion-${accent}-solid`]);
    for (const level of ['success', 'warning', 'error', 'info']) {
      expect(variables[`--aion-status-${level}-fill`]).toBe(variables[`--aion-status-${level}-solid`]);
      expect(variables[`--aion-status-${level}-on-fill`]).toBe(variables[`--aion-status-${level}-on-solid`]);
    }
  }
});

test('every fill carries its own label above the floor', () => {
  for (const [name, variables] of SCHEMES) {
    for (const key of [...ACCENT_NAMES, 'status-success', 'status-warning', 'status-error', 'status-info']) {
      const ratio = contrastEmitted(hexToOklch(variables[`--aion-${key}-on-fill`]!), hexToOklch(variables[`--aion-${key}-fill`]!));
      expect(ratio, `${name} ${key}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
    }
  }
});

// Equal specificity, so the order in the sheet is what decides.
test('a disabled control beats gold, and gold beats the plain hover', () => {
  const at = (selector: string): number => {
    expect(rule(selector)).toBeTruthy();
    return sheet.indexOf(`${selector} {`);
  };
  const primary = ':is(button, input)[data-variant="primary"]';
  const disabled = ':is(button, input, textarea, select):disabled';
  expect(at(disabled)).toBeGreaterThan(at(primary));
  expect(at(`${primary}:hover:not(:disabled)`)).toBeGreaterThan(at(`:is(${PLAIN_BUTTON}):hover:not(:disabled)`));
  for (const name of ['--aion-bg-disabled', '--aion-fg-disabled']) expect(rule(disabled)).toContain(name);
  expect(rule(':is(input, textarea):disabled::placeholder')).toContain('var(--aion-fg-disabled)');
  expect(at(':is(input, textarea):disabled::placeholder')).toBeGreaterThan(at('::placeholder'));
});

test('a floating layer stands above a card, behind a scrim that dims the page', () => {
  expect(rule('dialog, [popover]')).toContain('background-color: var(--aion-bg-popover)');
  expect(rule('dialog, [popover]')).toContain('var(--aion-shadow)');
  expect(rule('dialog::backdrop')).toContain('var(--aion-bg-scrim)');
  for (const [name, variables] of SCHEMES) {
    const colour = (key: string): Oklch => hexToOklch(variables[`--aion-bg-${key}`]!);
    expect(colour('popover')[0], name).toBeGreaterThan(colour('raised')[0]);
    expect(colour('sunken')[0], name).toBeLessThan(colour('page')[0]);
    expect(distanceEmitted(colour('sunken'), colour('page')), name).toBeGreaterThanOrEqual(0.03);
    expect(distanceEmitted(over(variables['--aion-bg-scrim']!, colour('page')), colour('page')), name).toBeGreaterThanOrEqual(0.03);
  }
});

test('a dark sidebar shows against the page', () => {
  const variables = dark();
  expect(distanceEmitted(hexToOklch(variables['--aion-bg-surface']!), hexToOklch(variables['--aion-bg-page']!))).toBeGreaterThanOrEqual(0.03);
});

test('dim text clears the floor on every ground the README promises it on', () => {
  for (const [name, variables] of SCHEMES) {
    for (const surface of ['page', 'surface', 'raised']) {
      const ratio = contrastEmitted(hexToOklch(variables['--aion-fg-dim']!), hexToOklch(variables[`--aion-bg-${surface}`]!));
      expect(ratio, `${name} ${surface}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
    }
  }
});

test('the editor maps hold editor values under the same names, and none of the names a page adds', () => {
  for (const [editor, web] of [[editorDark(), dark()], [editorLight(), light()]] as const) {
    for (const [name, value] of Object.entries(editor)) {
      expect(web, name).toHaveProperty(name);
      expect(value, name).not.toBe('');
    }
    for (const line of ['hairline', 'divider']) expect(opaque(editor[`--aion-border-${line}`]!)).toBe(true);
    for (const name of ['--aion-bg-popover', '--aion-bg-selected', '--aion-shadow']) expect(editor).not.toHaveProperty(name);
  }
});

test('surfaces and borders get a short Tailwind name, except the three shadcn/ui owns', () => {
  expect(tailwind).toContain('--background-color-raised: var(--aion-bg-raised);');
  expect(tailwind).toContain('--border-color-hairline: var(--aion-border-hairline);');
  for (const taken of ['--background-color-input', '--background-color-popover', '--text-color-primary']) {
    expect(tailwind).not.toContain(taken);
  }
});

test('the main button brightens on hover in Dark and deepens in Light', () => {
  const step = (variables: Record<string, string>): number =>
    hexToOklch(variables['--aion-gold-fill-hover']!)[0] - hexToOklch(variables['--aion-gold-fill']!)[0];
  expect(step(dark())).toBeGreaterThan(0.02);
  expect(step(light())).toBeLessThan(-0.02);
});

test('error text clears the floor on every Light ground a form or menu uses', () => {
  const variables = light();
  for (const surface of [...DEPTH, 'input']) {
    const ratio = contrastEmitted(hexToOklch(variables['--aion-status-error-text']!), hexToOklch(variables[`--aion-bg-${surface}`]!));
    expect(ratio, surface).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
  }
});

test('the button of a file field shows inside the field, and dims with it', () => {
  expect(rule('::file-selector-button')).toContain('background-color: var(--aion-bg-surface)');
  expect(rule('::file-selector-button')).toContain('var(--aion-border-ui)');
  expect(sheet).toContain(':disabled::file-selector-button { background-color: transparent; border-color: var(--aion-border-hairline); }');
  expect(sheet.indexOf(':disabled::file-selector-button')).toBeGreaterThan(sheet.indexOf('  ::file-selector-button {'));
  for (const [name, variables] of SCHEMES) {
    expect(distanceEmitted(hexToOklch(variables['--aion-bg-surface']!), hexToOklch(variables['--aion-bg-input']!)), name).toBeGreaterThanOrEqual(0.03);
  }
});
