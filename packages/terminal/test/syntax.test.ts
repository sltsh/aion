import { readFileSync } from 'node:fs';
import { parse as parsePlist } from 'plist';
import { describe, expect, test } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { buildSchemePalette, hex } from '@sltsh/aion-tokens';
import type { ColourScheme, SyntaxRole } from '@sltsh/aion-tokens';
import { PORTS } from '../src/ports.js';

type Role = SyntaxRole | 'comment' | 'text' | 'background';

const wanted = (scheme: ColourScheme, role: Role): string => {
  const { neutral, comment, syntax } = buildSchemePalette(scheme);
  return hex({ ...syntax, comment, text: neutral.textSecondary, background: neutral.editor }[role]);
};
const written = (id: string, scheme: ColourScheme): string => {
  const { path } = PORTS.find((port) => port.id === id)!.files.find(({ schemes }) => schemes.includes(scheme))!;
  return readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');
};

// What the Base16 styling guide says each key is for.
const BASE16: Record<string, Role> = {
  base00: 'background', base03: 'comment', base05: 'text', base08: 'variable', base09: 'number', base0A: 'type',
  base0B: 'string', base0C: 'escape', base0D: 'function', base0E: 'keyword',
};

// Scopes that Sublime's grammars, and so bat and delta, put on ordinary code.
const SCOPES: Record<string, Role> = {
  comment: 'comment', variable: 'variable', 'constant.numeric': 'number', 'entity.name.class': 'type', string: 'string',
  'keyword.operator': 'operator', 'entity.name.function': 'function', keyword: 'keyword', storage: 'keyword',
};

describe.each(['dark', 'light'] as const)('%s', (scheme) => {
  test.each(Object.entries(BASE16))('Base16 %s is the %s colour', (key, role) => {
    expect((parseYaml(written('base16', scheme)) as { palette: Record<string, string> }).palette[key]).toBe(wanted(scheme, role));
  });

  const { settings: [globals, ...rules] } = parsePlist(written('tmtheme', scheme)) as unknown as {
    settings: { scope?: string; settings: Record<string, string> }[];
  };
  test('tmTheme opens with the editor colours', () => {
    expect(globals!.scope).toBeUndefined();
    expect(globals!.settings).toMatchObject({ background: wanted(scheme, 'background'), foreground: wanted(scheme, 'text') });
  });
  test.each(Object.entries(SCOPES))('tmTheme %s is the %s colour', (scope, role) => {
    const found = rules.filter((rule) => rule.scope!.split(', ').includes(scope));
    expect(found.map(({ settings }) => settings['foreground'])).toEqual([wanted(scheme, role)]);
  });
});
