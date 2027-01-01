import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { mountHero } from '../src/hero/controller.js';
import { initializeTheme } from '../src/theme.js';
import { renderHero } from '../src/render/hero.js';
import { FLICK, RESTING, cornerGeometry, cornerReach, glide, restingShare, seamGeometry } from '../src/hero/seam.js';

class Node extends EventTarget {
  dataset: Record<string, string> = {}; style = { clipPath: '', left: '', top: '', setProperty: vi.fn(), removeProperty: vi.fn() };
  attributes = new Map<string, string>(); classList = { add: vi.fn(), remove: vi.fn(), toggle: vi.fn() };
  textContent = ''; hidden = false; ownerDocument!: Document;
  setAttribute(name: string, value: string) { this.attributes.set(name, value); }
  getAttribute(name: string) { return this.attributes.get(name) ?? null; }
  removeAttribute(name: string) { this.attributes.delete(name); }
  hasAttribute(name: string) { return this.attributes.has(name); }
  querySelector(_selector: string): Node | null { return null; }
  querySelectorAll(_selector: string): Node[] { return []; }
  closest(_selector: string): Node | null { return null; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600, bottom: 600, right: 800 }; }
  focus = vi.fn(); setPointerCapture = vi.fn(); releasePointerCapture = vi.fn();
}
type Box = { left: number; top: number; width: number; height: number };
function harness(reduce = false, word?: Box) {
  let time = 0, id = 0;
  const frames = new Map<number, (time: number) => void>();
  const reduced = Object.assign(new EventTarget(), { matches: reduce });
  const resize = Object.assign(new EventTarget(), { innerHeight: 900, matchMedia: () => reduced });
  const document = Object.assign(new EventTarget(), { hidden: false, defaultView: resize });
  const page = new Node(); page.ownerDocument = document as unknown as Document;
  const system = Object.assign(new EventTarget(), { matches: false });
  const figure = new Node();
  const controller = initializeTheme({ root: page as unknown as HTMLElement, media: system as unknown as MediaQueryList, storage: null, storageEvents: resize, updateAssets: (theme) => { figure.dataset['themeValue'] = theme; } });
  const request = vi.spyOn(controller, 'request');
  const root = new Node(); root.ownerDocument = page.ownerDocument;
  const base = new Node(), far = new Node(), handle = new Node(), line = new Node(), farLine = new Node();
  if (word) {
    const last = new Node(), letters = new Node(), at = (box: Box) => ({ ...box, right: box.left + box.width, bottom: box.top + box.height });
    last.getBoundingClientRect = () => at(word); letters.getBoundingClientRect = () => at({ left: 300, top: 100, width: 300, height: 80 });
    base.querySelector = (selector) => selector === '[data-hero-edge]' ? Object.assign(last, { parentElement: letters }) : null;
  }
  const labels = [new Node(), new Node()]; handle.querySelectorAll = () => labels;
  handle.closest = (selector) => selector.includes('data-hero-handle') ? handle : null;
  root.querySelector = (selector) => ({ '[data-hero-base]': base, '[data-hero-far]': far, '[data-hero-handle]': handle, '[data-hero-seam]': line, '[data-hero-seam-far]': farLine })[selector] ?? null;
  let width = 800, height = 600; root.getBoundingClientRect = () => ({ left: 0, top: 0, width, height, bottom: height, right: width });
  const hero = mountHero(root as unknown as HTMLElement, controller, { now: () => time, raf: (callback) => { frames.set(++id, callback); return id; }, cancelRaf: (key) => { frames.delete(key); }, reducedMotion: reduced as unknown as MediaQueryList, resize });
  const advance = (amount: number) => { time += amount; const queued = [...frames.values()]; frames.clear(); queued.forEach((callback) => callback(time)); };
  const pointer = (type: string, x: number, target: Node = handle) => {
    const event = Object.assign(new Event(type, { cancelable: true }), { clientX: x, clientY: 360, pointerId: 1, pointerType: 'mouse', button: 0 });
    Object.defineProperty(event, 'target', { value: target }); root.dispatchEvent(event); return event;
  };
  const key = (name: string) => handle.dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { key: name }));
  const storage = (theme: 'light' | 'dark') => resize.dispatchEvent(Object.assign(new Event('storage'), { key: 'aion-site-theme', newValue: theme }));
  return { root, base, far, handle, line, controller, request, hero, advance, pointer, key, storage, reduced, resize, frames, page, figure, setWidth: (next: number) => { width = next; }, setHeight: (next: number) => { height = next; } };
}

