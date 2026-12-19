import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { CONTRAST_FLOOR, NON_TEXT_FLOOR, contrastEmitted, hexToOklch } from '@sltsh/aion-tokens';
import { ovisSeeds, ovisTheme } from '../src/ovis.js';

const KEYS = [...'0123456789ABCDEF'].map((digit) => `base0${digit}`);
const ACCENT_SEEDS = ['base08', 'base09', 'base0A', 'base0B', 'base0C', 'base0D', 'base0E'];

test('the committed Ovis theme matches the generated theme', () => {
  const onDisk = readFileSync(new URL('../ovis/aion.json', import.meta.url), 'utf8');
  expect(onDisk).toBe(`${JSON.stringify(ovisTheme(), null, 2)}\n`);
});

describe.each(['dark', 'light'] as const)('the %s side', (scheme) => {
  const seeds = ovisSeeds(scheme);
  const ratio = (foreground: string, surface: string): number =>
    contrastEmitted(hexToOklch(seeds[foreground]!), hexToOklch(seeds[surface]!));

  test('holds all sixteen seeds as six-digit hex', () => {
    expect(Object.keys(seeds)).toEqual(KEYS);
    for (const [key, value] of Object.entries(seeds)) expect(value, key).toMatch(/^#[0-9a-f]{6}$/);
  });

  test('text and accents clear the text floor on every surface', () => {
    for (const surface of ['base00', 'base01', 'base02']) {
      for (const seed of ['base05', ...ACCENT_SEEDS]) {
        expect(ratio(seed, surface), `${seed} on ${surface}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
      }
    }
  });

  test('dim text clears the text floor off a selected row, and the idle dot its own everywhere', () => {
    for (const surface of ['base00', 'base01']) {
      expect(ratio('base04', surface), `base04 on ${surface}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
    }
    for (const surface of ['base00', 'base01', 'base02']) {
      expect(ratio('base03', surface), `base03 on ${surface}`).toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
    }
  });
});
