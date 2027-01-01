import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { dark, editorDark, editorLight, light } from '@sltsh/aion-css';
import { variables } from '@sltsh/aion-lab/variables';
import { obsidianColors } from '@sltsh/aion-obsidian/colors';
import { buildPalette, flatten, lightPalette, semantic, semanticLight } from '@sltsh/aion-tokens';
import { CONTENT, MARKETPLACE, SHELL } from '../src/content.js';
import { DOWNLOADS } from '../src/downloads.js';
import { FLAGS } from '../src/flags.js';
import { ANSI_SLOTS, GROUP_IDS, groups } from '../src/groups.js';
import { landing } from '../src/render/home.js';
import { escapeAttr, escapeHtml } from '../src/render/html.js';
import { renderPalette } from '../src/render/palette.js';
import { renderBar, renderFooter, renderHeader } from '../src/render/shell.js';
import { SHOWN_ROLES } from '../src/roles.js';
import { schemeStyles } from '../src/scheme.js';
import { initializeTheme, readTheme, resolveTheme, syncFavicons, THEME_STORAGE_KEY, themeBootstrap } from '../src/theme.js';

const root = fileURLToPath(new URL('..', import.meta.url));

it('ships with the store links on', () => {
  expect(FLAGS).toEqual({ released: true });
});

it('escapes text and copy attributes', () => {
  expect(escapeHtml('<a href="x">&</a>')).toBe('&lt;a href="x"&gt;&amp;&lt;/a&gt;');
  expect(escapeAttr('a "b"\nc')).toBe('a &quot;b&quot;&#10;c');
});

describe('search and sharing metadata', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  it('identifies the page with canonical and social metadata', () => {
    expect(html).toContain('<link rel="canonical" href="https://aion.slt.sh/" />');
    expect(html).toContain('<meta property="og:url" content="https://aion.slt.sh/" />');
    for (const name of ['property="og:image"', 'name="twitter:image"']) expect(html).toContain(`<meta ${name} content="https://aion.slt.sh/share.png" />`);
    const image = readFileSync(join(root, 'public/share.png')), size = ['width', 'height'].map((side) => Number(new RegExp(`og:image:${side}" content="(\\d+)"`).exec(html)![1]));
    expect(image.toString('latin1', 1, 4)).toBe('PNG'); expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual(size); expect(size).toEqual([1200, 630]);
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(html).not.toMatch(/noindex/i);
  });
  it('describes the home page as a free theme in parseable structured data', () => {
    const graph = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)![1]!)['@graph'] as Array<Record<string, unknown>>;
    const app = graph.find((node) => node['@type'] === 'SoftwareApplication')!;
    expect(app.url).toBe('https://aion.slt.sh/');
    expect(app.offers).toMatchObject({ price: '0' });
    expect(app.sameAs).toContain('https://github.com/sltsh/aion');
  });
  it('publishes one page and sends the old palette address to its section', () => {
    const sitemap = readFileSync(join(root, 'public/sitemap.xml'), 'utf8'), robots = readFileSync(join(root, 'public/robots.txt'), 'utf8');
    expect(robots).toContain('User-agent: *\nAllow: /'); expect(robots).toContain('Sitemap: https://aion.slt.sh/sitemap.xml');
    expect([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])).toEqual(['https://aion.slt.sh/']);
    const moved = readFileSync(join(root, 'public/palette.html'), 'utf8');
    expect(moved).toContain('<meta http-equiv="refresh" content="0; url=/#palette" />'); expect(moved).toContain('<link rel="canonical" href="https://aion.slt.sh/" />');
    expect(moved).toContain('<a href="/#palette">'); expect(landing(FLAGS)).toContain('id="palette"');
  });
});

