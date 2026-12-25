import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse as parsePlist } from 'plist';
import { parse as parseToml } from 'smol-toml';
import { describe, expect, test } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { contrastEmitted, hexToOklch } from '@sltsh/aion-tokens';
import { json } from '../src/port.js';
import type { PortFile } from '../src/port.js';
import { MANIFEST_PATH, PORTS, guideHeading, manifest } from '../src/ports.js';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const read = (path: string): string => readFileSync(`${root}${path}`, 'utf8');
const files = PORTS.flatMap((port) => port.files);

const PARSERS: Record<PortFile['format'], (source: string) => unknown> = {
  json: JSON.parse,
  toml: parseToml,
  yaml: (source) => parseYaml(source, { strict: true }),
  plist: parsePlist,
  // Ghostty and kitty read one `key value` or `key = value` pair a line.
  conf: (source) => {
    const lines = source.split('\n').filter((line) => line && !line.startsWith('#'));
    for (const line of lines) expect(line).toMatch(/^[a-z][\w-]*(?: = | )\S.*$/);
    return lines;
  },
};

describe('the registry', () => {
  test('names every port, path and download once', () => {
    const names = files.flatMap(({ download, formerly }) => [download, formerly]).filter(Boolean);
    for (const list of [PORTS.map((port) => port.id), files.map((file) => file.path), names]) {
      expect(new Set(list).size).toBe(list.length);
    }
  });

  test('is written to the manifest the site, the documents and the release read', () => {
    expect(read(MANIFEST_PATH)).toBe(json(manifest()));
  });

  test('owns every file in the directories it writes to, so a dropped port leaves nothing behind', () => {
    const owned = new Set(files.map((file) => file.path));
    for (const directory of new Set(files.map((file) => file.path.replace(/[^/]+$/, '')))) {
      for (const name of readdirSync(`${root}${directory}`)) expect(owned, `${directory}${name}`).toContain(`${directory}${name}`);
    }
  });
});

describe.each(PORTS)('$name', (port) => {
  test('has an installation guide in the README', () => {
    expect(read('packages/terminal/README.md').split('\n')).toContain(`## ${guideHeading(port)}`);
  });

  test.each(port.files)('$path matches the tokens and parses', ({ path, render, format }) => {
    const source = read(path);
    expect(source).toBe(render());
    expect(source.endsWith('\n')).toBe(true);
    expect(PARSERS[format](source)).toBeTruthy();
  });

  test('ships Aion and Aion Light', () => {
    expect([...new Set(port.files.flatMap((file) => file.schemes))].sort()).toEqual(['dark', 'light']);
  });

  test('text and edges clear their floors on every surface they land on', () => {
    for (const scheme of ['dark', 'light'] as const) {
      const pairs = port.pairs(scheme);
      expect(pairs.length, scheme).toBeGreaterThan(0);
      for (const { name, foreground, background, floor } of pairs) {
        expect(contrastEmitted(hexToOklch(foreground), hexToOklch(background)), `${scheme}: ${name}`).toBeGreaterThanOrEqual(floor);
      }
    }
  });
});
