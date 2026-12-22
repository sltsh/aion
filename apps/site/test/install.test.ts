import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { obsidianColors } from '@sltsh/aion-obsidian/colors';
import { APPS, COMMAND, CONTENT } from '../src/content.js';
import { mountCopy } from '../src/copy.js';
import { DOWNLOADS } from '../src/downloads.js';
import { landing } from '../src/render/home.js';
import { renderInstall } from '../src/render/install.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const items = (html: string): Record<string, string> => Object.fromEntries(html.split('<li>').slice(1).map((item) => [/data-app="([^"]+)"/.exec(item)?.[1] ?? '', item]).filter(([id]) => id));

describe('where Aion is available', () => {
  it('gives every app one named link to its store or its file', () => {
    const html = renderInstall({ released: true }), shown = items(html);
    expect(Object.keys(shown)).toHaveLength(APPS.length);
    for (const app of APPS) {
      expect(shown[app.id], app.id).toContain(`href="${app.href}"`); expect(shown[app.id]).toContain(`<b>${app.name}</b>`); expect(shown[app.id]).toContain(app.action);
      expect(shown[app.id]!.includes(' download')).toBe(app.href.startsWith('/downloads/'));
    }
  });
  it('serves every download it links, and tells the visitor what to do with the file', () => {
    const files = APPS.filter((app) => app.href.startsWith('/'));
    expect(files.map((app) => app.href.slice(1)).sort()).toEqual(Object.keys(DOWNLOADS).sort());
    for (const app of files) expect(app.next, app.id).toBeTruthy();
  });
  it('sends store links to the local build before a release and keeps the downloads', () => {
    const html = renderInstall({ released: false });
    for (const app of APPS) expect(html.includes(`href="${app.href}"`), app.id).toBe(app.href.startsWith('/'));
    expect(landing({ released: false })).not.toContain(COMMAND);
    expect(landing({ released: true })).toContain(`data-text="${COMMAND}"`);
  });
  it('pictures only the schemes an app gets', () => {
    const terminal = JSON.parse(readFileSync(`${root}../../${DOWNLOADS['downloads/aion.json']}`, 'utf8')) as { schemes: unknown[] };
    expect(APPS.find((app) => app.id === 'terminal')!.schemes).toHaveLength(terminal.schemes.length);
    const shown = items(renderInstall({ released: true }));
    for (const app of APPS) {
      const pictured = [...shown[app.id]!.matchAll(/class="tile-half" data-theme="([^"]+)"/g)].map((match) => match[1]);
      if (pictured.length) expect(pictured, app.id).toEqual([...app.schemes]);
    }
  });
  it('draws the Obsidian picture from the emitted theme and ships both screenshots', () => {
    const html = renderInstall({ released: true });
    for (const scheme of ['dark', 'light'] as const) for (const [name, value] of Object.entries(obsidianColors(scheme))) expect(html).toContain(`${name}:${value}`);
    const shots = [...html.matchAll(/<img class="shot" src="([^"]+)"/g)].map((match) => match[1]!);
    expect(shots).toHaveLength(2); for (const shot of shots) expect(existsSync(`${root}public${shot}`), shot).toBe(true);
  });
  it('keeps the pictures out of the accessible name and out of nested links', () => {
    for (const [id, item] of Object.entries(items(renderInstall({ released: true })))) {
      const link = item.slice(item.indexOf('<a '), item.indexOf('</a>'));
      expect(link.slice(3), id).not.toMatch(/<a\b|<button\b|<(?:div|p|ul|h\d)\b/);
      if (link.includes('tile-picture')) expect(link).toContain('class="tile-picture" aria-hidden="true"');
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
