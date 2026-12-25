import type { ColourScheme } from '@sltsh/aion-tokens';
import { alacrittyPairs, alacrittyTheme } from './alacritty.js';
import { terminalPairs } from './colours.js';
import { ghosttyTheme } from './ghostty.js';
import { herdrConfig, herdrPairs, HERDR_VERSION } from './herdr.js';
import { itermPairs, itermPreset } from './iterm2.js';
import { kittyPairs, kittyTheme } from './kitty.js';
import { ovisPairs, ovisTheme } from './ovis.js';
import { json } from './port.js';
import type { Port, PortFile } from './port.js';
import { fragment, settingsSnippet } from './scheme.js';
import { shikiPairs, shikiTheme, tmTheme, tmThemePairs } from './syntax.js';
import { t3codePairs, t3codeTheme, T3CODE_VERSION } from './t3code.js';
import { tintedPairs, tintedScheme } from './tinted.js';
import { weztermScheme } from './wezterm.js';

const BOTH = ['dark', 'light'] as const;

/** One file a scheme, for an app whose theme file holds a single scheme. */
const each = (file: (name: 'aion' | 'aion-light', scheme: ColourScheme) => Omit<PortFile, 'schemes'>): PortFile[] =>
  BOTH.map((scheme) => ({ ...file(scheme === 'dark' ? 'aion' : 'aion-light', scheme), schemes: [scheme] }));

export const PORTS: readonly Port[] = [
  {
    id: 'windows-terminal',
    name: 'Windows Terminal',
    checked: 'Windows Terminal, dark only',
    pairs: terminalPairs,
    files: [
      {
        path: 'packages/terminal/fragments/aion.json', download: 'aion-windows-terminal.json', formerly: 'aion.json',
        schemes: BOTH, format: 'json', render: () => json(fragment()),
      },
      { path: 'packages/terminal/snippets/settings.json', schemes: BOTH, format: 'json', render: () => json(settingsSnippet()) },
    ],
  },
  {
    id: 'ghostty',
    name: 'Ghostty',
    checked: 'Ghostty 1.4.0',
    pairs: terminalPairs,
    files: each((name, scheme) => ({
      path: `packages/terminal/ghostty/${name}`, download: `${name}-ghostty`, format: 'conf', render: () => ghosttyTheme(scheme),
    })),
  },
  {
    id: 'kitty',
    name: 'kitty',
    checked: 'kitty 0.51.1',
    pairs: kittyPairs,
    files: each((name, scheme) => ({
      path: `packages/terminal/kitty/${name}.conf`, download: `${name}-kitty.conf`, format: 'conf', render: () => kittyTheme(scheme),
    })),
  },
  {
    id: 'alacritty',
    name: 'Alacritty',
    checked: 'Alacritty 0.13.2 and 0.15.1',
    pairs: alacrittyPairs,
    files: each((name, scheme) => ({
      path: `packages/terminal/alacritty/${name}.toml`, download: `${name}-alacritty.toml`, format: 'toml', render: () => alacrittyTheme(scheme),
    })),
  },
  {
    id: 'wezterm',
    name: 'WezTerm',
    checked: 'WezTerm 20240203',
    pairs: terminalPairs,
    files: each((name, scheme) => ({
      path: `packages/terminal/wezterm/${name}.toml`, download: `${name}-wezterm.toml`, format: 'toml', render: () => weztermScheme(scheme),
    })),
  },
  {
    id: 'iterm2',
    name: 'iTerm2',
    checked: 'Not opened in iTerm2 yet',
    pairs: itermPairs,
    files: each((name, scheme) => ({
      path: `packages/terminal/iterm2/${name}.itermcolors`, download: `${name}.itermcolors`, format: 'plist', render: () => itermPreset(scheme),
    })),
  },
  {
    id: 'herdr',
    name: 'Herdr',
    checked: `Herdr ${HERDR_VERSION}`,
    pairs: herdrPairs,
    files: [{ path: 'packages/terminal/herdr/aion.toml', download: 'aion-herdr.toml', schemes: BOTH, format: 'toml', render: herdrConfig }],
  },
  {
    id: 'ovis',
    name: 'Ovis',
    checked: 'The Ovis demo',
    pairs: ovisPairs,
    files: [{ path: 'packages/terminal/ovis/aion.json', download: 'aion-ovis.json', schemes: BOTH, format: 'json', render: () => json(ovisTheme()) }],
  },
  {
    id: 't3code',
    name: 'T3 Code',
    checked: `T3 Code ${T3CODE_VERSION}`,
    pairs: t3codePairs,
    files: [{ path: 'packages/terminal/t3code/aion.json', download: 'aion-t3code.json', schemes: BOTH, format: 'json', render: () => json(t3codeTheme()) }],
  },
  {
    id: 'tmtheme',
    name: 'bat, delta and Sublime Text',
    checked: 'bat 0.27.0, delta 0.25.0',
    pairs: tmThemePairs,
    files: each((name, scheme) => ({
      path: `packages/terminal/tmtheme/${name}.tmTheme`, download: `${name}.tmTheme`, format: 'plist', render: () => tmTheme(scheme),
    })),
  },
  {
    id: 'base16',
    name: 'Base16',
    guide: 'Base16 and Base24',
    checked: 'Tinty 0.35.0',
    pairs: tintedPairs('base16'),
    files: each((name, scheme) => ({
      path: `packages/terminal/base16/${name}.yaml`, download: `${name}-base16.yaml`, format: 'yaml', render: () => tintedScheme('base16', scheme),
    })),
  },
  {
    id: 'base24',
    name: 'Base24',
    guide: 'Base16 and Base24',
    checked: 'Tinty 0.35.0',
    pairs: tintedPairs('base24'),
    files: each((name, scheme) => ({
      path: `packages/terminal/base24/${name}.yaml`, download: `${name}-base24.yaml`, format: 'yaml', render: () => tintedScheme('base24', scheme),
    })),
  },
  {
    id: 'shiki',
    name: 'Shiki',
    checked: 'Shiki 4.8.2',
    pairs: shikiPairs,
    files: each((name, scheme) => ({
      path: `packages/css/shiki/${name}.json`, npm: `@sltsh/aion-css/shiki/${name}.json`, format: 'json', render: () => shikiTheme(scheme),
    })),
  },
];

export const guideHeading = ({ name, guide }: Port): string => guide ?? name;

/** The anchor GitHub gives a heading. */
const anchor = (heading: string): string => heading.toLowerCase().replace(/[^\w\s-]/g, '').replaceAll(' ', '-');

/** What the site and the documents read, without building this package first. */
export const manifest = () => PORTS.map((port) => ({
  id: port.id,
  name: port.name,
  guide: anchor(guideHeading(port)),
  checked: port.checked,
  files: port.files.map(({ path, download, formerly, npm, schemes }) => ({ path, download, formerly, npm, schemes })),
}));

export const MANIFEST_PATH = 'packages/terminal/ports.json';
