import { CONTENT } from './content.js';
import type { SchemeMeasures } from './measures.js';
import { SHOWN_ROLES } from './roles.js';
import type { Theme } from './theme.js';

export const INTRO_KEY = 'aion-site-intro';

export const isHomepagePath = (pathname: string): boolean => pathname === '/' || pathname === '/index.html';

export function shouldPlayIntro(env: {
  readonly reducedMotion: boolean;
  readonly hash: string;
  readonly session: Pick<Storage, 'getItem' | 'setItem'> | null;
  readonly navigationType?: 'navigate' | 'reload' | 'back_forward' | 'prerender';
}): boolean {
  if (env.reducedMotion || env.navigationType === 'back_forward') return false;
  if (env.hash && env.navigationType !== 'reload') return false;
  let played = false;
  try { played = env.session?.getItem(INTRO_KEY) != null; } catch { /* Unavailable storage behaves like a first visit. */ }
  if (env.navigationType !== 'reload' && played) return false;
  try { env.session?.setItem(INTRO_KEY, 'played'); } catch { /* The intro can play without persisting its session marker. */ }
  return true;
}

export interface IntroEnv {
  readonly reducedMotion: Pick<MediaQueryList, 'matches' | 'addEventListener' | 'removeEventListener'>;
  readonly easing: string;
  readonly exitEasing: string;
  readonly themeGeneration: () => number;
  readonly subscribeTheme: (listener: () => void) => () => void;
  readonly animate: (target: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) => Pick<Animation, 'cancel'> | undefined;
}

export interface Box { readonly left: number; readonly top: number; readonly width: number; readonly height: number }
type Size = Pick<Box, 'width' | 'height'>;
const AIR = 10;

/** The size of a label's number. A box fits in a 45 degree band when its width and height together are
    no more than the band is wide, and the number is 3.2 times as wide as it is high. */
export const labelSize = (band: number): number => Math.max(18, Math.min(30, (band - 26) / 4.2));

/** The box of a label, from the 0.634em that every letter of Monaspace Neon takes. The font may still be on its way. */
export const labelBox = (role: string, number: string, size: number): Size => {
  const small = Math.max(11, size * .433);
  return { width: .634 * Math.max(role.length * small, number.length * size), height: 1.3 * small + 1.1 * size };
};

/** Where the middle of a label goes: on the middle line of its band, `x + y = line`, whole on the screen and
    clear of what stands over the bands. As far left as it can, or as near to that as there is room. */
export function labelSpot(line: number, label: Size, view: Size, over: readonly Box[], left: number): { readonly x: number; readonly y: number } {
  const halfX = label.width / 2, halfY = label.height / 2;
  // In the first and the last corner the two edges share what little is left.
  const edge = Math.max(0, Math.min(AIR, (line - halfX - halfY) / 2, (view.width + view.height - line - halfX - halfY) / 2));
  const high = Math.min(view.width - halfX - edge, line - halfY - edge), low = Math.min(high, Math.max(halfX + edge, line - (view.height - halfY - edge)));
  const fits = (x: number): boolean => x >= low && x <= high && over.every((box) =>
    x + halfX <= box.left || x - halfX >= box.left + box.width || line - x + halfY <= box.top || line - x - halfY >= box.top + box.height);
  const wanted = Math.min(high, Math.max(low, left + halfX));
  const beside = over.flatMap((box) => [box.left - halfX - AIR, box.left + box.width + halfX + AIR, line - (box.top - halfY - AIR), line - (box.top + box.height + halfY + AIR)]);
  const x = [wanted, ...beside.sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted)), low, high].find(fits) ?? wanted;
  return { x, y: line - x };
}

/** The intro plays in the dark scheme whatever the page is in: its colours are the brighter set. */
export function introMarkup(measures: SchemeMeasures): string {
  const slats = SHOWN_ROLES.map((role, index) => {
    const value = measures.syntax.find((entry) => entry.role === role)!;
    return `<div class="splash-intro__slat" data-intro-slat data-index="${index}" style="background:var(--s-${role})" aria-label="${role} ${value.ratio.toFixed(2)}"><span class="splash-intro__label" data-intro-role="${role}">${role}<b>${value.ratio.toFixed(2)}</b></span></div>`;
  }).join('');
  return `<div class="splash-intro" data-theme="dark" role="img" aria-label="${CONTENT.intro.label}"><div class="splash-intro__backdrop" aria-hidden="true"></div><div class="splash-intro__slats">${slats}</div><div class="splash-intro__center"><div class="splash-intro__plate"><img class="splash-intro__wordmark" src="/aion-wordmark-light.webp" alt="${CONTENT.intro.wordmark}" width="144" height="48"></div></div><span class="splash-intro__skip"><span class="on-keys">${CONTENT.intro.skip}</span><span class="on-touch">${CONTENT.intro.skipTouch}</span></span></div>`;
}