describe('curated colours', () => {
  it('organizes colours into foundations, accents, interface roles, syntax, and terminal', () => {
    expect(groups().map((group) => group.id)).toEqual([...GROUP_IDS]);
    expect(groups().map((group) => group.swatches.length)).toEqual([13, 27, 5, 11, 16]);
    const variables = groups().flatMap((group) => group.swatches.map((row) => row.variable));
    expect(new Set(variables).size).toBe(variables.length);
    expect(variables.filter((name) => name === '--aion-fg-link')).toHaveLength(1);
    expect(variables.some((name) => /overlay|diff/.test(name))).toBe(false);
  });

  it('shows the editor value of every named token, because a visitor copies it into a port', () => {
    for (const group of groups()) {
      for (const row of group.swatches) {
        expect(row.dark).toBe(editorDark()[row.variable]);
        expect(row.light).toBe(editorLight()[row.variable]);
        expect(row.label.length).toBeGreaterThan(0);
        expect(row.role.length).toBeGreaterThan(0);
      }
    }
  });



  it('exposes the complete foundation roles needed for hierarchy and controls', () => {
    const foundations = groups().find((group) => group.id === 'foundations');
    expect(foundations).toBeDefined();
    const vars = foundations!.swatches.map((row) => row.variable);
    // Surface ladder
    for (const surface of ['page', 'surface', 'raised', 'input', 'hover']) {
      expect(vars).toContain(`--aion-bg-${surface}`);
    }
    // Text hierarchy
    for (const text of ['primary', 'secondary', 'dim', 'on-accent']) {
      expect(vars).toContain(`--aion-fg-${text}`);
    }
    // Functional border and focus. Link is owned by Interface roles.
    expect(vars).toContain('--aion-border-ui');
    expect(vars).toContain('--aion-border-focus');
    expect(vars).not.toContain('--aion-fg-link');
  });

  it('exposes accents with canonical hue names and solid, subtle, and border variants', () => {
    const accents = groups().find((group) => group.id === 'accents');
    expect(accents).toBeDefined();
    expect(accents!.swatches).toHaveLength(27);
    const hues = ['coral', 'copper', 'gold', 'green', 'teal', 'blue', 'violet'];
    for (const hue of hues) {
      for (const variant of ['solid', 'subtle', 'border']) {
        expect(accents!.swatches.some((row) => row.variable === `--aion-${hue}-${variant}`)).toBe(true);
      }
    }
    expect(accents!.swatches.filter((row) => /-(line|fill)$/.test(row.variable)).map((row) => row.variable)).toEqual(
      ['copper', 'gold', 'teal'].flatMap((hue) => [`--aion-${hue}-line`, `--aion-${hue}-fill`]));
  });

  it('includes core syntax roles plus comment and punctuation', () => {
    const syntaxGroup = groups().find((group) => group.id === 'syntax');
    expect(syntaxGroup).toBeDefined();
    const vars = syntaxGroup!.swatches.map((row) => row.variable);
    const expected = [
      'variable', 'number', 'constant', 'type', 'string',
      'operator', 'escape', 'function', 'keyword', 'comment', 'punctuation',
    ];
    for (const role of expected) {
      expect(vars).toContain(`--aion-syntax-${role}`);
    }
  });

  it('keeps the complete ANSI set in slot order', () => {
    const terminal = groups().find((group) => group.id === 'terminal');
    expect(terminal?.swatches.map((row) => row.variable)).toEqual(ANSI_SLOTS.map((name) => `--aion-ansi-${name}`));
    expect(terminal?.swatches.map((row) => row.variable).sort()).toEqual(Object.keys(dark()).filter((name) => name.startsWith('--aion-ansi-')).sort());
  });

});

