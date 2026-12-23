import { SHELL } from './content.js';
import type { Hero } from './hero/controller.js';
import type { Theme, ThemeController } from './theme.js';

const other = (theme: Theme): Theme => theme === 'dark' ? 'light' : 'dark';

/**
 * The scheme switch. While the hero is on screen it throws the seam across, so the switch
 * and the drag end the same way; further down the page it wipes. A second press turns back.
 */
export function mountToggles(doc: Document, theme: ThemeController, hero: Hero | null): () => void {
  const lifetime = new AbortController(), { signal } = lifetime;
  const buttons = [...doc.querySelectorAll<HTMLButtonElement>('[data-scheme-toggle]')];
  const faces = [...buttons, ...doc.querySelectorAll<HTMLElement>('[data-scheme-picture]')];
  let throwing: Promise<unknown> | undefined;

  const show = (scheme: Theme): void => {
    for (const face of faces) { face.dataset['state'] = scheme; face.hidden = false; }
    for (const button of buttons) button.setAttribute('aria-label', SHELL.toggle[other(scheme)]);
  };
  const settle = (): void => { throwing = undefined; show(theme.theme); };
  const press = (): void => {
    if (throwing) { hero!.cancelThrow(); settle(); return; }
    if (!hero?.onScreen()) { theme.request(other(theme.theme), { scene: 'wipe' }); return; }
    // The switch leaves with the seam rather than waiting for the page to arrive.
    const next = other(theme.theme);
    show(next);
    const mine = throwing = hero.throwAcross();
    // A finished throw has asked for the scheme and the page follows a moment later. Until it does, a press still turns back.
    void mine.then((result) => { if (throwing === mine && (result === 'superseded' || theme.theme === next)) settle(); });
  };
  for (const button of buttons) button.addEventListener('click', press, { signal });
  // During the wipe the page is a snapshot that takes no clicks, so find the button under the pointer.
  doc.addEventListener('click', (event) => {
    if (!doc.documentElement.hasAttribute('data-theme-transition')) return;
    const hit = buttons.find((button) => {
      const box = button.getBoundingClientRect();
      return !button.contains(event.target as Node) && event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    });
    if (hit) { event.preventDefault(); event.stopImmediatePropagation(); press(); }
  }, { signal, capture: true });
  const unsubscribe = theme.subscribe(settle);
  settle();
  return () => { lifetime.abort(); unsubscribe(); };
}
