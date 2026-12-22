export const REPO = 'https://github.com/sltsh/aion';
export const MARKETPLACE = 'https://marketplace.visualstudio.com/items?itemName=sltsh.aion-theme';
export const COMMAND = 'code --install-extension sltsh.aion-theme';
/** VS Code for the Web opens the published extension on sample files, with nothing to install. */
export const PREVIEW = 'https://vscode.dev/theme/sltsh.aion-theme';

export const SHELL = {
  skip: 'Skip to content', home: 'Aion, top of page', navigation: 'Main', footerNavigation: 'Footer',
  github: 'Aion on GitHub', darkName: 'Aion', lightName: 'Aion Light',
  nav: [{ id: 'install', label: 'Get Aion' }, { id: 'palette', label: 'Palette' }],
  toggle: { dark: 'Switch to dark', light: 'Switch to light' },
  footer: [
    { href: REPO, label: 'GitHub', icon: 'github' }, { href: `${REPO}/blob/main/DESIGN.md`, label: 'Design notes', icon: 'notes' }, { href: 'https://slt.sh/', label: 'slt.sh', icon: 'globe' },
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
    notes: {
      vault: 'Tidal', file: 'Field notes', title: 'Field notes',
      folders: [['coral', 'Harbour', ['Field notes', 'Stations', 'Gauges']], ['copper', 'Moon', []], ['gold', 'Reading list', []], ['green', 'Boats', []], ['teal', 'Weather', []], ['blue', 'Archive', []]],
      text: 'High water was <i>early</i> again, by <strong>12 minutes</strong>. See <u>Stations</u> for the last reading. <em>#tides</em>',
      tasks: 'To check', done: 'Compare with last week', open: 'Ask about the new gauge', later: 'Later', quote: 'The moon keeps better time than the clock tower.',
    },
    terminal: {
      tab: 'tidal', prompt: '~/tidal', command: 'tide --days 3', days: ['Mon', 'Tue', 'Wed'],
      rows: [[['brightCyan', 'high'], ['white', '  06:12  4.8 m  '], ['brightGreen', '▲ rising']], [['brightBlue', 'low '], ['white', '  12:25  0.9 m  '], ['brightYellow', 'in 3 h 40 min']]],
    },
    review: {
      file: 'tide.py', ask: 'Skip the tides already missed', reject: 'Reject', accept: 'Accept',
      code: `    def next_high(self, now):
        while self.last_high <= now:
            self.last_high += TIDE
        return self.last_high
        missed = (now - self.last_high) // TIDE
        return self.last_high + (missed + 1) * TIDE`,
      removed: [1, 2, 3], added: [4, 5],
    },
    chat: {
      ask: 'The tide table is an hour off since Sunday. Can you fix it?', worked: 'Worked for 2m 14s',
      answer: 'Fixed. The clocks went back on Sunday and <code>next_high</code> used local time. It now uses UTC.',
      files: '3 changed files', added: '+71', removed: '-2', placeholder: 'Ask anything',
    },
    phone: { title: 'next-high', text: 'The tests pass. I need your OK to push.', ask: 'Allow command?', command: 'git push', options: ['Yes', 'Always', 'No'], placeholder: 'Type 1-3 to choose' },
    kit: { title: 'North harbour', state: 'Rising', field: 'Station', value: 'North', alert: 'Send an alert', save: 'Save', cancel: 'Cancel', tags: ['4.8 m', '06:12', 'Low 0.9 m'] },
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
/** The seven accents of the palette, one for each app. */
export type Hue = 'blue' | 'violet' | 'green' | 'coral' | 'gold' | 'teal' | 'copper';
export interface App {
  readonly id: AppId;
  readonly name: string;
  readonly hue: Hue;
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
  { id: 'vscode', name: 'VS Code', hue: 'blue', action: 'Install for VS Code', href: MARKETPLACE, schemes: BOTH },
  { id: 'obsidian', name: 'Obsidian', hue: 'violet', action: 'Get it for Obsidian', href: 'https://community.obsidian.md/themes/aion', schemes: BOTH },
  {
    id: 'terminal', name: 'Windows Terminal', hue: 'green', action: 'Download theme', href: '/downloads/aion.json', schemes: ['dark'],
    next: 'Dark only. Save the file in your Fragments folder, then restart Terminal.',
    guide: { label: 'Find the folder', href: `${REPO}/blob/main/packages/terminal/README.md#fragment-extension-no-settings-edit` },
  },
  { id: 'openvsx', name: 'Cursor, Windsurf, VSCodium', hue: 'coral', action: 'Get it on Open VSX', href: 'https://open-vsx.org/extension/sltsh/aion-theme', schemes: BOTH },
  { id: 't3code', name: 'T3 Code', hue: 'gold', action: 'Download theme', href: '/downloads/aion-t3code.json', schemes: BOTH, next: 'Import it under Appearance, Add theme.' },
  { id: 'ovis', name: 'Ovis', hue: 'teal', action: 'Download theme', href: '/downloads/aion-ovis.json', schemes: BOTH, next: 'Import it under Appearance, Theme file.' },
  { id: 'css', name: 'CSS and Tailwind', hue: 'copper', action: 'Open on npm', href: 'https://www.npmjs.com/package/@sltsh/aion-css', schemes: BOTH, next: 'Use the same colours in your own site.' },
];
