export const REPO = 'https://github.com/sltsh/aion';
export const MARKETPLACE = 'https://marketplace.visualstudio.com/items?itemName=sltsh.aion-theme';
/** Opens a new issue with the name filled in, until the site can take a request itself. */
export const portRequest = (app = ''): string => `${REPO}/issues/new?title=${encodeURIComponent(`Port request: ${app}`)}`;
export const COMMAND = 'code --install-extension sltsh.aion-theme';
/** VS Code for the Web opens the published extension on sample files, with nothing to install. */
export const PREVIEW = 'https://vscode.dev/theme/sltsh.aion-theme';

export const SHELL = {
  skip: 'Skip to content', navigation: 'Main', footerNavigation: 'Footer',
  github: 'Aion on GitHub', darkName: 'Aion', lightName: 'Aion Light',
  nav: [{ id: 'install', label: 'Get Aion' }, { id: 'palette', label: 'Palette' }],
  toggle: { dark: 'Switch to dark', light: 'Switch to light' },
  footer: [{ href: REPO, label: 'GitHub', icon: 'github' }, { href: `${REPO}/blob/main/DESIGN.md`, label: 'Design notes', icon: 'notes' }],
  maker: { href: 'https://slt.sh/', label: 'SLT, slt.sh' },
  name: 'Aion is Ancient Greek for an age, a span of existence.',
  licence: 'MIT licensed. Fonts: Archivo, Big Shoulders Display and Monaspace Neon, SIL OFL 1.1.',
} as const;

export const CONTENT = {
  copy: { label: 'Copy', copied: 'Copied', success: 'Copied to clipboard', failed: 'Could not copy. Select and copy the text instead.' },
  intro: { label: 'Aion syntax colours', wordmark: 'Aion', skip: 'Any key skips', skipTouch: 'Tap to skip' },
  hero: {
    /** The edge between the two schemes comes to rest in the last word. */
    headline: ['Pick a', 'side'],
    sub: 'Or take both. Aion is a free dark and light theme for your editor, terminal and notes, with CSS and Tailwind for the sites you build.',
    install: 'Install for VS Code', preview: 'Try it in your browser', apps: 'All apps',
    slider: 'Share of the hero shown in the other scheme', darkName: SHELL.darkName, lightName: SHELL.lightName,
  },
  editor: {
    project: 'tidal', file: 'tide', ownFile: 'yours', branch: 'main', files: 'Sample files', language: 'Language',
    field: 'Code to show in Aion', own: 'Use your own code', ready: 'Selected. Now paste', privacy: 'Your code stays on this page',
    selected: 'The sample is selected. Paste your code.',
    failed: (language: string): string => `${language} colours could not be loaded. Your code is shown without them. Reload the page to try again.`,
  },
  palette: {
    strip: 'How much of the code above each colour paints',
    title: 'The colours in your code',
    lede: 'Eight colours, and how much of the code above each one paints. Click a value to copy it.',
    roles: { keyword: 'Keywords', function: 'Functions', type: 'Types', string: 'Strings', number: 'Numbers', variable: 'Variables', operator: 'Operators', comment: 'Comments' },
    neutrals: 'Backgrounds, borders and text',
    all: (count: number): string => `All ${count} colours by name`,
    copy: (name: string, scheme: string, hex: string): string => `Copy ${name} in ${scheme}, ${hex}`,
  },
  windows: { title: 'Also outside your editor' },
  install: {
    title: 'Aion for', every: 'your apps', change: 'Choose another app',
    find: 'Find your app', matches: (count: number): string => count === 1 ? '1 app' : `${count} apps`,
    download: (name: string): string => `Download ${name}`, both: 'both themes', orDownload: (files: string): string => `Or download ${files}.`, guide: 'Full guide',
    missing: 'Can’t find your app?', none: 'Nothing found for “*”', request: 'Request a port on GitHub',
  },
  scenes: {
    terminal: {
      tab: 'tidal', prompt: '~/tidal', command: 'tide --days 3', days: ['Mon', 'Tue', 'Wed'],
      rows: [[['brightCyan', 'high'], ['white', '  06:12  4.8 m  '], ['brightGreen', '▲ rising']], [['brightBlue', 'low '], ['white', '  12:25  0.9 m  '], ['brightYellow', 'in 3 h 40 min']]],
    },
    review: {
      files: ['tide.py', 'stations.py'], first: 41, ask: 'Skip the tides already missed', reject: 'Reject', accept: 'Accept',
      code: `    def next_high(self, now):
        while self.last_high <= now:
            self.last_high += TIDE
        return self.last_high
        missed = (now - self.last_high) // TIDE
        return self.last_high + (missed + 1) * TIDE`,
      removed: [1, 2, 3], added: [4, 5],
    },
    editor: { file: 'tide.ts' },
    kit: {
      level: { title: 'Water level', ranges: ['Day', 'Week'], value: '4.8 m', state: 'High tide', now: '06:12', hours: ['00:00', '06:00', '12:00', '18:00', '24:00'] },
      alerts: { title: 'Alerts', rows: [['High water', '30 minutes before', true], ['Storm warning', 'At any hour', true], ['Weekly summary', 'Every Monday', false]], limit: 'Warn me above', value: '4.5 m' },
    },
  },
  why: {
    title: 'Faint text does not ship',
    lead: 'Select a line, search for a word, open a diff. Your code has to stay readable in all of them before a new version of Aion goes out.',
    facts: [
      { title: 'Colours you already know', body: 'Functions are blue, strings green, keywords violet and types gold, the way many themes do it.' },
      { title: 'One palette for every app', body: 'Colours are defined once and generated for each app, so your terminal matches your editor.' },
      { title: 'A light theme that is not white', body: 'Aion Light sits on pale grey, so a full screen of code does not glare.' },
    ],
  },
} as const;