export function runIntro(doc: Document, measures: SchemeMeasures, scheme: Theme, env: IntroEnv): Promise<void> {
  const generation = env.themeGeneration();
  if (doc.hidden || env.reducedMotion.matches) {
    doc.documentElement.removeAttribute('data-intro');
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let done = false;
    let overlay: HTMLElement | undefined;
    let unsubscribeTheme = (): void => {};
    const animations: Pick<Animation, 'cancel'>[] = [];
    const timers: ReturnType<typeof setTimeout>[] = [];
    const clearTimers = (): void => { for (const timer of timers) clearTimeout(timer); timers.length = 0; };
    const finish = (): void => {
      if (done) return;
      done = true;
      clearTimers();
      doc.removeEventListener('keydown', finish);
      doc.removeEventListener('visibilitychange', onVisibility);
      env.reducedMotion.removeEventListener('change', onMotion);
      unsubscribeTheme();
      for (const animation of animations) {
        try { animation.cancel(); } catch { /* A settled animation needs no further work. */ }
      }
      overlay?.remove();
      doc.documentElement.removeAttribute('data-intro');
      resolve();
    };
    const onVisibility = (): void => { if (doc.hidden) finish(); };
    const onMotion = (): void => { if (env.reducedMotion.matches) finish(); };
    const animate = (element: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions): boolean => {
      try {
        const animation = env.animate(element, frames, { easing: env.easing, ...options });
        if (!animation) return false;
        animations.push(animation);
        return true;
      } catch {
        return false;
      }
    };

    try {
      const width = doc.defaultView?.innerWidth || 1440;
      const height = doc.defaultView?.innerHeight || 900;
      overlay = doc.createElement('div');
      overlay.innerHTML = introMarkup(measures);
      doc.body.append(overlay);
      const slats = [...overlay.querySelectorAll<HTMLElement>('[data-intro-slat]')];
      if (slats.length !== 8) { finish(); return; }
      const band = (width + height) / 8 + 2;
      const number = labelSize(band);
      overlay.querySelector<HTMLElement>('.splash-intro')?.style?.setProperty('--site-label', `${number}px`);
      const over = ['.splash-intro__plate', '.splash-intro__skip'].flatMap((name) => overlay!.querySelector<HTMLElement>(name)?.getBoundingClientRect?.() ?? []);
      slats.forEach((slat, index) => {
        const left = index * (band - 2) - height;
        const center = index * (band - 2) + band / 2;
        slat.style.left = `${Math.round(left)}px`;
        slat.style.width = `${Math.round(band + height)}px`;
        slat.style.clipPath = `polygon(${height}px 0,100% 0,calc(100% - ${height}px) 100%,0 100%)`;
        const label = slat.querySelector<HTMLElement>('.splash-intro__label');
        if (label) {
          const role = SHOWN_ROLES[index]!, size = labelBox(role, measures.syntax.find((entry) => entry.role === role)!.ratio.toFixed(2), number);
          const spot = labelSpot(center, size, { width, height }, over, width < 600 ? 16 : 40);
          label.style.left = `${Math.round(spot.x - size.width / 2 - left)}px`;
          label.style.top = `${Math.round(spot.y - size.height / 2)}px`;
        }
      });
      doc.addEventListener('keydown', finish);
      // Leaving on pointerdown would hand the rest of the tap to the editor beneath, and a phone opens its keyboard.
      // The listeners sit on the overlay because iOS sends no click to the document for a plain element.
      overlay.addEventListener('click', finish);
      // A swipe ends in pointercancel instead of a click.
      overlay.addEventListener('pointercancel', finish);
      doc.addEventListener('visibilitychange', onVisibility);
      env.reducedMotion.addEventListener('change', onMotion);
      unsubscribeTheme = env.subscribeTheme(() => {
        if (env.themeGeneration() !== generation || doc.documentElement.dataset['theme'] !== scheme) finish();
      });
      for (const [index, slat] of slats.entries()) {
        if (!animate(slat, [{ transform: `translateX(${-width - height}px)` }, { transform: 'none' }], {
          duration: 560, delay: 70 * index, fill: 'backwards',
        })) { finish(); return; }
      }
      const exitAfter = 80 + 7 * 70 + 560 + 700;
      timers.push(setTimeout(() => {
        if (done) return;
        // The page must already paint beneath every translucent exit frame.
        doc.documentElement.removeAttribute('data-intro');
        for (const [index, slat] of slats.entries()) {
          if (!animate(slat, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${width + height}px)`, opacity: 0 }], {
            duration: 560, delay: 70 * index, fill: 'forwards', easing: env.exitEasing,
          })) { finish(); return; }
        }
        const plate = overlay?.querySelector<HTMLElement>('.splash-intro__plate');
        if (plate && !animate(plate, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' })) { finish(); return; }
        const backdrop = overlay?.querySelector<HTMLElement>('.splash-intro__backdrop');
        if (backdrop && !animate(backdrop, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' })) { finish(); return; }
        timers.push(setTimeout(finish, 70 * 7 + 560));
      }, exitAfter));
    } catch {
      finish();
    }
  });
}
