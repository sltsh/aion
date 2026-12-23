import { describe, expect, it, vi } from 'vitest';
import { mountScroll } from '../src/scroll.js';

function harness(reduced = false) {
  const root = { style: { scrollBehavior: '', removeProperty: vi.fn(() => { root.style.scrollBehavior = ''; }) } };
  const doc = Object.assign(new EventTarget(), { documentElement: root });
  const dispose = mountScroll(doc as unknown as Document, { matches: reduced } as MediaQueryList);
  const click = (link: { skip?: boolean } | null, keys: Partial<MouseEvent> = {}) => {
    const event = Object.assign(new Event('click'), keys);
    Object.defineProperty(event, 'target', { value: { closest: () => link && { matches: () => Boolean(link.skip) } } }); doc.dispatchEvent(event); return root.style.scrollBehavior;
  };
  return { doc, root, click, dispose };
}

describe('scrolling to a section', () => {
  it('glides for one link and hands scrolling back when it arrives', () => {
    const h = harness(); expect(h.click({})).toBe('smooth');
    h.doc.dispatchEvent(new Event('scrollend')); expect(h.root.style.scrollBehavior).toBe(''); h.dispose();
  });
  it('hands scrolling back without the scrollend event too', () => {
    vi.useFakeTimers();
    try { const h = harness(); h.click({}); vi.runAllTimers(); expect(h.root.style.scrollBehavior).toBe(''); h.dispose(); expect(vi.getTimerCount()).toBe(0); } finally { vi.useRealTimers(); }
  });
  it('jumps for reduced motion, the skip link, new tabs and everything that is no link', () => {
    expect(harness(true).click({})).toBe(''); const h = harness();
    expect(h.click({ skip: true })).toBe(''); expect(h.click({}, { ctrlKey: true })).toBe(''); expect(h.click(null)).toBe('');
  });
});
