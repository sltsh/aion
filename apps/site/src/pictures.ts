/** Loads a capture's other scheme once the capture itself is in view, so a switch never uncovers an empty window. The windows in a row load together, so a swipe does not either. */
export function mountPictures(doc: Document): () => void {
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      seen.unobserve(target);
      for (const twin of (target.closest('[data-windows]') ?? target.parentElement!).querySelectorAll<HTMLImageElement>('img[data-only]')) if (twin !== target) twin.loading = 'eager';
    }
  });
  for (const image of doc.querySelectorAll('img[data-only]')) seen.observe(image);
  return () => seen.disconnect();
}
