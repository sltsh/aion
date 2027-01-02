const LIVE = '.site-brand, .site-nav a, .slt-switch, .source-link, .hero-primary, .hero-secondary, .code-file, .code-own, .code-language select';
const DRAWN = '.site-brand, .site-nav > span, .slt-switch, .source-link, .hero-primary, .hero-secondary, .code-file, .code-own, .code-language';

/** The picture of the other scheme lies over the live layer, so it shows what the pointer and the keyboard are on.
    Both layers draw the same controls in the same order. */
export function mountMirror(hero: HTMLElement): () => void {
  const lifetime = new AbortController(), { signal } = lifetime;
  const base = hero.querySelector<HTMLElement>('[data-hero-base]')!, far = hero.querySelector<HTMLElement>('[data-hero-far]')!;
  const live = [...base.querySelectorAll<HTMLElement>(LIVE)], drawn = [...far.querySelectorAll<HTMLElement>(DRAWN)];
  const mark = (name: 'data-hover' | 'data-focus' | 'data-press', on: boolean) => (event: Event): void => {
    const control = (event.target as Element).closest<HTMLElement>(LIVE), picture = control && drawn[live.indexOf(control)];
    if (picture) picture.toggleAttribute(name, on && (name !== 'data-focus' || control.matches(':focus-visible')));
  };
  for (const [type, name, on] of [['pointerover', 'data-hover', true], ['pointerout', 'data-hover', false], ['pointerdown', 'data-press', true], ['pointerup', 'data-press', false], ['pointerout', 'data-press', false], ['pointercancel', 'data-press', false], ['focusin', 'data-focus', true], ['focusout', 'data-focus', false]] as const)
    base.addEventListener(type, mark(name, on), { signal });
  // On a narrow screen the row of files scrolls sideways.
  const files = base.querySelector<HTMLElement>('.code-files')!, copy = far.querySelector<HTMLElement>('.code-files')!;
  files.addEventListener('scroll', () => { copy.scrollLeft = files.scrollLeft; }, { signal });
  return () => lifetime.abort();
}
