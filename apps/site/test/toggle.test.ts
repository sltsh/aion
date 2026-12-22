import { describe, expect, it, vi } from 'vitest';
import { SHELL } from '../src/content.js';
import type { Hero } from '../src/hero/controller.js';
import type { Theme, ThemeController } from '../src/theme.js';
import { mountToggles } from '../src/toggle.js';

class Button extends EventTarget {
  dataset: Record<string, string> = {}; hidden = true; name = ''; box = { left: 100, right: 160, top: 10, bottom: 54 };
  setAttribute(key: string, value: string) { if (key === 'aria-label') this.name = value; }
  contains(node: unknown) { return node === this; }
  getBoundingClientRect() { return this.box; }
  press() { this.dispatchEvent(new Event('click')); }
}
function harness(onScreen: boolean) {
  const header = new Button(), footer = new Button(), picture = new Button();
  footer.box = { left: 0, right: 60, top: 700, bottom: 744 };
  let scene = false; const listeners = new Set<() => void>(); let settle: (() => void) | undefined;
  const doc = Object.assign(new EventTarget(), {
    documentElement: { hasAttribute: () => scene },
    querySelectorAll: (selector: string) => selector.includes('picture') ? [picture] : [header, footer],
  });
  const theme = { theme: 'dark' as Theme, request: vi.fn((next: Theme) => { theme.theme = next; listeners.forEach((listener) => listener()); }), subscribe: (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener); } };
  const hero = { onScreen: () => onScreen, cancelThrow: vi.fn(() => settle?.()), throwAcross: vi.fn(() => new Promise<'committed' | 'superseded'>((resolve) => { settle = () => resolve('superseded'); })) };
  const dispose = mountToggles(doc as unknown as Document, theme as unknown as ThemeController, hero as unknown as Hero);
  const clickAt = (x: number, y: number) => { const event = Object.assign(new Event('click', { cancelable: true }), { clientX: x, clientY: y }); Object.defineProperty(event, 'target', { value: {} }); doc.dispatchEvent(event); };
  return { header, footer, picture, theme, hero, dispose, clickAt, listeners, setScene: (next: boolean) => { scene = next; } };
}

describe('the scheme switch', () => {
  it('appears with the client, shows the scheme in use and names the one it leads to', () => {
    const h = harness(false);
    for (const button of [h.header, h.footer]) { expect(button.hidden).toBe(false); expect(button.dataset['state']).toBe('dark'); expect(button.name).toBe(SHELL.toggle.light); }
    expect(h.picture.dataset['state']).toBe('dark'); expect(h.picture.hidden).toBe(false);
    h.footer.press(); expect(h.theme.request).toHaveBeenCalledWith('light', { scene: 'wipe' });
    for (const face of [h.header, h.picture]) expect(face.dataset['state']).toBe('light'); expect(h.header.name).toBe(SHELL.toggle.dark); expect(h.hero.throwAcross).not.toHaveBeenCalled(); h.dispose();
  });
  it('throws the seam while the hero shows, and a second press turns it back', async () => {
    const h = harness(true);
    h.header.press(); expect(h.hero.throwAcross).toHaveBeenCalledOnce(); expect(h.theme.request).not.toHaveBeenCalled();
    for (const face of [h.header, h.footer, h.picture]) expect(face.dataset['state'], 'the switch leaves with the seam').toBe('light');
    h.header.press(); expect(h.hero.cancelThrow).toHaveBeenCalledOnce(); expect(h.header.dataset['state']).toBe('dark'); await Promise.resolve(); await Promise.resolve();
    h.header.press(); expect(h.hero.throwAcross).toHaveBeenCalledTimes(2); h.dispose();
  });
  it('throws again after something else ended the first throw', async () => {
    const h = harness(true); h.header.press(); h.hero.cancelThrow(); await new Promise((resolve) => setTimeout(resolve)); expect(h.header.dataset['state']).toBe('dark');
    h.header.press(); expect(h.hero.throwAcross).toHaveBeenCalledTimes(2); h.dispose();
  });
  it('still answers during the wipe, when the page is only a snapshot', () => {
    const h = harness(false); h.clickAt(20, 720); expect(h.theme.request).not.toHaveBeenCalled();
    h.setScene(true); h.clickAt(400, 400); expect(h.theme.request).not.toHaveBeenCalled();
    h.clickAt(20, 720); expect(h.theme.request).toHaveBeenCalledOnce(); h.dispose();
    h.clickAt(20, 720); h.footer.press(); expect(h.theme.request).toHaveBeenCalledOnce(); expect(h.listeners.size).toBe(0);
  });
});