/** The seam's way back after a crossing: it counts from its first frame. */
const comeBack = (h: ReturnType<typeof harness>) => { h.advance(0); h.advance(720); };

function releaseAt(h: ReturnType<typeof harness>, from: number, velocity: number, width = 1440, height = 900, type = 'pointerup') {
  h.setWidth(width); h.setHeight(height); h.resize.dispatchEvent(new Event('resize'));
  const x = (p: number) => (1 - p) * (width + height) - 360;
  h.pointer('pointerdown', x(Number(h.root.dataset['heroShare'])));
  h.advance(100); h.pointer('pointermove', x(from - velocity * 20));
  const first = Number(h.root.dataset['heroShare']);
  h.advance(20); h.pointer('pointermove', x(from));
  const actualFrom = Number(h.root.dataset['heroShare']);
  h.pointer(type, x(from));
  return { from: actualFrom, velocity: type === 'pointercancel' ? 0 : (actualFrom - first) / 20 };
}

describe('release physics', () => {
  const flick = FLICK * Math.SQRT2 / 2340;
  it('a flick at FLICK commits though its projection falls short of the magnet, within 720ms', () => {
    const h = harness(); releaseAt(h, 0.42, flick * (1 + 1e-12));
    h.advance(719); expect(h.request).not.toHaveBeenCalled();
    h.advance(17); expect(h.request).toHaveBeenCalledTimes(1); expect(h.controller.theme).toBe('light');
    comeBack(h); expect(h.frames.size).toBe(0); h.advance(1000); expect(h.request).toHaveBeenCalledTimes(1); h.hero.dispose();
  });
  it('just under FLICK with a short projection does not commit and ends at its projection', () => {
    const h = harness(); const release = releaseAt(h, 0.42, flick * 0.99);
    h.advance(3200); expect(h.request).not.toHaveBeenCalled();
    expect(Number(h.root.dataset['heroShare'])).toBeCloseTo(restingShare(release.from, release.velocity), 6);
    expect(h.frames.size).toBe(0); h.hero.dispose();
  });
  it('a committing throw keeps its measured velocity until arrival', () => {
    const h = harness(); const release = releaseAt(h, 0.42, 0.004);
    const curve = glide(release.from, release.velocity);
    for (const elapsed of [20, 60, 120]) {
      h.advance(elapsed === 20 ? 20 : elapsed === 60 ? 40 : 60);
      expect(Number(h.root.dataset['heroShare'])).toBeCloseTo(curve(elapsed), 6);
      expect(h.request).not.toHaveBeenCalled();
    }
    h.advance(100); expect(h.request).toHaveBeenCalledTimes(1); comeBack(h); expect(h.frames.size).toBe(0); h.hero.dispose();
  });
  it.each([[0.42, -0.01], [0.42, -flick * (1 + 1e-12)], [0.1, -0.0002], [0.1, -0.01]])('a rightward throw leaves by the near edge and changes the scheme once: p=%s v=%s', (from, velocity) => {
    const h = harness(); const release = releaseAt(h, from, velocity); h.advance(5);
    expect(Number(h.root.dataset['heroShare'])).toBeLessThan(release.from); expect(h.request).not.toHaveBeenCalled();
    h.advance(720); expect(h.request).toHaveBeenCalledTimes(1); expect(h.request).toHaveBeenCalledWith('light', { scene: 'none' });
    comeBack(h); expect(h.root.dataset['heroShare']).toBe('0.42'); expect(h.frames.size).toBe(0); h.hero.dispose();
  });
  it.each([0.004, -0.004])('a throw returns the seam to its place on page load, wherever the drag began: v=%s', (velocity) => {
    const h = harness(); h.hero.arrive(); h.advance(720); h.key('PageUp'); h.advance(160); expect(h.root.dataset['heroShare']).not.toBe('0.42');
    releaseAt(h, 0.5, velocity); h.advance(736); expect(h.controller.theme).toBe('light'); comeBack(h); expect(h.root.dataset['heroShare']).toBe('0.42'); h.hero.dispose();
  });
  it.each([['left', 0.004, 0, 1], ['right', -0.004, 1, -1]] as const)('a seam thrown %s comes back from the opposite edge', (_side, velocity, edge, way) => {
    const h = harness(); h.hero.arrive(); h.advance(720); releaseAt(h, 0.5, velocity); h.advance(736); h.advance(300);
    // The swapped schemes at the opposite edge look like the hero the throw left behind.
    expect(Number(h.root.dataset['heroShare'])).toBeCloseTo(edge, 3); expect(h.base.dataset['theme']).toBe('light');
    const at = () => Number.parseFloat(h.handle.style.left); if (edge === 0) expect(at()).toBeGreaterThan(1440); else expect(at()).toBeLessThan(0);
    let share = edge as number; for (const step of [40, 80, 200]) { h.advance(step); const next = Number(h.root.dataset['heroShare']); expect((next - share) * way).toBeGreaterThan(0); share = next; }
    h.advance(400); expect(h.root.dataset['heroShare']).toBe('0.42'); expect(at()).toBeCloseTo(0.58 * 2340 - Number.parseFloat(h.handle.style.top), 6);
    expect(h.request).toHaveBeenCalledTimes(1); expect(h.frames.size).toBe(0); h.hero.dispose();
  });
  it('a switch pressed while the seam comes back keeps its resting place, and a hidden page skips the way back', () => {
    const h = harness(); h.hero.arrive(); h.advance(720); releaseAt(h, 0.5, 0.004); h.advance(736); h.advance(0); h.advance(60);
    void h.hero.throwAcross(); h.advance(720); expect(h.controller.theme).toBe('dark'); h.advance(0); h.advance(60); expect(h.root.dataset['heroShare']).not.toBe('0.42');
    Object.assign(h.page.ownerDocument, { hidden: true }); h.page.ownerDocument.dispatchEvent(new Event('visibilitychange'));
    expect(h.root.dataset['heroShare']).toBe('0.42'); expect(h.controller.theme).toBe('dark'); expect(h.frames.size).toBe(0); h.hero.dispose();
  });
  it('the Home key reaches the near edge without changing the scheme, and a press there keeps it', () => {
    const h = harness(); h.hero.arrive(); h.advance(720); h.key('Home'); h.advance(360);
    h.pointer('pointerdown', 1040); h.pointer('pointerup', 1040); h.advance(1000);
    expect(h.root.dataset['heroShare']).toBe('0'); expect(h.request).not.toHaveBeenCalled(); h.hero.dispose();
  });
  it('hands over under half a normal pixel from the physical endpoint, before settling into a magnet', () => {
    const h = harness(); const release = releaseAt(h, 0.99, -0.00001);
    const endpoint = release.from + release.velocity * 320;
    const handover = 320 * Math.log(Math.abs(release.velocity) * 320 * 2340 / Math.SQRT2 / 0.5);
    h.advance(handover - 1);
    expect(Number(h.root.dataset['heroShare'])).toBeCloseTo(glide(release.from, release.velocity)(handover - 1), 6);
    h.advance(2); expect(Number(h.root.dataset['heroShare'])).toBeLessThanOrEqual(endpoint);
    expect(Number(h.root.dataset['heroShare'])).toBeGreaterThan(0.94); expect(h.frames.size).toBe(1);
    h.advance(159); expect(Number(h.root.dataset['heroShare'])).toBe(0.94); expect(h.frames.size).toBe(0); h.hero.dispose();
  });
  it.each([[0.42, -0.0005], [0.99, -0.00001], [0.02, 0], [0.42, 0]])('every non-committing release ends: p=%s v=%s', (from, velocity) => {
    const h = harness(); const release = releaseAt(h, from, velocity);
    const endpoint = Math.max(0, Math.min(1, release.from + release.velocity * 320));
    const remaining = Math.abs(endpoint - release.from);
    const distance = 0.5 * Math.SQRT2 / 2340;
    const handover = remaining <= distance ? 0 : -320 * Math.log(1 - (remaining - distance) / (Math.abs(release.velocity) * 320));
    h.advance(handover + 161);
    expect(Number(h.root.dataset['heroShare'])).toBeCloseTo(restingShare(release.from, release.velocity), 6);
    expect(h.request).not.toHaveBeenCalled(); expect(h.frames.size).toBe(0); h.hero.dispose();
  });
  it('a still release inside the far magnet commits', () => {
    const h = harness(); releaseAt(h, 0.96, 0); h.advance(736); expect(h.request).toHaveBeenCalledTimes(1); h.hero.dispose();
  });
  it('storage supersedes a flick and reduced motion finishes a flick immediately', () => {
    const h = harness(); releaseAt(h, 0.42, flick); h.advance(100); h.storage('light'); h.advance(1000);
    expect(h.request).not.toHaveBeenCalled(); expect(h.root.dataset['heroShare']).toBe('0'); expect(h.frames.size).toBe(0); h.hero.dispose();
    const reduced = harness(); releaseAt(reduced, 0.42, flick * (1 + 1e-12)); reduced.advance(100);
    reduced.reduced.matches = true; reduced.reduced.dispatchEvent(new Event('change'));
    expect(reduced.request).toHaveBeenCalledTimes(1); expect(reduced.frames.size).toBe(0); reduced.hero.dispose();
  });
  it('reduced motion ends a magnet glide at its final rest and pointercancel discards velocity', () => {
    const h = harness(); releaseAt(h, 0.99, -0.00001); h.advance(100);
    h.reduced.matches = true; h.reduced.dispatchEvent(new Event('change'));
    expect(Number(h.root.dataset['heroShare'])).toBe(0.94); expect(h.request).not.toHaveBeenCalled(); expect(h.frames.size).toBe(0); h.hero.dispose();
    const cancel = harness(); releaseAt(cancel, 0.42, 0.01, 1440, 900, 'pointercancel'); cancel.advance(1000);
    expect(Number(cancel.root.dataset['heroShare'])).toBeCloseTo(0.42, 6); expect(cancel.request).not.toHaveBeenCalled(); expect(cancel.frames.size).toBe(0); cancel.hero.dispose();
  });
  it('resize keeps both release phases on their original share timeline', () => {
    const h = harness(); const control = harness(); releaseAt(h, 0.99, -0.00001); releaseAt(control, 0.99, -0.00001);
    for (const elapsed of [100, 700, 60, 160]) {
      h.advance(elapsed); control.advance(elapsed);
      const before = h.root.dataset['heroShare']; h.setWidth(390); h.setHeight(500); h.resize.dispatchEvent(new Event('resize'));
      expect(h.root.dataset['heroShare']).toBe(before); expect(h.root.dataset['heroShare']).toBe(control.root.dataset['heroShare']);
    }
    expect(h.frames.size).toBe(0); h.hero.dispose(); control.hero.dispose();
  });
  it('a flick started at zero and in a narrow window commits once, and resize preserves its velocity timeline', () => {
    for (const [width, height] of [[1440, 900], [620, 500]]) {
      const h = harness(); const control = harness();
      const release = releaseAt(h, 0.1, 0.004, width, height); releaseAt(control, 0.1, 0.004, width, height);
      h.advance(100); control.advance(100); expect(Number(h.root.dataset['heroShare'])).toBeCloseTo(glide(release.from, release.velocity)(100), 6);
      const before = h.root.dataset['heroShare']; h.setWidth(700); h.setHeight(650); h.resize.dispatchEvent(new Event('resize'));
      expect(h.root.dataset['heroShare']).toBe(before);
      h.advance(100); control.advance(100); expect(h.root.dataset['heroShare']).toBe(control.root.dataset['heroShare']);
      h.advance(536); control.advance(536); expect(h.request).toHaveBeenCalledTimes(1); expect(control.request).toHaveBeenCalledTimes(1);
      comeBack(h); expect(h.frames.size).toBe(0); h.hero.dispose(); control.hero.dispose();
    }
  });
  it('a new drag and storage during magnet settling supersede the remaining release frames', () => {
    const h = harness(); releaseAt(h, 0.99, -0.00001); h.advance(800); expect(h.frames.size).toBe(1);
    h.pointer('pointerdown', 440); expect(h.frames.size).toBe(0); h.advance(500); expect(h.request).not.toHaveBeenCalled(); h.hero.dispose();
    const storage = harness(); releaseAt(storage, 0.99, -0.00001); storage.advance(800); expect(storage.frames.size).toBe(1);
    storage.storage('light'); storage.advance(1000); expect(storage.root.dataset['heroShare']).toBe('0'); expect(storage.frames.size).toBe(0); expect(storage.request).not.toHaveBeenCalled(); storage.hero.dispose();
  });
});

