import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { APPS, COMMAND, CONTENT } from '../src/content.js';
import { mountCopy } from '../src/copy.js';
import { DOWNLOADS } from '../src/downloads.js';
import { landing } from '../src/render/home.js';
import { MORE, renderInstall } from '../src/render/install.js';

const root = fileURLToPath(new URL('..', import.meta.url));
/** The tiles, without the list of further apps below them. */
const items = (html: string): Record<string, string> => Object.fromEntries(html.split('<h3 class="more-title"')[0]!.split('<li ').slice(1).map((item) => [/data-app="([^"]+)"/.exec(item)?.[1] ?? '', item]).filter(([id]) => id));

describe('where Aion is available', () => {
  it('gives every app one named link to its store or its file', () => {
    const html = renderInstall({ released: true }), shown = items(html);
    expect(Object.keys(shown)).toHaveLength(APPS.length);
    for (const app of APPS) {
      expect(shown[app.id], app.id).toContain(`href="${app.href}"`); expect(shown[app.id]).toContain(`<h3>${app.name}</h3>`); expect(shown[app.id]).toMatch(new RegExp(`<a class="cut-button"[^>]*>.*<span>${app.action}`));
      expect(shown[app.id]!.includes(' download')).toBe(app.href.startsWith('/downloads/'));
    }
  });
  it('serves every download it links, and tells the visitor what to do with the file', () => {
    const linked = [...renderInstall({ released: true }).matchAll(/ href="\/(downloads\/[^"]+)" download/g)].map((match) => match[1]!);
    expect(new Set(linked).size).toBe(linked.length);
    // The name the Windows Terminal file had until 1.7.0 is served for old links only.
    expect([...linked, 'downloads/aion.json'].sort()).toEqual(Object.keys(DOWNLOADS).sort());
    for (const app of APPS.filter(({ href }) => href.startsWith('/'))) expect(app.next, app.id).toBeTruthy();
  });
  it('lists every other app with its files and its guide, each link named for its app', () => {
    const html = renderInstall({ released: true }), list = html.slice(html.indexOf('class="more-apps"'));
    expect(MORE.length).toBeGreaterThan(0);
    for (const { name, guide, files } of MORE) {
      const item = list.split('<li>').find((one) => one.startsWith(`<b>${name}</b>`))!;
      expect(item, name).toContain(`packages/terminal/README.md#${guide}"`);
      for (const { download } of files) if (download) expect(item, name).toContain(`href="/downloads/${download}" download`);
      expect(item.match(/<a /g)!.length, name).toBe(item.split(`, ${name}</span></a>`).length - 1);
    }
  });
  it('names the further apps before the pictures, with a link to their list', () => {
    const html = renderInstall({ released: true }), apps = CONTENT.install.alsoApps.replace(' and more', '').split(', ');
    expect(html.indexOf('<a href="#more-apps">')).toBeLessThan(html.indexOf('class="apps"')); expect(html).toContain('id="more-apps"');
    for (const name of apps) expect(MORE.map((port) => port.name)).toContain(name);
  });
  it('sends store links to the local build before a release and keeps the downloads', () => {
    const html = renderInstall({ released: false });
    for (const app of APPS) expect(html.includes(`href="${app.href}"`), app.id).toBe(app.href.startsWith('/'));
    expect(landing({ released: false })).not.toContain(COMMAND);
    expect(landing({ released: true })).toContain(`data-text="${COMMAND}"`);
  });
  it('pictures only the schemes an app gets', () => {
    const terminal = JSON.parse(readFileSync(`${root}../../${DOWNLOADS['downloads/aion-windows-terminal.json']}`, 'utf8')) as { schemes: unknown[] };
    expect(APPS.find((app) => app.id === 'terminal')!.schemes).toHaveLength(terminal.schemes.length);
    const shown = items(renderInstall({ released: true }));
    for (const app of APPS) {
      const pictured = [...shown[app.id]!.matchAll(/ data-(?:theme|only)="([^"]+)"/g)].map((match) => match[1]);
      if (pictured.length) expect([...new Set(pictured)], app.id).toEqual([...app.schemes]);
    }
  });
  it('gives each app its own colour of the palette and its own picture', () => {
    expect(new Set(APPS.map((app) => app.hue)).size).toBe(APPS.length);
    const css = readFileSync(`${root}src/styles/install.css`, 'utf8'), shown = items(renderInstall({ released: true }));
    for (const app of APPS) { expect(css).toContain(`[data-hue="${app.hue}"] { --site-fill: var(--a-${app.hue}-fill); --site-on: var(--a-${app.hue}-on-fill); }`); expect(shown[app.id]).toContain(`data-hue="${app.hue}"`); }
    const drawn = APPS.map((app) => /class="app-picture" aria-hidden="true"><div class="([^"]+)"/.exec(shown[app.id]!)![1]); expect(new Set(drawn).size).toBe(APPS.length);
  });
  it('tells three equal download buttons apart for a screen reader', () => {
    const names = Object.values(items(renderInstall({ released: true }))).map((item) => /<span>(.*)<\/span><\/a>/.exec(item)![1]!.replace(/<[^>]+>/g, ''));
    expect(new Set(names).size).toBe(APPS.length);
  });
  it('shows real captures of the apps, one per scheme, and ships every file', () => {
    const shown = items(renderInstall({ released: true }));
    const shots = Object.fromEntries(Object.entries(shown).map(([id, item]) => [id, [...item.matchAll(/<img class="shot"[^>]* src="([^"]+)" width="(\d+)" height="(\d+)"/g)].map((match) => match.slice(1))]));
    expect(Object.fromEntries(Object.entries(shots).filter(([, list]) => list.length).map(([id, list]) => [id, list.length]))).toEqual({ vscode: 2, obsidian: 2, t3code: 2, ovis: 4 });
    for (const [src, width, height] of Object.values(shots).flat()) {
      const file = readFileSync(`${root}public${src}`);
      // A lossy WebP keeps its size in the first frame header. A wrong attribute would shift the page as it loads.
      expect(file.toString('latin1', 12, 16), src).toBe('VP8 '); expect([file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff], src).toEqual([Number(width), Number(height)]);
    }
  });
  it('names each app above its window, on one ground with it', () => {
    for (const [id, item] of Object.entries(items(renderInstall({ released: true })))) { const at = ['<h3>', 'class="cut-button"', 'class="app-picture"'].map((part) => item.indexOf(part)); expect(at, id).toEqual([...at].sort((a, b) => a - b)); expect(at[0], id).toBeGreaterThan(0); }
    expect(readFileSync(`${root}src/styles/install.css`, 'utf8')).toMatch(/\n\.app \{[^}]*background: var\(--n-input\)/);
  });
  it('keeps the colour of an app on its button, away from its picture', () => {
    expect(readFileSync(`${root}src/styles/pictures.css`, 'utf8')).not.toMatch(/--site-(?:hue|fill)|\.app-picture \{[^}]*background/);
  });
  it('keeps the pictures silent and out of the way of the button', () => {
    for (const [id, item] of Object.entries(items(renderInstall({ released: true })))) {
      const picture = item.slice(item.indexOf('<div class="app-picture"'));
      expect(picture, id).toContain('aria-hidden="true"'); expect(picture, id).not.toMatch(/<(?:a|button|input|h\d)\b/);
    }
  });
});

describe('copying a value', () => {
  class Node extends EventTarget {
    dataset: Record<string, string> = {}; disabled = true; isConnected = true; textContent = ''; nodeType = 1; attrs = new Set<string>();
    closest() { return this; } matches() { return this.disabled; } removeAttribute(name: string) { this.attrs.delete(name); }
    toggleAttribute(name: string, on: boolean) { if (on) this.attrs.add(name); else this.attrs.delete(name); }
  }
  const harness = (execCommand: () => boolean) => {
    vi.stubGlobal('Element', Node);
    const status = new Node(), source = new Node(), writeText = vi.fn().mockResolvedValue(undefined), helper = { style: {}, select: vi.fn(), remove: vi.fn(), value: '', readOnly: false };
    source.dataset['text'] = COMMAND;
    const view = Object.assign(new EventTarget(), { navigator: { clipboard: { writeText } as { writeText: typeof writeText } | undefined } });
    const doc = Object.assign(new Node(), { nodeType: 9, hidden: false, defaultView: view, activeElement: null, body: { append: vi.fn() }, createElement: () => helper, execCommand: vi.fn(execCommand), querySelector: () => status, querySelectorAll: () => [source] });
    const dispose = mountCopy(doc as unknown as Document);
    const click = async () => { const event = new Event('click'); Object.defineProperty(event, 'target', { value: source }); doc.dispatchEvent(event); await Promise.resolve(); await Promise.resolve(); };
    return { status, source, writeText, helper, view, doc, dispose, click };
  };
  it('enables the button, confirms in place for two seconds and says so', async () => {
    vi.useFakeTimers();
    try {
      const h = harness(() => true); expect(h.source.disabled).toBe(false);
      await h.click(); expect(h.writeText).toHaveBeenCalledWith(COMMAND); expect(h.source.dataset['copied']).toBe('true');
      expect(h.status.textContent).toBe(CONTENT.copy.success); expect(h.status.attrs.has('data-visible')).toBe(false);
      vi.advanceTimersByTime(1999); expect(h.source.dataset['copied']).toBe('true'); vi.advanceTimersByTime(1); expect(h.source.dataset['copied']).toBeUndefined();
      await h.click(); h.dispose(); expect(vi.getTimerCount()).toBe(0); await h.click(); expect(h.writeText).toHaveBeenCalledTimes(2);
    } finally { vi.useRealTimers(); vi.unstubAllGlobals(); }
  });
  it('copies without the Clipboard API, and shows a message only when that fails too', async () => {
    vi.useFakeTimers();
    try {
      const h = harness(() => true); h.view.navigator.clipboard = undefined; await h.click();
      expect(h.helper.value).toBe(COMMAND); expect(h.helper.remove).toHaveBeenCalledOnce(); expect(h.source.dataset['copied']).toBe('true'); h.dispose();
      const refused = harness(() => false); refused.writeText.mockRejectedValue(new Error('denied')); await refused.click();
      expect(refused.source.dataset['copied']).toBeUndefined(); expect(refused.status.textContent).toBe(CONTENT.copy.failed); expect(refused.status.attrs.has('data-visible')).toBe(true); refused.dispose();
    } finally { vi.useRealTimers(); vi.unstubAllGlobals(); }
  });
});
