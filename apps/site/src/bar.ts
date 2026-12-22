import { SHELL } from './content.js';

/** Swaps the header for the thin bar once it has scrolled away, and marks the section being read. */
export function mountBar(doc: Document): () => void {
  const bar = doc.querySelector<HTMLElement>('[data-bar]')!, header = doc.querySelector<HTMLElement>('header.site-head')!;
  const swap = new IntersectionObserver(([entry]) => {
    const away = !entry!.isIntersecting && entry!.boundingClientRect.bottom <= 0;
    bar.toggleAttribute('data-on', away);
    // One set of links at a time, for the keyboard and for screen readers.
    header.inert = away;
  });
  swap.observe(header);
  const links = new Map(SHELL.nav.map(({ id }) => [id as string, bar.querySelector<HTMLElement>(`a[href="#${id}"]`)!]));
  const reading = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const link = links.get(target.id)!;
      if (isIntersecting) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
    }
  }, { rootMargin: '-40% 0px -59% 0px' });
  for (const id of links.keys()) reading.observe(doc.getElementById(id)!);
  return () => { swap.disconnect(); reading.disconnect(); };
}