describe('Diptych controller', () => {
  it('arrives to 42% in 720ms, and settles immediately with reduced motion', () => {
    const h = harness(); h.hero.arrive(); expect(h.root.dataset['heroShare']).toBe('0'); h.advance(720); expect(h.root.dataset['heroShare']).toBe('0.42'); h.hero.dispose();
    const reduced = harness(true); reduced.hero.arrive(); expect(reduced.root.dataset['heroShare']).toBe('0.42'); reduced.hero.dispose();
  });
  it('hover never moves the seam; zero-velocity and 93% releases do not commit', () => {
    const h = harness(); h.hero.arrive(); h.advance(720); const before = h.root.dataset['heroShare'];
    h.pointer('pointermove', 300, h.root); expect(h.root.dataset['heroShare']).toBe(before);
    h.pointer('pointerdown', 452); h.advance(100); h.pointer('pointermove', -262); h.advance(100); h.pointer('pointerup', -262); h.advance(3200);
    expect(Number(h.root.dataset['heroShare'])).toBeCloseTo(0.93); expect(h.request).not.toHaveBeenCalled(); h.hero.dispose();
  });
  it('a leftward throw reaches commit, and keyboard End also commits', () => {
    const h = harness(); h.hero.arrive(); h.advance(720); h.pointer('pointerdown', 452); h.advance(20); h.pointer('pointermove', -310); h.pointer('pointerup', -310); h.advance(3200);
    expect(h.request).toHaveBeenCalledWith('light', { scene: 'wipe', below: 600 }); expect(h.base.dataset['theme']).toBe('light'); expect(h.far.dataset['theme']).toBe('dark');
    h.key('End'); h.advance(360); expect(h.controller.theme).toBe('dark'); h.hero.dispose();
  });
  it('storage commits cancel a drag and a glide, re-seat schemes and permit another reveal', () => {
    const h = harness(); h.hero.arrive(); h.advance(720); h.pointer('pointerdown', 452); h.storage('light');
    expect(h.root.releasePointerCapture).toHaveBeenCalledWith(1); expect(h.root.dataset['heroShare']).toBe('0.42');
    expect(h.page.dataset['theme']).toBe('light'); expect(h.base.dataset['theme']).toBe('light'); expect(h.far.dataset['theme']).toBe('dark');
    h.pointer('pointermove', 0); expect(h.root.dataset['heroShare']).toBe('0.42');
    h.key('PageUp'); h.advance(160); const stepped = h.root.dataset['heroShare']; expect(stepped).not.toBe('0.42');
    h.pointer('pointerdown', 690); h.advance(20); h.pointer('pointermove', 620); h.pointer('pointerup', 620); h.storage('dark'); h.advance(3200);
    expect(h.root.dataset['heroShare']).toBe('0.42'); expect(h.base.dataset['theme']).toBe('dark'); expect(h.request).not.toHaveBeenCalled(); h.hero.dispose();
  });
  it('a theme change keeps the resting share and swaps the schemes', () => {
    const h = harness(); h.hero.arrive(); h.advance(720); h.key('ArrowRight'); h.advance(160); h.key('ArrowRight'); h.advance(160);
    const rested = h.root.dataset['heroShare']; expect(Number(rested)).toBeCloseTo(0.32, 6);
    h.controller.request('light'); expect(h.root.dataset['heroShare']).toBe(rested);
    expect(h.base.dataset['theme']).toBe('light'); expect(h.far.dataset['theme']).toBe('dark'); h.hero.dispose();
  });
  it('a thrown commit comes back at the throw\'s starting share', async () => {
    const h = harness(); h.hero.arrive(); h.advance(720); const complete = h.hero.throwAcross(); h.advance(720);
    expect(await complete).toBe('committed'); expect(h.controller.theme).toBe('light');
    comeBack(h); expect(h.root.dataset['heroShare']).toBe('0.42'); expect(h.base.dataset['theme']).toBe('light'); expect(h.far.dataset['theme']).toBe('dark');
    h.pointer('pointerdown', 452); h.advance(20); h.pointer('pointermove', -310); h.pointer('pointerup', -310); h.advance(3200);
    expect(h.controller.theme).toBe('dark'); comeBack(h); expect(h.root.dataset['heroShare']).toBe('0.42'); h.hero.dispose();
  });
  it('reduced motion keeps the share too', async () => {
    const h = harness(true); h.hero.arrive(); expect(h.root.dataset['heroShare']).toBe('0.42');
    h.controller.request('light'); expect(h.root.dataset['heroShare']).toBe('0.42');
    const complete = h.hero.throwAcross(); expect(await complete).toBe('committed');
    expect(h.controller.theme).toBe('dark'); expect(h.root.dataset['heroShare']).toBe('0.42'); h.hero.dispose();
  });
  it('the first paint before arrival is still 0', () => {
    const h = harness(); expect(h.root.dataset['heroShare']).toBe('0'); h.storage('light'); expect(h.root.dataset['heroShare']).toBe('0'); h.hero.dispose();
  });
  it('throws in 720ms; a storage commit supersedes the pending throw without another commit', async () => {
    const h = harness(); const complete = h.hero.throwAcross(); h.advance(719); expect(h.request).not.toHaveBeenCalled(); h.advance(1);
    expect(await complete).toBe('committed'); expect(h.controller.theme).toBe('light');
    const stale = h.hero.throwAcross(); h.advance(100); h.storage('dark'); expect(await stale).toBe('superseded'); h.advance(720);
    expect(h.request).toHaveBeenCalledTimes(1); expect(h.root.dataset['heroShare']).toBe('0'); h.hero.dispose();
  });
  /** A browser takes a picture of the page before it changes the scheme, so a request lands a moment later. */
  const held = (h: ReturnType<typeof harness>) => {
    const updates: (() => void)[] = [], never = new Promise(() => {});
    Object.assign(h.page, { animate: () => ({ finished: never, cancel: () => {} }) });
    Object.assign(h.page.ownerDocument, { startViewTransition: (update: () => void) => { updates.push(update); return { ready: never, finished: never, skipTransition: () => {} }; } });
    return () => { for (const update of updates.splice(0)) update(); };
  };
  it('a press between the seam\'s arrival and the page\'s turns both back', () => {
    const h = harness(), land = held(h); h.hero.arrive(); h.advance(720); void h.hero.throwAcross(); h.advance(720);
    expect(h.root.dataset['heroShare']).toBe('1'); expect(h.controller.theme).toBe('dark');
    h.hero.cancelThrow(); land(); h.advance(360);
    expect(h.controller.theme).toBe('dark'); expect(h.base.dataset['theme']).toBe('dark'); expect(h.root.dataset['heroShare']).toBe('0.42'); h.hero.dispose();
  });
  it('a second throw in that moment cannot leave the hero in the other scheme', () => {
    const h = harness(), land = held(h); void h.hero.throwAcross(); h.advance(720); void h.hero.throwAcross(); land();
    expect(h.controller.theme).toBe('light'); expect(h.base.dataset['theme']).toBe('light'); expect(h.root.dataset['heroShare']).toBe('0'); h.hero.dispose();
  });
  it('a page hidden mid-crossing arrives, and a drag left at the far edge does too', () => {
    const hide = (h: ReturnType<typeof harness>) => { Object.assign(h.page.ownerDocument, { hidden: true }); h.page.ownerDocument.dispatchEvent(new Event('visibilitychange')); };
    for (const time of [100, 700]) { const h = harness(); void h.hero.throwAcross(); h.advance(time); hide(h); expect(h.controller.theme).toBe('light'); expect(h.root.dataset['heroShare']).toBe('0'); h.hero.dispose(); }
    const h = harness(); h.pointer('pointerdown', 1040); h.advance(20); h.pointer('pointermove', -340); expect(Number(h.root.dataset['heroShare'])).toBeGreaterThan(.95);
    hide(h); expect(h.controller.theme).toBe('light'); expect(h.root.dataset['heroShare']).toBe('0'); h.hero.dispose();
  });
  it('a seam caught near the end of a throw does not come to rest there', () => {
    const h = harness(); void h.hero.throwAcross(); h.advance(600); const share = Number(h.root.dataset['heroShare']); expect(share).toBeGreaterThan(.95); expect(share).toBeLessThan(1);
    const x = (1 - share) * 1400 - 360; h.pointer('pointerdown', x); h.advance(20); h.pointer('pointermove', x - 10); h.pointer('pointerup', x - 10); h.advance(3200);
    expect(h.controller.theme).toBe('light'); comeBack(h); expect(h.root.dataset['heroShare']).toBe('0.42'); h.hero.dispose();
  });
  it('is on screen only while a good part of it shows', () => {
    const h = harness(); expect(h.hero.onScreen()).toBe(true); h.setHeight(226); expect(h.hero.onScreen()).toBe(true); h.setHeight(200); expect(h.hero.onScreen()).toBe(false); h.hero.dispose();
  });
  it('a throw given its caller\'s start keeps that clock', async () => {
    const h = harness(); h.advance(40); const complete = h.hero.throwAcross(30); h.advance(709); expect(h.request).not.toHaveBeenCalled(); h.advance(1);
    expect(await complete).toBe('committed'); h.hero.dispose();
  });
  it('disposal supersedes a throw; reduced motion commits it synchronously', async () => {
    const h = harness(); const cancelled = h.hero.throwAcross(); h.advance(100); h.hero.dispose(); expect(await cancelled).toBe('superseded'); expect(h.request).not.toHaveBeenCalled();
    const reduced = harness(); const complete = reduced.hero.throwAcross(); reduced.advance(100); reduced.reduced.matches = true; reduced.reduced.dispatchEvent(new Event('change'));
    expect(reduced.controller.theme).toBe('light'); expect(await complete).toBe('committed'); reduced.hero.dispose();
  });
  it('resize preserves share and recomputes geometry; arrival cannot override user intent', () => {
    const h = harness(); h.hero.arrive(); h.advance(720); h.setWidth(1200); h.resize.dispatchEvent(new Event('resize'));
    expect(h.root.dataset['heroShare']).toBe('0.42'); expect(h.far.style.clipPath).toBe(seamGeometry(0.42, 1200, 600).clip);
    expect(Number.parseFloat(h.handle.style.left)).toBeGreaterThanOrEqual(80); expect(Number.parseFloat(h.handle.style.left)).toBeLessThanOrEqual(1120);
    h.key('Home'); h.advance(360); h.hero.arrive(); h.advance(720); expect(h.root.dataset['heroShare']).toBe('0'); h.hero.dispose();
  });
  it('over text only the seam itself grabs, and form controls never do', () => {
    const h = harness(); h.hero.arrive(); h.advance(720);
    const over = (selector: string): Node => { const node = new Node(); node.closest = (wanted) => wanted.split(', ').includes(selector) ? node : null; return node; };
    const seam = (1 - 0.42) * 1400 - 360;
    h.pointer('pointerdown', seam - 20, over('textarea')); expect(h.root.setPointerCapture).not.toHaveBeenCalled();
    h.pointer('pointerdown', seam, over('select')); expect(h.root.setPointerCapture).not.toHaveBeenCalled();
    expect(h.pointer('pointerdown', seam - 20, h.root).defaultPrevented).toBe(true); h.pointer('pointerup', seam - 20);
    expect(h.root.setPointerCapture).toHaveBeenCalledTimes(1); h.advance(1000);
    expect(h.pointer('pointerdown', (1 - Number(h.root.dataset['heroShare'])) * 1400 - 356, over('textarea')).defaultPrevented).toBe(true);
    expect(h.root.setPointerCapture).toHaveBeenCalledTimes(2); h.hero.dispose();
  });
  it('nothing drags the seam at phone width, and the switch wipes the page instead of throwing it', () => {
    const h = harness(); h.setWidth(600); h.resize.dispatchEvent(new Event('resize')); h.hero.arrive(); h.advance(720);
    const seam = (1 - 0.42) * 1200 - 360;
    for (const target of [h.root, h.handle]) expect(h.pointer('pointerdown', seam, target).defaultPrevented).toBe(false);
    expect(h.root.setPointerCapture).not.toHaveBeenCalled();
    expect(h.hero.onScreen()).toBe(false); h.setWidth(601); h.resize.dispatchEvent(new Event('resize')); expect(h.hero.onScreen()).toBe(true); h.hero.dispose();
  });
  it('a phone keeps the other scheme in the top right corner, also when the scheme changes before it arrived', () => {
    const phone = () => { const h = harness(); h.setWidth(390); h.setHeight(1035); h.resize.dispatchEvent(new Event('resize')); return h; };
    const corner = cornerGeometry(RESTING, 390).clip;
    const h = phone(); expect(h.far.style.clipPath).toBe('polygon(390px 0, 390px 0, 390px 0px)');
    h.hero.arrive(); h.advance(720); expect(h.far.style.clipPath).toBe(corner);
    expect(['x1', 'y1', 'x2', 'y2'].map((name) => Number(h.line.getAttribute(name)))).toEqual([390 - cornerReach(390), 0, 390, cornerReach(390)]);
    h.controller.request('light', { scene: 'none' }); expect(h.far.style.clipPath).toBe(corner); expect(h.far.dataset['theme']).toBe('dark'); expect(h.frames.size).toBe(0); h.hero.dispose();
    const early = phone(); early.hero.arrive(); early.advance(100); early.controller.request('light', { scene: 'none' });
    expect(early.far.style.clipPath).toBe(corner); expect(early.frames.size).toBe(0); early.hero.dispose();
  });
  it('presses on links do not grab and pointercancel releases capture and settles', () => {
    const h = harness(); const link = new Node(); link.closest = () => link; h.pointer('pointerdown', 300, link); expect(h.root.setPointerCapture).not.toHaveBeenCalled();
    h.pointer('pointerdown', 440); h.pointer('pointercancel', 440); expect(h.root.releasePointerCapture).toHaveBeenCalledWith(1); h.hero.dispose();
  });
});

