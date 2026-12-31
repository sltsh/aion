import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { buildPalette, flatten, lightPalette } from '../src/index.js';
import { finished } from '../src/finished.js';
import { search } from '../src/search.js';

afterEach(() => {
  vi.doUnmock('../src/finished.js');
  vi.doUnmock('../src/search.js');
  vi.resetModules();
});

test('the stored colours are the ones the search finds', () => {
  expect(finished, 'run pnpm run build:tokens and commit src/finished.ts').toEqual(search());
});

test('the search does not depend on the stored colours', async () => {
  const zeroed = (value: unknown): unknown => typeof value === 'number' ? 0
    : Array.isArray(value) ? value.map(zeroed)
      : Object.fromEntries(Object.entries(value as object).map(([key, child]) => [key, zeroed(child)]));
  vi.resetModules();
  vi.doMock('../src/finished.js', () => ({ finished: zeroed(finished) }));
  const { search: fresh } = await import('../src/search.js');
  expect(fresh()).toEqual(finished);
});

test('importing the package does not load the search', async () => {
  vi.resetModules();
  vi.doMock('../src/search.js', () => { throw new Error('the search was loaded'); });
  await expect(import('../src/index.js')).resolves.toHaveProperty('lightPalette');
});

test('palette.json holds the hex of both editor palettes', () => {
  const root = new URL('../', import.meta.url);
  const { exports, files } = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
  expect(files).toContain('palette.json');
  const palette = JSON.parse(readFileSync(new URL(exports['./palette.json'], root), 'utf8'));
  const leaves = (value: unknown, prefix = ''): Record<string, string> => typeof value === 'string'
    ? { [prefix]: value }
    : Object.assign({}, ...Object.entries(value as object)
      .map(([key, child]) => leaves(child, prefix ? `${prefix}.${key}` : key)));
  expect(leaves(palette)).toEqual(flatten({ dark: buildPalette(), light: lightPalette }));
});
