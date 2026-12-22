export const REPO = 'https://github.com/sltsh/aion';
export const MARKETPLACE = 'https://marketplace.visualstudio.com/items?itemName=sltsh.aion-theme';
export const COMMAND = 'code --install-extension sltsh.aion-theme';
/** VS Code for the Web opens the published extension on sample files, with nothing to install. */
export const PREVIEW = 'https://vscode.dev/theme/sltsh.aion-theme';

export const SHELL = {
  skip: 'Skip to content', home: 'Aion, top of page', navigation: 'Main', footerNavigation: 'Footer',
  github: 'Aion on GitHub', darkName: 'Aion', lightName: 'Aion Light',
  nav: [{ id: 'install', label: 'Get Aion' }, { id: 'palette', label: 'Palette' }, { id: 'why', label: 'Why' }],
  toggle: { dark: { label: 'Dark', name: 'Switch to dark' }, light: { label: 'Light', name: 'Switch to light' } },
  footer: [
    { href: REPO, label: 'GitHub' }, { href: `${REPO}/blob/main/DESIGN.md`, label: 'Design notes' }, { href: 'https://slt.sh/', label: 'slt.sh' },
  ],
  licence: 'MIT licensed. Fonts: Archivo and Monaspace Neon, SIL OFL 1.1.',
} as const;

export const CONTENT = {
  copy: { label: 'Copy', copied: 'Copied', success: 'Copied to clipboard', failed: 'Could not copy. Select and copy the text instead.' },
  intro: { label: 'Aion syntax colours', wordmark: 'Aion', skip: 'Any key skips' },
  hero: {
    headline: ['Your code is', 'the deepest thing', 'on the screen.'],
    sub: 'Aion is a free colour theme for your editor, terminal and notes. Dark and light.',
    install: 'Install for VS Code', preview: 'Try it in your browser', apps: 'All apps',
    slider: 'Share of the hero shown in the other scheme', darkName: SHELL.darkName, lightName: SHELL.lightName,
  },
  editor: {
    project: 'tidal', file: 'tide', ownFile: 'yours', branch: 'main', files: 'Sample files', language: 'Language',
    field: 'Code to show in Aion', own: 'Use your own code', ready: 'Selected. Now paste', privacy: 'Your code stays on this page',
    selected: 'The sample is selected. Paste your code.',
    failed: (language: string): string => `${language} colours could not be loaded. Your code is shown without them.`,
  },
  palette: {
    strip: 'How much of the code above each colour paints',
    title: 'What your code is made of',
    lede: 'Eight colours, and how much of the code above each one paints. Click a value to copy it.',
    roles: { keyword: 'Keywords', function: 'Functions', type: 'Types', string: 'Strings', number: 'Numbers', variable: 'Variables', operator: 'Operators', comment: 'Comments' },
    neutrals: 'Backgrounds, borders and text',
    all: (count: number): string => `All ${count} colours by name`,
    copy: (name: string, scheme: string, hex: string): string => `Copy ${name} in ${scheme}, ${hex}`,
  },
  install: { title: 'One Aion for all your apps' },
  scenes: {
    python: 'tide.py', shell: '~/tidal',
    session: [
      [['green', '~/tidal'], ['blue', ' main'], ['brightBlack', ' $'], ['white', ' git status']],
      [['white', 'On branch '], ['cyan', 'main']],
      [['red', '  modified:   src/tide.ts']],
      [['green', '  new file:   test/tide.test.ts']],
      [['green', '~/tidal'], ['brightBlack', ' $'], ['white', ' node --test']],
      [['green', '✔'], ['white', ' predicts the next high water '], ['brightBlack', '(2.1ms)']],
      [['yellow', '⚠'], ['white', ' 1 test skipped · '], ['magenta', 'tests 5'], ['white', ' · '], ['brightGreen', 'pass 5'], ['white', ' · '], ['brightRed', 'fail 0']],
    ],
    notes: {
      vault: 'Tidal', files: ['Field notes', 'Stations', 'Reading list', 'Ideas'], title: 'Field notes',
      before: 'High water at the harbour was early again. See', link: 'Stations', after: 'for the last reading.', tag: '#tides',
      heading: 'To check', done: 'Compare with last week', open: 'Ask about the new gauge', quote: 'The moon keeps better time than the clock tower.',
    },
  },
  why: {
    title: 'Why it exists',
    body: 'Aion keeps the colours many people already know: blue functions, green strings, violet keywords. Comments are often too faint in themes like that. In Aion you can read them.',
  },
  how: {
    title: 'How it was made',
    body: 'Every colour is defined once and generated for each app, so they all match. A check runs on every change and stops text that is too faint to read.',
  },
  close: { title: 'Now put it in your editor.', name: 'Aion is Ancient Greek for an age, a span of existence.' },
} as const;

export type AppId = 'vscode' | 'obsidian' | 'terminal' | 'openvsx' | 't3code' | 'ovis' | 'css';
export interface App {
  readonly id: AppId;
  readonly name: string;
  readonly action: string;
  readonly href: string;
  /** The schemes this app gets. Its picture shows no other. */
  readonly schemes: readonly ('dark' | 'light')[];
  /** What to do after the click, where the destination does not say. */
  readonly next?: string;
  readonly guide?: { readonly label: string; readonly href: string };
}
const BOTH = ['dark', 'light'] as const;
export const APPS: readonly App[] = [
  { id: 'vscode', name: 'VS Code', action: 'Install for VS Code', href: MARKETPLACE, schemes: BOTH },
  { id: 'obsidian', name: 'Obsidian', action: 'Get it for Obsidian', href: 'https://community.obsidian.md/themes/aion', schemes: BOTH },
  {
    id: 'terminal', name: 'Windows Terminal', action: 'Download the theme', href: '/downloads/aion.json', schemes: ['dark'],
    next: 'Dark only. Save the file in your Fragments folder, then restart Terminal.',
    guide: { label: 'Find the folder', href: `${REPO}/blob/main/packages/terminal/README.md#fragment-extension-no-settings-edit` },
  },
  { id: 'openvsx', name: 'Cursor, Windsurf, VSCodium', action: 'Get it on Open VSX', href: 'https://open-vsx.org/extension/sltsh/aion-theme', schemes: BOTH },
  { id: 't3code', name: 'T3 Code', action: 'Download the theme', href: '/downloads/aion-t3code.json', schemes: BOTH, next: 'Import it under Appearance, Add theme.' },
  { id: 'ovis', name: 'Ovis', action: 'Download the theme', href: '/downloads/aion-ovis.json', schemes: BOTH, next: 'Import it under Appearance, Theme file.' },
  { id: 'css', name: 'CSS and Tailwind', action: 'Open on npm', href: 'https://www.npmjs.com/package/@sltsh/aion-css', schemes: BOTH, next: 'Use the same colours in your own site.' },
];