for (const released of [true, false]) it(`renders two complete layers with one operable set of controls, released=${released}`, () => {
  const html = renderHero({ released }), [live, picture] = [html.split('data-hero-far')[0]!, html.split('data-hero-far')[1]!.split('<svg class="hero-seam-svg"')[0]!];
  expect(html.match(/<header class="site-head">/g)).toHaveLength(1); expect(html.match(/<h1\b/g)).toHaveLength(1);
  expect(picture).toContain('aria-hidden="true" inert'); expect(picture).not.toMatch(/\bid=|<(?:a|button|select|header|nav|h1)\b|\brole=/);
  expect(html).toContain('role="slider" tabindex="0"'); expect(html).toContain('aria-valuenow="0"');
  const text = (layer: string) => layer.replace(/<select[\s\S]*?<\/select>/, 'TypeScript').replace(/<a class="skip-link"[\s\S]*?<\/a>|<span class="visually-hidden">[\s\S]*?<\/span>/g, '').replace(/^[^>]*>/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  expect(text(picture)).toBe(text(live.split('data-hero-base')[1]!).replace(/ <div class="hero-layer.*$/, ''));
  expect(live.includes('https://marketplace.visualstudio.com/')).toBe(released); expect(live.includes('https://vscode.dev/')).toBe(released);
  expect(live.includes('https://github.com/sltsh/aion#install')).toBe(!released);
});

it('gates the far picture, seam and handle on JavaScript', () => {
  const css = readFileSync(new URL('../src/styles/hero.css', import.meta.url), 'utf8');
  expect(css).toMatch(/\.hero-far\s*\{[^}]*pointer-events: none/s);
  expect(css).toContain('.hero-far, .hero-seam-svg, .hero-handle { display: none; }');
  expect(css).toContain('.js .hero-far, .js .hero-seam-svg, .js .hero-handle { display: block; }');
});

it('observes later intrinsic size changes and disconnects on disposal', () => {
 let deliver=()=>{};const disconnect=vi.fn();
 vi.stubGlobal('ResizeObserver',class {constructor(callback:()=>void){deliver=callback;}observe(){}disconnect=disconnect;});
 try {const h=harness();h.hero.arrive();h.advance(720);h.setHeight(790);deliver();expect(h.root.dataset['heroShare']).toBe('0.42');expect(h.far.style.clipPath).toBe(seamGeometry(0.42,800,790).clip);h.hero.dispose();expect(disconnect).toHaveBeenCalledOnce();}finally{vi.unstubAllGlobals();}
});

it('rests the seam in the last word of the headline, follows it on a resize and runs the stripes beside it', () => {
  const word = { left: 500, top: 100, width: 100, height: 80 }, h = harness(false, word), centre = () => word.left + word.width / 2 + word.top + word.height / 2;
  h.hero.arrive(); h.advance(720); expect(Number(h.root.dataset['heroShare'])).toBeCloseTo(1 - centre() / 1400, 12);
  // The stripes measure from the corner of the letters, which stand 200px left of the last word.
  expect(h.root.style.setProperty).toHaveBeenLastCalledWith('--site-edge', `${((centre() - 300 - 100) / Math.SQRT2).toFixed(1)}px`);
  word.left = 540; h.resize.dispatchEvent(new Event('resize')); expect(Number(h.root.dataset['heroShare'])).toBeCloseTo(1 - centre() / 1400, 12);
  h.key('PageUp'); h.advance(160); const moved = h.root.dataset['heroShare']; word.left = 520; h.resize.dispatchEvent(new Event('resize')); expect(h.root.dataset['heroShare']).toBe(moved);
  h.key('End'); h.advance(360); comeBack(h); expect(Number(h.root.dataset['heroShare'])).toBeCloseTo(1 - centre() / 1400, 12); h.hero.dispose();
});