describe('the palette on the page', () => {
  const html = renderPalette();
  const copies = [...html.matchAll(/<button type="button" class="hex" data-copy data-text="([^"]+)" aria-label="([^"]+)" disabled><i style="background:([^"]+)"><\/i><span class="hex-value">([^<]+)<\/span>/g)].map((match) => match.slice(1, 5) as [string, string, string, string]);
  it('copies exactly the value it shows and names it', () => {
    expect(copies).toHaveLength((html.match(/data-copy/g) ?? []).length);
    for (const [text, name, painted, shown] of copies) { expect(text).toBe(shown); expect(painted).toBe(shown); expect(name).toMatch(new RegExp(`^Copy .+ in Aion(?: Light)?, ${shown}$`)); }
  });
  it('shows the eight code colours and every curated colour in both schemes', () => {
    const all = new Set(copies.map(([, name]) => name)), both = [[SHELL.darkName, editorDark(), variables(buildPalette())], [SHELL.lightName, editorLight(), variables(lightPalette)]] as const;
    for (const [scheme, css, lab] of both) {
      for (const role of SHOWN_ROLES) expect(all).toContain(CONTENT.palette.copy(CONTENT.palette.roles[role].toLowerCase(), scheme, lab[`--s-${role}`]!));
      for (const row of groups().flatMap((group) => group.swatches)) expect(all).toContain(CONTENT.palette.copy(row.label.toLowerCase(), scheme, css[row.variable]!));
    }
    expect(html).toContain(CONTENT.palette.all(groups().flatMap((group) => group.swatches).length));
  });
  it('fills the strip with the opening sample and leaves no gap', () => {
    const shares = [...html.matchAll(/data-slat="([^"]+)" style="--site-share:([\d.]+)/g)];
    expect(shares.map((match) => match[1])).toEqual([...SHOWN_ROLES]);
    expect(shares.reduce((sum, match) => sum + Number(match[2]), 0)).toBeCloseTo(1, 2);
  });
  it('gives every colour a bar, as long as its part of the largest one', () => {
    const bars = [...html.matchAll(/data-share="([^"]+)" style="--site-bar:([\d.]+)/g)];
    expect(bars.map((match) => match[1])).toEqual([...SHOWN_ROLES]);
    expect(Math.max(...bars.map((match) => Number(match[2])))).toBe(1);
  });
});

/** What a reader hears: tags gone, one name for the two versions of the logo. */
const spoken = (html: string): string => html.replace(/<img data-theme-asset="dark"[^>]* alt="([^"]*)"[^>]*>/g, '$1').replace(/<[^>]+>/g, '');

