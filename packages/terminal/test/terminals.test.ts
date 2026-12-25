import { readFileSync } from 'node:fs';
import { parse as parsePlist } from 'plist';
import { parse as parseToml } from 'smol-toml';
import { describe, expect, test } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { ANSI_ORDER } from '@sltsh/aion-tokens';
import { SCHEME_NAME, terminalColours } from '../src/colours.js';
import { PORTS } from '../src/ports.js';

/** The colours a file really holds, read back by slot number, so a swapped pair of names fails. */
interface Read { readonly background: string; readonly foreground: string; readonly cursor?: string; readonly selection: string; readonly slots: readonly string[] }
type Table = Record<string, Record<string, string>>;

const lines = (source: string, separator: string): Map<string, string> => new Map(source.split('\n')
  .filter((line) => line && !line.startsWith('#')).map((line) => {
    const at = line.indexOf(separator);
    return [line.slice(0, at), line.slice(at + separator.length)];
  }));
const NAMES = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'] as const;
const WINDOWS = ['black', 'red', 'green', 'yellow', 'blue', 'purple', 'cyan', 'white',
  'brightBlack', 'brightRed', 'brightGreen', 'brightYellow', 'brightBlue', 'brightPurple', 'brightCyan', 'brightWhite'];
const BASE24 = ['base00', 'base08', 'base0B', 'base0A', 'base0D', 'base0E', 'base0C', 'base05',
  'base03', 'base12', 'base14', 'base13', 'base16', 'base17', 'base15', 'base07'];

const READERS: Record<string, (source: string, name: string) => Read> = {
  'windows-terminal': (source, name) => {
    const found = (JSON.parse(source) as { schemes: Record<string, string>[] }).schemes.find((one) => one['name'] === name)!;
    return {
      background: found['background']!, foreground: found['foreground']!, cursor: found['cursorColor']!,
      selection: found['selectionBackground']!, slots: WINDOWS.map((slot) => found[slot]!),
    };
  },
  ghostty: (source) => {
    const palette = source.split('\n').filter((line) => line.startsWith('palette = ')).map((line) => line.slice(10).split('='));
    const set = lines(source, ' = ');
    return {
      background: set.get('background')!, foreground: set.get('foreground')!, cursor: set.get('cursor-color')!,
      selection: set.get('selection-background')!,
      slots: palette.sort((a, b) => Number(a[0]) - Number(b[0])).map(([, colour]) => colour!),
    };
  },
  kitty: (source) => {
    const set = lines(source, ' ');
    return {
      background: set.get('background')!, foreground: set.get('foreground')!, cursor: set.get('cursor')!,
      selection: set.get('selection_background')!, slots: ANSI_ORDER.map((_, index) => set.get(`color${index}`)!),
    };
  },
  alacritty: (source) => {
    const { colors } = parseToml(source) as unknown as { colors: Table };
    return {
      background: colors['primary']!['background']!, foreground: colors['primary']!['foreground']!,
      cursor: colors['cursor']!['cursor']!, selection: colors['selection']!['background']!,
      slots: ['normal', 'bright'].flatMap((row) => NAMES.map((name) => colors[row]![name]!)),
    };
  },
  wezterm: (source) => {
    const { colors } = parseToml(source) as unknown as { colors: Record<string, string> & { ansi: string[]; brights: string[] } };
    return {
      background: colors['background']!, foreground: colors['foreground']!, cursor: colors['cursor_bg']!,
      selection: colors['selection_bg']!, slots: [...colors.ansi, ...colors.brights],
    };
  },
  iterm2: (source) => {
    const preset = parsePlist(source) as unknown as Record<string, Record<string, number>>;
    const colour = (key: string): string => `#${['Red', 'Green', 'Blue'].map((channel) =>
      Math.round(preset[`${key} Color`]![`${channel} Component`]! * 255).toString(16).padStart(2, '0')).join('')}`;
    return {
      background: colour('Background'), foreground: colour('Foreground'), cursor: colour('Cursor'),
      selection: colour('Selection'), slots: ANSI_ORDER.map((_, index) => colour(`Ansi ${index}`)),
    };
  },
  base24: (source) => {
    const { palette } = parseYaml(source) as { palette: Record<string, string> };
    return { background: palette['base00']!, foreground: palette['base05']!, selection: palette['base02']!, slots: BASE24.map((key) => palette[key]!) };
  },
};

describe.each(Object.keys(READERS))('%s', (id) => {
  test.each(['dark', 'light'] as const)('holds the %s terminal colours in the right slots', (scheme) => {
    const file = PORTS.find((port) => port.id === id)!.files.find(({ schemes, download }) => download && schemes.includes(scheme))!;
    const found = READERS[id]!(readFileSync(new URL(`../../../${file.path}`, import.meta.url), 'utf8'), SCHEME_NAME[scheme]);
    const { background, foreground, cursor, selection, slots } = terminalColours(scheme);
    // Base24 has no cursor, slot 0 is the background, and one key is both slot 7 and the default text.
    const [cursorIn, black, white] = id === 'base24' ? [undefined, background, foreground] : [cursor, slots.black, slots.white];
    expect(found).toEqual({
      background, foreground, cursor: cursorIn, selection, slots: ANSI_ORDER.map((slot) => ({ ...slots, black, white })[slot]),
    });
  });
});

test('every port measured as a terminal is read back', () => {
  const terminals = PORTS.filter((port) => port.pairs('dark').some(({ name }) => name === 'cursorText on cursor'));
  expect(terminals.length).toBeGreaterThan(0);
  for (const { id } of terminals) expect(Object.keys(READERS)).toContain(id);
});
