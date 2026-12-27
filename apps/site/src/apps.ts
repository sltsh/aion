import { COMMAND, MARKETPLACE, REPO } from './content.js';
import type { Port } from './downloads.js';

/** The seven accents of the palette. An app's own stays on its button. */
export type Hue = 'blue' | 'violet' | 'green' | 'coral' | 'gold' | 'teal' | 'copper';
/** The pictures beside the steps. Apps of one kind share a drawn one. */
export const PICTURES = { vscode: 'blue', obsidian: 'violet', terminal: 'green', openvsx: 'coral', editor: 'coral', t3code: 'gold', ovis: 'teal', css: 'copper' } as const satisfies Record<string, Hue>;
export type PictureId = keyof typeof PICTURES;

export const KINDS = ['Editors', 'Terminals and tools', 'Notes and agents', 'Your own site', 'Shared formats'] as const;
export type Kind = (typeof KINDS)[number];

/** What to do, and the text to copy where there is any. A test finds each copied text in a README. */
export type Step = readonly [does: string, copy?: string];
export interface App {
  /** Also its address on the page: `/#ghostty`. */
  readonly id: string;
  readonly name: string;
  readonly kind: Kind;
  readonly picture: PictureId;
  /** Where the app gets Aion, when that is a store. */
  readonly store?: { readonly label: string; readonly href: string };
  /** The entry in `packages/terminal/ports.json` with its files. */
  readonly port?: string;
  readonly steps: readonly Step[];
  readonly guide?: string;
  /** Other names a visitor may type. */
  readonly words?: string;
}

const readme = (path: string): string => `${REPO}/blob/main/${path}`;
const PORT_GUIDE = readme('packages/terminal/README.md'), CSS_GUIDE = readme('packages/css/README.md');
const OPEN_VSX = 'https://open-vsx.org/extension/sltsh/aion-theme', NPM = 'https://www.npmjs.com/package/@sltsh/aion-css';
const PICK_THEME: Step = ['Choose Aion or Aion Light under Preferences: Color Theme.'];
const PACKAGE = 'npm install @sltsh/aion-css';
const tinty = (system: 'base16' | 'base24'): string => `dir=~/.local/share/tinted-theming/tinty/custom-schemes/${system}
mkdir -p "$dir"
curl -fL https://aion.slt.sh/downloads/aion-${system}.yaml -o "$dir/aion.yaml"
tinty apply ${system}-aion`;

const openVsx = (id: string, name: string): App => ({
  id, name, kind: 'Editors', picture: 'openvsx', store: { label: 'Get it on Open VSX', href: OPEN_VSX },
  steps: [[`Or search for Aion in the extensions view of ${name}.`], PICK_THEME],
});
const shared = (system: 'base16' | 'base24', picture: PictureId, use: string): App => ({
  id: system, name: system === 'base16' ? 'Base16' : 'Base24', kind: 'Shared formats', picture, port: system, words: 'tinted theming tinty',
  steps: [[`${use} With Tinty, save it as a custom scheme and apply it.`, tinty(system)]],
});

