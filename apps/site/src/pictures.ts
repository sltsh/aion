/** Loads a capture's other scheme once the capture itself is in view, so a switch never uncovers an empty window. */
export function mountPictures(doc: Document): () => void {
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      seen.unobserve(target);
      for (const twin of target.parentElement!.querySelectorAll<HTMLImageElement>('img[data-only]')) if (twin !== target) twin.loading = 'eager';
    }
  });
  for (const image of doc.querySelectorAll('img[data-only]')) seen.observe(image);
  return () => seen.disconnect();
}
