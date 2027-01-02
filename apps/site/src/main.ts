import '@sltsh/aion-css/aion.css';
import './brand/slt-brand.css';
import './styles/base.css';
import './styles/shell.css';
import './styles/hero.css';
import './styles/editor.css';
import './styles/palette.css';
import './styles/windows.css';
import './styles/install.css';
import './styles/pictures.css';
import './styles/why.css';
import './styles/intro.css';
import { mountBar } from './bar.js';
import { mountCopy } from './copy.js';
import { mountEditor } from './editor/controller.js';
import type { Rules } from './editor/highlight.js';
import { mountHero } from './hero/controller.js';
import { mountMirror } from './hero/mirror.js';
import { isHomepagePath, runIntro, shouldPlayIntro } from './intro.js';
import type { SchemeMeasures } from './measures.js';
import { mountPicker } from './picker.js';
import { mountPictures } from './pictures.js';
import { mountScroll } from './scroll.js';
import { initializeTheme, syncFavicons } from './theme.js';
import { mountToggles } from './toggle.js';

const root = document.documentElement;
const lifetime = new AbortController();
const { signal } = lifetime;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const ease = getComputedStyle(root).getPropertyValue('--slt-ease-out').trim();
const store = (name: 'localStorage' | 'sessionStorage'): Storage | null => { try { return window[name]; } catch { return null; } };
const island = (id: string): unknown => JSON.parse(document.getElementById(id)?.textContent ?? 'null');

const theme = initializeTheme({
  root,
  storageEvents: window,
  media: window.matchMedia('(prefers-color-scheme: light)'),
  storage: store('localStorage'),
  updateAssets: (next) => syncFavicons(document.querySelectorAll<HTMLLinkElement>('link[data-theme-favicon]'), next),
});

const status = document.querySelector<HTMLElement>('.page-status');
let clearing: number | undefined;
/** Spoken for everyone who listens; an error also shows, for long enough to read. */
const announce = (message: string, kind?: 'error'): void => {
  if (!status) return;
  window.clearTimeout(clearing);
  status.textContent = message; status.toggleAttribute('data-visible', kind === 'error');
  if (kind) clearing = window.setTimeout(() => { if (status.textContent === message) { status.textContent = ''; status.removeAttribute('data-visible'); } }, 8000);
};

const heroRoot = document.querySelector<HTMLElement>('[data-hero]')!;
const hero = mountHero(heroRoot, theme, { now: () => performance.now(), raf: (callback) => requestAnimationFrame(callback), cancelRaf: (id) => cancelAnimationFrame(id), reducedMotion, resize: window });
root.classList.add('js'); root.dataset.client = 'ready';
const disposeEditor = mountEditor(heroRoot, {
  highlighter: async () => (await import('./editor/highlight.js')).createHighlighter(island('aion-rules') as Rules),
  announce,
});
const disposeMirror = mountMirror(heroRoot);
const disposeToggles = mountToggles(document, theme, hero);
const disposeCopy = mountCopy(document);
const disposeBar = mountBar(document);
const disposePictures = mountPictures(document);
const navigationType = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
const disposePicker = mountPicker(document, { reducedMotion, announce, arriving: navigationType === undefined || navigationType === 'navigate' });
const disposeScroll = mountScroll(document, reducedMotion);

// A theme chosen during the intro is an interaction, so the seam stays where it is. Nothing opens twice for a visitor who comes back.
const introGeneration = theme.generation;
const arrive = (): void => {
  if (theme.generation === introGeneration && navigationType !== 'back_forward') hero.arrive();
  // The stripes have their run on a phone. Widened and narrowed again, the page would play it once more.
  const run = heroRoot.querySelector('.hero-headline')!.getAnimations();
  void Promise.allSettled(run.map((one) => one.finished)).then(() => { root.dataset.sltStill = ''; });
};
const playIntro = (): boolean => {
  const { hash, pathname } = window.location;
  if (!isHomepagePath(pathname) || !shouldPlayIntro({ reducedMotion: reducedMotion.matches, hash, session: store('sessionStorage'), navigationType })) return false;
  if (hash) {
    // The page is hidden behind the intro, so the browser's own jump to the fragment has to be repeated.
    const revealed = new MutationObserver(() => {
      if (root.hasAttribute('data-intro')) return;
      revealed.disconnect();
      let id = hash.slice(1);
      try { id = decodeURIComponent(id); } catch { /* A malformed escape names the raw fragment. */ }
      // An app's steps stand under the heading that names it.
      const target = document.getElementById(id);
      (target?.closest('[data-install]') ?? target)?.scrollIntoView({ behavior: 'instant' });
    });
    revealed.observe(root, { attributes: true, attributeFilter: ['data-intro'] });
  }
  try {
    const figures = island('aion-measures') as SchemeMeasures;
    void runIntro(document, figures, theme.theme, {
      reducedMotion, easing: ease, exitEasing: 'cubic-bezier(.64, 0, .78, 0)',
      themeGeneration: () => theme.generation, subscribeTheme: (listener) => theme.subscribe(listener),
      animate: (target, frames, options) => reducedMotion.matches || document.hidden || !target.isConnected ? undefined : target.animate(frames, options),
    }).then(arrive);
    return true;
  } catch { return false; }
};
if (!playIntro()) { root.removeAttribute('data-intro'); arrive(); }

// A transition already running ignores a changed preference, so end it.
reducedMotion.addEventListener('change', (event) => {
  if (event.matches) for (const effect of document.getAnimations()) effect.cancel();
}, { signal });
window.addEventListener('pagehide', (event) => {
  if (event.persisted) return;
  disposeScroll(); disposePicker(); disposePictures(); disposeBar(); disposeCopy(); disposeToggles(); disposeMirror(); disposeEditor(); hero.dispose(); theme.dispose(); lifetime.abort();
}, { signal });
