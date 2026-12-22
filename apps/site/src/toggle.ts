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
  const pictures = [...doc.querySelectorAll<HTMLElement>('[data-scheme-picture]')];
  let throwing: Promise<unknown> | undefined;

  const label = (): void => {
    const next = other(theme.theme);
    for (const button of buttons) { button.textContent = SHELL.toggle[next].label; button.setAttribute('aria-label', SHELL.toggle[next].name); button.hidden = false; }
    // The picture is the page in the other scheme, where the switch offers this one.
    for (const picture of pictures) { picture.textContent = SHELL.toggle[theme.theme].label; picture.hidden = false; }
  };
  const press = (): void => {
    if (throwing) { throwing = undefined; hero!.cancelThrow(); return; }
    if (!hero?.onScreen()) { theme.request(other(theme.theme), { scene: 'wipe' }); return; }
    const mine = throwing = hero.throwAcross();
    void mine.finally(() => { if (throwing === mine) throwing = undefined; });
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
  const unsubscribe = theme.subscribe(label);
  label();
  return () => { lifetime.abort(); unsubscribe(); };
}
