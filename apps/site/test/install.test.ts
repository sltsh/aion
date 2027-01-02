import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { APPS, KINDS, listed, NPM, PICTURES, portGuide } from '../src/apps.js';
import { COMMAND, CONTENT, portRequest } from '../src/content.js';
import { mountCopy } from '../src/copy.js';
import { DOWNLOADS, PORTS } from '../src/downloads.js';
import type { Port } from '../src/downloads.js';
import { rank } from '../src/picker.js';
import { landing } from '../src/render/home.js';
import { renderInstall } from '../src/render/install.js';
import { renderWindows } from '../src/render/windows.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path: string): string => readFileSync(`${root}../../${path}`, 'utf8');
const unescape = (html: string): string => html.replace(/&#10;/g, '\n').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const html = renderInstall({ released: true });
/** Each app's button and steps, by its address on the page. */
const steps = (page: string): Record<string, string> => Object.fromEntries([...page.matchAll(/<article class="how" id="([^"]+)".*?<\/article>/gs)].map((match) => [match[1]!, match[0]]));
const pictures = Object.fromEntries(html.slice(html.indexOf('<div class="stage-view"'), html.indexOf('<div class="missing"')).split('data-shows="').slice(1).map((part) => [part.slice(0, part.indexOf('"')), part]));

describe('where Aion is available', () => {
  it('lists every app once under its kind, each with steps and a picture to go with them', () => {
    const shown = steps(html), choices = [...html.matchAll(/<a class="slt-second" href="#([^"]+)" data-app="([^"]+)"/g)];
    expect(choices.map((match) => match[1])).toEqual(choices.map((match) => match[2])); expect(new Set(choices.map((match) => match[1])).size).toBe(choices.length);
    expect(choices.map((match) => match[1]).sort()).toEqual(listed(PORTS).map((app) => app.id).sort()); expect(Object.keys(shown)).toEqual(listed(PORTS).map((app) => app.id));
    for (const kind of KINDS) expect(APPS.some((app) => app.kind === kind), kind).toBe(true);
    for (const app of APPS) { expect(shown[app.id], app.id).toContain(`<h3 class="slt-subheading">${app.name}</h3>`); expect(shown[app.id], app.id).toContain(`data-picture="${app.picture}"`); expect(app.steps.length, app.id).toBeGreaterThan(0); }
    expect(Object.keys(pictures)).toEqual([...PICTURES]);
  });
  it('opens on VS Code, in the heading, the list, the steps and the picture alike', () => {
    expect(html).toContain('<b data-pick-name>VS Code</b>'); expect(html).toContain('data-app="vscode" data-words="visual studio code" aria-current="true"');
    expect(html.match(/<article [^>]*data-on>/g)).toEqual([expect.stringContaining('id="vscode"')]); expect(html.match(/data-shows="[^"]+" data-on/g)).toEqual(['data-shows="vscode" data-on']);
  });
  it('gives every app its store or its files, and serves every download it links', () => {
    const shown = steps(html), linked = new Set([...html.matchAll(/ href="\/(downloads\/[^"]+)" download/g)].map((match) => match[1]!));
    // The name the Windows Terminal file had until 1.7.0 is served for old links only.
    expect([...linked, 'downloads/aion.json'].sort()).toEqual(Object.keys(DOWNLOADS).sort());
    for (const app of APPS) {
      if (app.store) expect(shown[app.id], app.id).toContain(`href="${app.store.href}"`);
      if (!app.port) continue;
      const port = PORTS.find(({ id }) => id === app.port)!; expect(port, app.id).toBeDefined(); expect(shown[app.id], app.id).toContain(`href="${portGuide(port)}"`);
      for (const { download } of port.files) if (download) expect(shown[app.id], app.id).toContain(`href="/downloads/${download}" download`);
    }
  });
  it('copies nothing that a README does not say too', () => {
    const guides = ['README.md', 'packages/terminal/README.md', 'packages/css/README.md'].map(read);
    // The terminal guide writes the Tinty steps out for Base16 and says to swap the name for Base24.
    for (const app of APPS) for (const [, text] of app.steps) if (text) expect(guides.some((guide) => guide.includes(app.id === 'base24' ? text.replaceAll('base24', 'base16') : text)), `${app.id}: ${text}`).toBe(true);
    const shown = steps(html); for (const app of APPS) expect([...shown[app.id]!.matchAll(/data-text="([^"]*)"/g)].map((match) => unescape(match[1]!)), app.id).toEqual(app.steps.flatMap(([, text]) => text ?? []));
  });
  it('shows a port on the day it is added, before anyone writes its steps', () => {
    const added: Port = { id: 'new-shell', name: 'New Shell', guide: 'new-shell', files: [{ path: 'new', download: 'aion-new', schemes: ['dark', 'light'] }] };
    expect(listed(PORTS).slice(0, APPS.length)).toEqual(APPS); expect(listed([...PORTS, added]).at(-1)).toMatchObject({ id: 'new-shell', name: 'New Shell', port: 'new-shell' });
  });
  it('asks for a missing app in a GitHub issue, below the panel and in an empty search', () => {
    const none = html.slice(html.indexOf('data-picker-none'), html.indexOf('data-stage')), below = html.slice(html.indexOf('class="missing"'));
    for (const place of [none, below]) expect([...place.matchAll(/ href="([^"]+)"/g)].map((match) => match[1])).toEqual([portRequest()]);
    const asked = new URL(portRequest('Zed & "co"')); expect(asked.origin + asked.pathname).toBe('https://github.com/sltsh/aion/issues/new'); expect([...asked.searchParams]).toEqual([['title', 'Port request: Zed & "co"']]);
  });
  it('shows whole windows above the steps, each a link to its app with the captures of that app', () => {
    const windows = [...renderWindows().matchAll(/<li><a href="#([^"]+)">(.*?)<b class="slt-link">([^<]+)<\/b><\/a><\/li>/g)]; expect(windows.map((match) => match[1])).toEqual(['obsidian', 't3code', 'ovis']);
    for (const [, id, view, name] of windows) {
      expect(APPS.find((app) => app.id === id)?.name).toBe(name); expect(view!.match(/<img /g)).toHaveLength(2);
      for (const [image] of view!.matchAll(/<img [^>]+>/g)) { expect(pictures[id!], id).toContain(image); expect(image).toContain('alt=""'); }
    }
  });
  it('sends store links to the local build before a release and keeps the downloads', () => {
    const local = renderInstall({ released: false }), shown = steps(local);
    for (const app of APPS) if (app.store) { expect(local).not.toContain(`href="${app.store.href}"`); expect(shown[app.id], app.id).not.toContain('data-text'); } else if (app.port) expect(shown[app.id], app.id).toContain('href="/downloads/');
    expect(landing({ released: false })).not.toContain(COMMAND);
    expect(landing({ released: true })).toContain(`data-text="${COMMAND}"`);
  });
  it('makes a store gold, every download blue with its icon, and npm a place to go', () => {
    const shown = steps(html);
    for (const app of APPS) {
      const page = shown[app.id]!, links = [...page.matchAll(/<a class="([^"]+)" href="([^"]+)"( download)?><svg/g)], npm = app.store?.href === NPM;
      for (const [, name, href, download] of links) { expect(name!.includes('slt-transfer'), `${app.id} ${href}`).toBe(Boolean(download)); expect(href!.startsWith('/downloads/')).toBe(Boolean(download)); }
      expect(page.match(/href="\/downloads\//g)?.length ?? 0, app.id).toBe(links.filter((link) => link[3]).length);
      expect(links.filter((link) => link[1] === 'slt-action').map((link) => link[2]), app.id).toEqual(app.store && !npm ? [app.store.href] : []);
      expect(page.includes(`<div class="slt-links"><a href="${NPM}">`), app.id).toBe(npm);
    }
  });
  it('shows the kind of every app in one colour, in the list and beside its steps', () => {
    const COLOURS = [' slt-kind-blue', ' slt-kind-teal', ' slt-kind-violet', ' slt-kind-copper', ''], shown = steps(html), list = html.slice(html.indexOf('data-picker hidden'), html.indexOf('data-stage'));
    for (const [index, kind] of KINDS.entries()) expect(list).toContain(`<p class="slt-tag${COLOURS[index]}" id="kind-${index}">${kind}</p>`);
    for (const app of APPS) expect(shown[app.id], app.id).toContain(`<p class="slt-tag${COLOURS[KINDS.indexOf(app.kind)]}">${app.kind}</p>`);
  });
  it('shows real captures of the apps, one per scheme, and ships every file', () => {
    const shots = Object.fromEntries(Object.entries(pictures).map(([id, item]) => [id, [...item.matchAll(/<img class="shot"[^>]* src="([^"]+)" width="(\d+)" height="(\d+)"/g)].map((match) => match.slice(1))]));
    expect(Object.fromEntries(Object.entries(shots).filter(([, list]) => list.length).map(([id, list]) => [id, list.length]))).toEqual({ vscode: 2, obsidian: 2, t3code: 2, ovis: 4 });
    for (const [src, width, height] of Object.values(shots).flat()) {
      const file = readFileSync(`${root}public${src}`);
      // A lossy WebP keeps its size in the first frame header. A wrong attribute would stretch the picture.
      expect(file.toString('latin1', 12, 16), src).toBe('VP8 '); expect([file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff], src).toEqual([Number(width), Number(height)]);
    }
  });
  it('keeps the pictures silent and out of the way of the keyboard', () => {
    expect(html).toContain('<div class="stage-view" aria-hidden="true">');
    for (const [id, picture] of Object.entries(pictures)) expect(picture, id).not.toMatch(/<(?:a|button|input|h\d)\b/);
  });
  it('waits for the client before it offers the list', () => {
    expect(html).toMatch(/<button [^>]*data-pick [^>]*aria-expanded="false" aria-controls="picker"[^>]* disabled>/); expect(html).toMatch(/id="picker" data-picker hidden>/);
    for (const [copy] of html.matchAll(/<button [^>]*data-copy[^>]*>/g)) expect(copy).toContain(' disabled');
  });
});

describe('finding an app', () => {
  const found = (typed: string): string[] => APPS.flatMap((app) => { const score = rank(app.name, app.words ?? '', typed); return score === undefined ? [] : [[score, app.id] as const]; }).sort(([a], [b]) => a - b).map(([, id]) => id);
  it('answers the start of a name first, however it is spaced', () => {
    for (const [typed, id] of [['gho', 'ghostty'], ['VSCode', 'vscode'], ['vs code', 'vscode'], ['visual', 'vscode'], ['t3code', 't3code'], ['terminal', 'windows-terminal'], ['iterm', 'iterm2'], ['.tmTheme', 'tmtheme'], ['tmtheme', 'tmtheme'], ['git', 'delta'], ['astro', 'shiki']]) expect(found(typed!)[0], typed).toBe(id);
    expect(found('term')).toEqual(expect.arrayContaining(['wezterm', 'iterm2'])); expect(found('')).toHaveLength(APPS.length); expect(found(' - ')).toHaveLength(APPS.length);
  });
  it('finds nothing for an app Aion has no theme for', () => { for (const typed of ['zed', 'neovim', 'jetbrains']) expect(found(typed), typed).toEqual([]); });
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
      await h.click(); expect(h.writeText).toHaveBeenCalledWith(COMMAND); expect(h.source.dataset['done']).toBe('');
      expect(h.status.textContent).toBe(CONTENT.copy.success); expect(h.status.attrs.has('data-visible')).toBe(false);
      vi.advanceTimersByTime(1999); expect(h.source.dataset['done']).toBe(''); vi.advanceTimersByTime(1); expect(h.source.dataset['done']).toBeUndefined();
      await h.click(); h.dispose(); expect(vi.getTimerCount()).toBe(0); await h.click(); expect(h.writeText).toHaveBeenCalledTimes(2);
    } finally { vi.useRealTimers(); vi.unstubAllGlobals(); }
  });
  it('copies without the Clipboard API, and shows a message only when that fails too', async () => {
    vi.useFakeTimers();
    try {
      const h = harness(() => true); h.view.navigator.clipboard = undefined; await h.click();
      expect(h.helper.value).toBe(COMMAND); expect(h.helper.remove).toHaveBeenCalledOnce(); expect(h.source.dataset['done']).toBe(''); h.dispose();
      const refused = harness(() => false); refused.writeText.mockRejectedValue(new Error('denied')); await refused.click();
      expect(refused.source.dataset['done']).toBeUndefined(); expect(refused.status.textContent).toBe(CONTENT.copy.failed); expect(refused.status.attrs.has('data-visible')).toBe(true); refused.dispose();
    } finally { vi.useRealTimers(); vi.unstubAllGlobals(); }
  });
});