export const APPS: readonly App[] = [
  { id: 'vscode', name: 'VS Code', kind: 'Editors', picture: 'vscode', words: 'visual studio code', store: { label: 'Install for VS Code', href: MARKETPLACE }, steps: [['Or install it from a terminal.', COMMAND], PICK_THEME] },
  openVsx('cursor', 'Cursor'),
  openVsx('windsurf', 'Windsurf'),
  openVsx('vscodium', 'VSCodium'),
  { id: 'sublime-text', name: 'Sublime Text', kind: 'Editors', picture: 'editor', port: 'tmtheme', steps: [['Save both files in Packages/User.'], ['Run UI: Select Color Scheme and choose one.']] },
  {
    id: 'windows-terminal', name: 'Windows Terminal', kind: 'Terminals and tools', picture: 'terminal', port: 'windows-terminal', words: 'powershell cmd',
    steps: [['Save the themes where Windows Terminal looks for them.', `$target = "$env:LOCALAPPDATA\\Microsoft\\Windows Terminal\\Fragments\\sltsh"
New-Item -ItemType Directory -Force -Path $target
Invoke-WebRequest https://aion.slt.sh/downloads/aion-windows-terminal.json -OutFile "$target\\aion.json"`], ['Restart it and choose one under Settings, Profiles, Appearance, Colour scheme.']],
  },
  {
    id: 'ghostty', name: 'Ghostty', kind: 'Terminals and tools', picture: 'terminal', port: 'ghostty',
    steps: [['Save both themes.', `mkdir -p ~/.config/ghostty/themes
curl -fL https://aion.slt.sh/downloads/aion-ghostty -o ~/.config/ghostty/themes/aion
curl -fL https://aion.slt.sh/downloads/aion-light-ghostty -o ~/.config/ghostty/themes/aion-light`], ['Add this line to your Ghostty config.', 'theme = dark:aion,light:aion-light']],
  },
  {
    id: 'kitty', name: 'kitty', kind: 'Terminals and tools', picture: 'terminal', port: 'kitty',
    steps: [['Save both themes and switch to Aion.', `mkdir -p ~/.config/kitty/themes
curl -fL https://aion.slt.sh/downloads/aion-kitty.conf -o ~/.config/kitty/themes/aion.conf
curl -fL https://aion.slt.sh/downloads/aion-light-kitty.conf -o ~/.config/kitty/themes/aion-light.conf
kitten themes Aion`], ['To follow the system, pick each one in the list and save it as your dark or your light theme.', 'kitten themes']],
  },
  {
    id: 'wezterm', name: 'WezTerm', kind: 'Terminals and tools', picture: 'terminal', port: 'wezterm',
    steps: [['Save both themes.', `mkdir -p ~/.config/wezterm/colors
curl -fL https://aion.slt.sh/downloads/aion-wezterm.toml -o ~/.config/wezterm/colors/aion.toml
curl -fL https://aion.slt.sh/downloads/aion-light-wezterm.toml -o ~/.config/wezterm/colors/aion-light.toml`], ['Follow the system in your WezTerm config.', `local dark = wezterm.gui.get_appearance():find 'Dark'
config.color_scheme = dark and 'Aion' or 'Aion Light'`]],
  },
  {
    id: 'alacritty', name: 'Alacritty', kind: 'Terminals and tools', picture: 'terminal', port: 'alacritty',
    steps: [['Save the theme.', `mkdir -p ~/.config/alacritty
curl -fL https://aion.slt.sh/downloads/aion-alacritty.toml -o ~/.config/alacritty/aion.toml`], ['Import it at the top of alacritty.toml. On Alacritty 0.13, leave out the [general] line.', `[general]
import = ["~/.config/alacritty/aion.toml"]`]],
  },
  { id: 'iterm2', name: 'iTerm2', kind: 'Terminals and tools', picture: 'terminal', port: 'iterm2', words: 'mac', steps: [['Open Settings, Profiles, Colors.'], ['Under Color Presets, choose Import and pick both files. Then choose one from the same menu.']] },
  { id: 'herdr', name: 'Herdr', kind: 'Terminals and tools', picture: 'terminal', port: 'herdr', steps: [['Merge its tables into the matching sections of your config.', '~/.config/herdr/config.toml'], ['To get Aion Light when your terminal is light, turn this on.', 'auto_switch = true']] },
  {
    id: 'bat', name: 'bat', kind: 'Terminals and tools', picture: 'terminal', port: 'tmtheme',
    steps: [['Save both themes and rebuild the cache.', `mkdir -p "$(bat --config-dir)/themes"
cd "$(bat --config-dir)/themes"
curl -fLO https://aion.slt.sh/downloads/aion.tmTheme
curl -fLO https://aion.slt.sh/downloads/aion-light.tmTheme
bat cache --build`], ['Add this to your bat config.', `--theme-dark="aion"
--theme-light="aion-light"`]],
  },
  {
    id: 'delta', name: 'delta', kind: 'Terminals and tools', picture: 'terminal', words: 'git diff', guide: `${PORT_GUIDE}#bat-delta-and-sublime-text`,
    steps: [['Follow the steps for bat first. delta reads its cache.'], ['Add this to your Git config.', `[delta]
    syntax-theme = aion`]],
  },
  { id: 'obsidian', name: 'Obsidian', kind: 'Notes and agents', picture: 'obsidian', store: { label: 'Get it for Obsidian', href: 'https://community.obsidian.md/themes/aion' }, guide: readme('packages/obsidian/README.md'), steps: [['Or open Settings, Appearance, Themes, Manage in Obsidian and search for Aion.'], ['Switch between Dark and Light under Base color scheme.']] },
  { id: 't3code', name: 'T3 Code', kind: 'Notes and agents', picture: 't3code', port: 't3code', words: 't3code', steps: [['Open Settings, Appearance, Add theme and choose the file.']] },
  { id: 'ovis', name: 'Ovis', kind: 'Notes and agents', picture: 'ovis', port: 'ovis', steps: [['Open Settings, Appearance, Theme file and import it.']] },
  { id: 'css', name: 'CSS', kind: 'Your own site', picture: 'css', words: 'variables website html', store: { label: 'Open on npm', href: NPM }, guide: CSS_GUIDE, steps: [['Add the package.', PACKAGE], ['Import it in your stylesheet.', '@import "@sltsh/aion-css/aion.css";']] },
  {
    id: 'tailwind', name: 'Tailwind', kind: 'Your own site', picture: 'css', store: { label: 'Open on npm', href: NPM }, guide: `${CSS_GUIDE}#tailwind`,
    steps: [['Add the package. The variables file is in versions after 1.8.0.', PACKAGE], ['Import it after Tailwind.', `@import "tailwindcss";
@import "@sltsh/aion-css/aion.vars.css";
@import "@sltsh/aion-css/aion.theme.css";`]],
  },
  {
    id: 'shiki', name: 'Shiki', kind: 'Your own site', picture: 'editor', words: 'astro vitepress code blocks', store: { label: 'Open on npm', href: NPM }, guide: `${CSS_GUIDE}#shiki`,
    steps: [['Add the package. The Shiki themes are in versions after 1.7.0.', PACKAGE], ['Pass both themes to Shiki, Astro or VitePress.', `import aion from '@sltsh/aion-css/shiki/aion.json' with { type: 'json' };
import aionLight from '@sltsh/aion-css/shiki/aion-light.json' with { type: 'json' };`]],
  },
  shared('base16', 'editor', 'For editors and other apps with a Base16 template.'),
  shared('base24', 'terminal', 'For terminals with a Base24 template.'),
  { id: 'tmtheme', name: '.tmTheme', kind: 'Shared formats', picture: 'editor', port: 'tmtheme', words: 'textmate', steps: [['For any app that reads TextMate themes. Save the files where that app keeps its own.']] },
];

export const portGuide = (port: Port): string => `${PORT_GUIDE}#${port.guide}`;

/** Every app above, and every port that has no entry there yet, so a new one is on the site from the day it is added. */
export const listed = (ports: readonly Port[]): readonly App[] => {
  const known = new Set(['shiki', ...APPS.map((app) => app.port)]);
  return [...APPS, ...ports.filter((port) => !known.has(port.id)).map((port): App => ({ id: port.id, name: port.name, kind: 'Terminals and tools', picture: 'terminal', port: port.id, steps: [] }))];
};
