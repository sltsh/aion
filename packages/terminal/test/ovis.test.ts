import { expect, test } from 'vitest';
import { ovisSeeds } from '../src/ovis.js';

const KEYS = [...'0123456789ABCDEF'].map((digit) => `base0${digit}`);

test.each(['dark', 'light'] as const)('the %s side holds all sixteen seeds as six-digit hex', (scheme) => {
  const seeds = ovisSeeds(scheme);
  expect(Object.keys(seeds)).toEqual(KEYS);
  for (const [key, value] of Object.entries(seeds)) expect(value, key).toMatch(/^#[0-9a-f]{6}$/);
});
