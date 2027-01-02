import { CONTENT, portRequest } from './content.js';

export interface PickerEnv {
  readonly reducedMotion: MediaQueryList;
  readonly announce: (message: string) => void;
  /** Whether the visitor came by a link. After a reload the browser puts the page back where it was. */
  readonly arriving: boolean;
}

const plain = (text: string): string => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** How well a name answers what was typed: 0 is best, and undefined is no answer. */
export const rank = (name: string, words: string, typed: string): number | undefined => {
  const full = plain(name), wanted = plain(typed);
  if (!wanted) return 0;
  // "VS Code" is also found as "vscode", and "T3Code" as "t3 code".
  if (full.startsWith(wanted) || full.replaceAll(' ', '').startsWith(wanted.replaceAll(' ', ''))) return 0;
  if (` ${full}`.includes(` ${wanted}`)) return 1;
  if (full.includes(wanted)) return 2;
  return ` ${plain(words)}`.includes(` ${wanted}`) ? 3 : undefined;
};

/** The heading of the install section opens the list of apps, and the list decides which steps and picture show. */
export function mountPicker(doc: Document, { reducedMotion, announce, arriving }: PickerEnv): () => void {
  const view = doc.defaultView!, lifetime = new AbortController(), { signal } = lifetime;
  const find = <T extends HTMLElement>(selector: string): T => doc.querySelector<T>(selector)!;
  const section = find('[data-install]'), button = find<HTMLButtonElement>('[data-pick]'), name = find('[data-pick-name]');
  const panel = find('[data-picker]'), field = find<HTMLInputElement>('[data-picker-field]'), none = find('[data-picker-none]'), stage = find('[data-stage]'), turns = find('[data-turns]'), bar = find('[data-bar]');
  const links = [...panel.querySelectorAll<HTMLAnchorElement>('a[data-app]')], kinds = [...panel.querySelectorAll<HTMLElement>('.picker-kind')];
  const pictures = [...stage.querySelectorAll<HTMLElement>('[data-shows]')];
  const scroll = (): void => section.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' });

  const settle = (): void => { for (const picture of pictures) { picture.removeAttribute('data-leaving'); picture.removeAttribute('data-arriving'); } };
  let opened = false, turn = 0;
  const filter = (): void => {
    const typed = field.value.trim();
    let best: { link: HTMLElement; score: number } | undefined, count = 0;
    for (const link of links) {
      const score = rank(link.textContent!, link.dataset['words'] ?? '', typed);
      link.parentElement!.hidden = score === undefined; link.removeAttribute('data-best');
      if (score === undefined) continue;
      count += 1; if (!best || score < best.score) best = { link, score };
    }
    for (const kind of kinds) kind.hidden = !kind.querySelector('li:not([hidden])');
    if (typed) best?.link.setAttribute('data-best', '');
    const missing = CONTENT.install.none.replace('*', () => typed);
    none.hidden = count > 0; none.querySelector('b')!.textContent = missing; none.querySelector('a')!.href = portRequest(typed);
    if (typed) announce(count ? CONTENT.install.matches(count) : missing);
  };
  const clear = (): void => { field.value = ''; filter(); };
  /** Both stand in the page until the edge has crossed. Pressed again on the way, it turns round where it is. */
  const toggle = (open: boolean): void => {
    button.setAttribute('aria-expanded', String(open));
    if (open) clear();
    if (open === opened) return;
    opened = open; const now = ++turn;
    // Safari gives a pressed button no focus, and the list is about to lose it.
    if (!open && panel.contains(doc.activeElement)) button.focus({ preventScroll: true });
    panel.hidden = stage.hidden = false; panel.inert = !open; stage.inert = open;
    turns.dataset['turn'] = open ? 'opening' : 'closing';
    void panel.offsetWidth; // A list that was hidden needs its first position before it can move from there.
    panel.toggleAttribute('data-open', open);
    const rest = (): void => {
      if (now !== turn) return;
      panel.hidden = !open; stage.hidden = open; panel.inert = stage.inert = false; delete turns.dataset['turn'];
      // A hidden picture ends its animation without saying so.
      if (open) settle(); else clear();
    };
    const moving = panel.getAnimations();
    if (moving.length) void Promise.allSettled(moving.map((one) => one.finished)).then(rest); else rest();
  };
  const show = (id: string): void => {
    const link = links.find((one) => one.dataset['app'] === id)!, how = doc.getElementById(id)!;
    name.textContent = link.textContent;
    for (const one of links) if (one === link) one.setAttribute('aria-current', 'true'); else one.removeAttribute('aria-current');
    for (const one of stage.querySelectorAll<HTMLElement>('.how')) one.toggleAttribute('data-on', one === how);
    const from = pictures.find((one) => one.hasAttribute('data-on'))!, to = pictures.find((one) => one.dataset['shows'] === how.dataset['picture'])!;
    if (from === to) return;
    settle(); from.removeAttribute('data-on'); to.setAttribute('data-on', '');
    // The last picture stays underneath until the new one covers it. Behind the list the new one is already there.
    if (!opened && !reducedMotion.matches) { from.setAttribute('data-leaving', ''); to.setAttribute('data-arriving', ''); to.addEventListener('animationend', settle, { once: true, signal }); }
  };
  /** The list is taller than the steps, so closing it from further down would leave the heading above the screen. */
  const close = (): void => {
    toggle(false); button.focus({ preventScroll: true });
    if (button.getBoundingClientRect().top < bar.offsetHeight) scroll();
  };
  const choose = (id: string, entry: 'pushState' | 'replaceState' = 'replaceState'): void => {
    show(id); close();
    view.history[entry](view.history.state, '', `#${id}`);
  };
  /** The address names an app: from a link on another site, or after going back. */
  const follow = (): boolean => {
    const id = view.location.hash.slice(1);
    if (!links.some((link) => link.dataset['app'] === id)) return false;
    show(id); toggle(false); return true;
  };

  button.addEventListener('click', () => {
    const open = !opened; toggle(open);
    if (!open) return;
    // On a touch screen the focus would bring up the keyboard over the list.
    if (view.matchMedia('(pointer: fine)').matches) field.focus({ preventScroll: true });
    if (panel.getBoundingClientRect().bottom > view.innerHeight) scroll();
  }, { signal });
  field.addEventListener('input', filter, { signal });
  panel.addEventListener('click', (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); choose(link.hash.slice(1));
  }, { signal });
  section.addEventListener('keydown', (event) => {
    if (!opened || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (!panel.contains(event.target as Node)) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const stops = [field, ...links.filter((link) => !link.parentElement!.hidden)], at = stops.indexOf(doc.activeElement as HTMLInputElement);
      event.preventDefault(); stops[Math.min(stops.length - 1, Math.max(0, at + (event.key === 'ArrowDown' ? 1 : -1)))]!.focus();
    } else if (event.target === field) {
      const best = links.find((link) => link.hasAttribute('data-best'));
      if (event.key === 'Enter' && best) { event.preventDefault(); choose(best.dataset['app']!); }
    } else if (event.key.length === 1 && event.key !== ' ') field.focus();
  }, { signal });
  // Left to the browser, a second press on the same window does nothing and Chromium leaves the focus up there.
  find('[data-windows]').addEventListener('click', (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); choose(link.hash.slice(1), link.hash === view.location.hash ? 'replaceState' : 'pushState'); scroll();
  }, { signal });
  view.addEventListener('hashchange', () => { if (follow()) { announce(`${CONTENT.install.title} ${name.textContent}`); scroll(); } }, { signal });
  button.disabled = false;
  if (follow() && arriving) section.scrollIntoView({ behavior: 'instant' });
  return () => lifetime.abort();
}