describe('the page', () => {
  for (const released of [true, false]) it(`leads through its sections in order, released=${released}`, () => {
    const html = landing({ released });
    expect([...html.matchAll(/<h[12]\b[^>]*>(.*?)<\/h[12]>/gs)].map((match) => spoken(match[1]!))).toEqual([
      CONTENT.hero.headline.join(' '), CONTENT.palette.title, CONTENT.why.title, CONTENT.windows.title, `${CONTENT.install.title} ${CONTENT.install.every}VS Code`,
    ]);
    for (const id of [...SHELL.nav.map((link) => link.id), 'why']) expect(html.match(new RegExp(` id="${id}"`, 'g')), id).toHaveLength(1);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]); expect(new Set(ids).size).toBe(ids.length);
    for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) expect(ids, target).toContain(target);
    for (const [, target] of html.matchAll(/aria-labelledby="([^"]+)"/g)) expect(ids, target).toContain(target);
  });
  it('follows the brand: one large word with the stripes, one section in colour, and the same gold button at both ends', () => {
    const html = landing(FLAGS), near = html.replace(/<div class="hero-layer hero-far"[\s\S]*?<svg class="hero-seam-svg"/, '');
    for (const name of ['slt-word', 'slt-stripes', 'slt-blue', 'slt-claim']) expect(near.match(new RegExp(`class="[^"]*\\b${name}\\b`, 'g')), name).toHaveLength(1);
    expect(near).not.toMatch(/slt-(?:gold|inverted|cut)\b/);
    expect(/class="hero-primary slt-action" href="([^"]+)">([^<]+)/.exec(near)!.slice(1)).toEqual([MARKETPLACE, CONTENT.hero.install]);
    expect(/<article class="how" id="vscode".*?class="slt-action" href="([^"]+)"><svg.*?<\/svg>([^<]+)/s.exec(near)!.slice(1)).toEqual([MARKETPLACE, CONTENT.hero.install]);
  });
  it('compares Aion with no other theme and measures nothing at the visitor', () => {
    const html = landing(FLAGS).replace(/<script[\s\S]*?<\/script>/g, '');
    expect(html).not.toMatch(/One Dark|Dracula|Catppuccin|Nord\b|Tokyo Night|OKLCH|4\.5:1/i);
  });
  it('gives each themed image a readable fallback label and keeps every sentence in content.ts', () => {
    const html = landing(FLAGS);
    expect(html).toMatch(/data-theme-asset="dark"[^>]+alt="Aion"/); expect(html).toMatch(/data-theme-asset="light"[^>]+alt="Aion"/);
    for (const file of readdirSync(join(root, 'src/render'))) {
      const source = readFileSync(join(root, 'src/render', file), 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
      expect(source.match(/>[A-Z][a-z]+(?: [a-z]+)+/g) ?? [], file).toEqual([]);
    }
  });
  it('keeps the picture header free of ids, links, buttons and landmarks', () => {
    expect(renderHeader('picture')).not.toMatch(/\bid=|<(?:header|nav|a|button)\b|\brole=/);
  });
  it('gives the header and the thin bar the same links, with the logo for the name', () => {
    for (const part of [renderHeader('live'), renderBar()]) {
      const links = [...part.slice(part.indexOf('<nav'), part.indexOf('</nav>')).matchAll(/<a href="#([^"]+)">(.*?)<\/a>/g)];
      expect(links.map((match) => [match[1], spoken(match[2]!)])).toEqual(SHELL.nav.map(({ id, label }) => [id, label]));
      expect(links[0]![2]).toContain('word-logo'); expect(part.match(/class="theme-image word-logo/g)).toHaveLength(1);
      expect(part).toMatch(/<a class="site-brand" href="#overview"><span class="theme-image lockup">/);
    }
    expect(landing(FLAGS)).toMatch(/<h2 class="slt-heading" id="install-title"><span class="theme-image word-logo">/);
  });
  it('offers the scheme switch in the header and the bar, once the client can work it', () => {
    expect(renderFooter()).not.toContain('scheme-toggle'); for (const part of [renderHeader('live'), renderBar()]) expect(part.match(/<button type="button" class="scheme-toggle" data-scheme-toggle data-state="dark" aria-label="[^"]+" hidden>/g)).toHaveLength(1);
    const face = (html: string) => /<span class="switch".*?<\/svg><\/span>/s.exec(html)![0]; expect(face(renderHeader('picture'))).toBe(face(renderHeader('live')));
    // No scheme of its own: the seam recolours it because each layer paints it in the colours of that layer.
    expect(face(renderHeader('live'))).not.toContain('data-theme');
  });
  it('gives every footer link an icon beside its name', () => {
    const links = [...renderFooter().matchAll(/<a href="([^"]+)"><svg class="icon"[^>]+><path d="[^"]+" \/><\/svg><span>([^<]+)<\/span><\/a>/g)];
    expect(links.map((match) => match.slice(1, 3))).toEqual(SHELL.footer.map(({ href, label }) => [href, label]));
  });
  it('signs the footer with the SLT wordmark in both schemes', () => {
    const maker = /<a class="site-maker" href="https:\/\/slt\.sh\/">.*?<\/a>/s.exec(renderFooter())![0], images = [...maker.matchAll(/data-theme-asset="(dark|light)" src="([^"]+)" alt="([^"]+)"/g)].map((match) => match.slice(1));
    expect(images).toEqual([['dark', '/slt-wordmark.webp', SHELL.maker.label], ['light', '/slt-wordmark-light.webp', SHELL.maker.label]]);
    for (const [, src] of images) expect(existsSync(join(root, 'public', src!)), src).toBe(true);
    // The brand allows the artwork as it is: no filter, blend or mask may recolour it.
    expect(readFileSync(join(root, 'src/styles/shell.css'), 'utf8')).not.toMatch(/maker[^{]*\{[^}]*(?:filter|mask|blend|opacity)/);
  });
  it('gives every header and footer target 44px', () => {
    const css = readFileSync(join(root, 'src/styles/shell.css'), 'utf8');
    for (const selector of ['.site-nav a, .site-nav > span', '.site-bar .site-nav a', '.scheme-toggle', '.site-maker']) expect(Number(new RegExp(`(?:^|\\n)${selector.replaceAll('.', '\\.')} \\{[^}]*min-height: (\\d+)px`).exec(css)?.[1]), selector).toBeGreaterThanOrEqual(44);
    expect(renderFooter()).toContain('<div class="slt-links"><a '); expect(css).toMatch(/\.source-link \{[^}]*width: 44px; height: 44px/);
  });
});

describe('the persistent site theme', () => {
  it('suppresses colour transitions during a request and releases the marker after paint', () => {
    vi.useFakeTimers();
    try {
      const root = { dataset: {} } as HTMLElement;
      const media = { matches: false, addEventListener: () => {}, removeEventListener: () => {} } as unknown as MediaQueryList;
      const controller = initializeTheme({ root, media, storage: null, updateAssets: () => {} });
      expect(root.dataset['themeSwap']).toBe('');
      vi.runAllTimers(); expect(root.dataset['themeSwap']).toBeUndefined();
      controller.request('light'); expect(root.dataset.theme).toBe('light');
      expect(root.dataset['themeSwap']).toBe('');
      controller.request('dark'); vi.runAllTimers(); expect(root.dataset['themeSwap']).toBeUndefined();
      controller.dispose();
    } finally { vi.useRealTimers(); }
  });

  it('resolves saved choices before system preference and falls back safely', () => {
    expect(resolveTheme('dark', true)).toBe('dark');
    expect(resolveTheme('light', false)).toBe('light');
    expect(resolveTheme(undefined, true)).toBe('light');
    expect(resolveTheme(undefined, false)).toBe('dark');
    expect(readTheme({ getItem: () => 'invalid' })).toBeUndefined();
    expect(readTheme({ getItem: () => { throw new Error('blocked'); } })).toBeUndefined();
    expect(themeBootstrap()).toContain(THEME_STORAGE_KEY);
    expect(themeBootstrap()).toContain('data-theme-favicon');
  });

  it('switches when persistence is blocked and synchronizes favicons', () => {
    const root = { dataset: {} } as HTMLElement;
    const media = { matches: false, addEventListener: () => {}, removeEventListener: () => {} } as unknown as MediaQueryList;
    const controller = initializeTheme({ root, media, storage: { getItem: () => null, setItem: () => { throw new Error('blocked'); } }, updateAssets: () => {} });
    controller.request('light'); expect(root.dataset.theme).toBe('light'); controller.dispose();
    const dark = { dataset: { themeFavicon: 'dark' }, media: '' } as unknown as HTMLLinkElement;
    const light = { dataset: { themeFavicon: 'light' }, media: '' } as unknown as HTMLLinkElement;
    syncFavicons([dark, light], 'light'); expect([dark.media, light.media]).toEqual(['not all', 'all']);
  });

});

it('builds complete HTML, the redirect and the exact generated theme downloads', () => {
  execFileSync('pnpm', ['exec', 'vite', 'build'], { cwd: root, stdio: 'pipe' });
  const built = readFileSync(`${root}dist/index.html`, 'utf8');
  expect(built).toContain(landing(FLAGS)); expect(built).not.toContain('@aion:');
  expect(readFileSync(`${root}dist/palette.html`, 'utf8')).toBe(readFileSync(`${root}public/palette.html`, 'utf8'));
  for (const [path, source] of Object.entries(DOWNLOADS)) expect(readFileSync(`${root}dist/${path}`, 'utf8'), path).toBe(readFileSync(`${root}../../${source}`, 'utf8'));
  // The highlighter waits for a visitor who uses the editor.
  const entry = readFileSync(`${root}dist/${/<script type="module"[^>]* src="\/([^"]+)"/.exec(built)![1]}`, 'utf8');
  expect(entry).toMatch(/import\(/); expect(entry.length).toBeLessThan(60_000); expect(built).not.toMatch(/modulepreload[^>]+highlight/);
}, 60_000);

const walk = (dir: string): string[] => readdirSync(dir).flatMap((entry) => {
  const full = join(dir, entry);
  return statSync(full).isDirectory() ? walk(full) : [full];
});

describe('the source guards', () => {
  const sources = () => walk(join(root, 'src')).filter((f) => f.endsWith('.ts') || f.endsWith('.css'));

  it('holds no hex literal in any source file', () => {
    expect(sources().length).toBeGreaterThan(0);
    for (const file of sources()) {
      const text = readFileSync(file, 'utf8');
      expect(text.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [], file).toEqual([]);
    }
  });

  it('reads only variables the CSS package, lab map, Obsidian, site or motion contract names', () => {
    const css = sources().filter((file) => file.endsWith('.css')).map((file) => readFileSync(file, 'utf8')).join('\n');
    const emitted = new Set([...Object.keys(dark()), ...Object.keys(variables(buildPalette())), ...Object.keys(obsidianColors('dark'))]);
    const declarations = sources().map((file) => readFileSync(file, 'utf8')).join('\n');
    const declared = new Set([
      ...[...declarations.matchAll(/(--site-[a-z0-9-]+)\s*:/g)].map((match) => match[1]),
      ...[...declarations.matchAll(/(--slt-[a-z0-9-]+)\s*:/g)].map((match) => match[1]),
      ...[...declarations.matchAll(/setProperty\(['"](--site-[a-z0-9-]+)['"]/g)].map((match) => match[1]),
    ]);
    const sharedMotion = new Set(['--slt-motion-feedback', '--slt-motion-disclosure', '--slt-motion-scene', '--slt-ease-out']);
    const read = css.match(/var\((--[a-z0-9-]+)/g) ?? [];
    expect(read.length).toBeGreaterThan(0);
    for (const entry of read) {
      const name = entry.slice(4);
      expect(emitted.has(name) || declared.has(name) || sharedMotion.has(name), name).toBe(true);
    }
  });
});

describe('parity with the emitter', () => {
  it('quotes no hex the packages do not emit', () => {
    const theme = JSON.parse(readFileSync(join(root, '../../packages/vscode/themes/aion.json'), 'utf8')) as { colors: Record<string, string>; tokenColors: { settings: { foreground?: string } }[] };
    const emitted = new Set([
      ...[dark(), light(), editorDark(), editorLight()].flatMap((colours) => Object.values(colours)), ...Object.values(flatten(semantic)), ...Object.values(flatten(semanticLight)),
      ...Object.values(variables(buildPalette())), ...Object.values(variables(lightPalette)), ...Object.values(obsidianColors('dark')), ...Object.values(obsidianColors('light')),
      ...theme.tokenColors.flatMap((rule) => rule.settings.foreground ?? []),
    ].map((value) => value.toLowerCase()));
    let seen = 0;
    for (const page of [landing({ released: true }), landing({ released: false }), schemeStyles()]) for (const found of page.match(/#[0-9a-fA-F]{6,8}\b/g) ?? []) { seen += 1; expect(emitted.has(found.toLowerCase()), found).toBe(true); }
    expect(seen).toBeGreaterThan(0);
  });
});
