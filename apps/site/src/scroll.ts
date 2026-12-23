/** Longer than any browser takes, for those without the scrollend event. */
const LONGEST_MS = 1600;

/**
 * Glides to a section when a link on the page asks for it. Smooth scrolling is on only for that
 * jump: left on, it would also slow the Tab key, the back button and the browser's own search.
 */
export function mountScroll(doc: Document, reducedMotion: MediaQueryList): () => void {
  const lifetime = new AbortController(), { signal } = lifetime, root = doc.documentElement;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = (): void => { clearTimeout(timer); root.style.removeProperty('scroll-behavior'); };
  doc.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reducedMotion.matches) return;
    const link = (event.target as Element | null)?.closest?.('a[href^="#"]');
    if (!link || link.matches('.skip-link')) return;
    root.style.scrollBehavior = 'smooth';
    clearTimeout(timer); timer = setTimeout(stop, LONGEST_MS);
  }, { signal });
  doc.addEventListener('scrollend', stop, { signal });
  return () => { lifetime.abort(); stop(); };
}
