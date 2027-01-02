import type { Theme, ThemeController } from '../theme.js';
import { CONTENT } from '../content.js';
import { PHONE, RESTING, TAU, cornerGeometry, glide, inGrabBand, keyStep, releaseVelocity, restingShare, seamGeometry, shareAt, settle, thrownTo } from './seam.js';

export interface Hero {
  throwAcross(start?: number): Promise<'committed' | 'superseded'>;
  cancelThrow(): void;
  arrive(): void;
  onScreen(): boolean;
  dispose(): void;
}

interface EventSource { addEventListener(type: string, listener: EventListener): void; removeEventListener(type: string, listener: EventListener): void }
export interface HeroEnv {
  now(): number;
  raf(callback: (time: number) => void): number;
  cancelRaf(id: number): void;
  reducedMotion: MediaQueryList;
  resize: EventSource;
}
type Motion = { kind: 'throw' | 'arrival' | 'flick' | 'glide' | 'settle' | 'cancel' | 'key' | 'return'; generation: number; start?: number; from: number; target: number; duration: number; endpoint?: number; curve?: (time: number) => number; resolve?: (result: 'committed' | 'superseded') => void };
// A flick leaves by either edge; the switch and the keys change the scheme only at the far one.
const commits = ({ kind, target }: Motion): boolean => kind === 'flick' || (target === 1 && (kind === 'throw' || kind === 'key'));
const TEXT_BAND = 8;
const clamp = (p: number): number => Math.max(0, Math.min(1, p));
const other = (theme: Theme): Theme => theme === 'dark' ? 'light' : 'dark';
// Evaluate the shared cubic-bezier(.22,1,.36,1) for the injected RAF clock.
const ease = (x: number): number => {
  let lo = 0, hi = 1;
  for (let i = 0; i < 16; i += 1) {
    const t = (lo + hi) / 2, u = 1 - t;
    if (3 * u * u * t * 0.22 + 3 * u * t * t * 0.36 + t ** 3 < x) lo = t; else hi = t;
  }
  return x >= 1 ? 1 : 1 - (1 - (lo + hi) / 2) ** 3;
};

export function mountHero(root: HTMLElement, controller: ThemeController, env: HeroEnv): Hero {
  const base = root.querySelector<HTMLElement>('[data-hero-base]')!;
  const far = root.querySelector<HTMLElement>('[data-hero-far]')!;
  const handle = root.querySelector<HTMLElement>('[data-hero-handle]')!;
  const line = root.querySelector<SVGLineElement>('[data-hero-seam]')!;
  const farLine = root.querySelector<SVGLineElement>('[data-hero-seam-far]');
  const svg = line.ownerSVGElement;
  const initialGeneration = controller.generation;
  let interacted = false, arrived = false;
  // The seam rests in the last word of the headline, wherever the width of the page puts that.
  const word = base.querySelector<HTMLElement>('[data-hero-edge]'), letters = word?.parentElement;
  let resting = RESTING, lettersAt = 0;
  let p = 0, rest = 0, width = 0, height = 0, handleY = 0;
  let disposed = false, frame: number | undefined, motion: Motion | undefined;
  let drag: { id: number; offset: number; samples: [number, number][] } | undefined;
  let throwStart = 0;
  // Set from a crossing's end until the page follows: the share that looks the same once the schemes swap.
  let entering: 0 | 1 | undefined;

  /** How far the handle has let go of the hero's margin, to leave and come back with the seam. */
  const loose = (): number => {
    if (entering !== undefined) return 1;
    if (!motion || !(commits(motion) || motion.kind === 'return')) return 0;
    const { from, target } = motion, gone = from === target ? 1 : Math.abs((p - from) / (target - from));
    return motion.kind === 'return' ? 1 - gone : gone;
  };
  const phone = (): boolean => width > 0 && width <= PHONE;
  const paint = (): void => {
    const geometry = seamGeometry(p, width, height), corner = phone() ? cornerGeometry(p, width) : undefined;
    const clip = corner?.clip ?? geometry.clip;
    far.style.clipPath = clip;
    line.setAttribute('x1', String(corner?.from ?? geometry.top)); line.setAttribute('y1', '0');
    line.setAttribute('x2', String(corner ? width : geometry.bottom)); line.setAttribute('y2', String(corner?.to ?? height));
    if (farLine) {
      for (const name of ['x1', 'y1', 'x2', 'y2']) farLine.setAttribute(name, line.getAttribute(name)!);
      farLine.style.clipPath = clip;
    }
    const margin = Math.min(80, width / 2);
    const onSeam = geometry.top - handleY, inside = Math.max(margin, Math.min(width - margin, onSeam));
    handle.style.left = `${inside + (onSeam - inside) * loose()}px`;
    handle.style.top = `${handleY}px`;
    handle.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    handle.setAttribute('aria-valuetext', `${Math.round(p * 100)}% ${other(controller.theme) === 'light' ? CONTENT.hero.lightName : CONTENT.hero.darkName}`);
    root.dataset['heroShare'] = String(p);
    // The stripes in the letters run beside the seam: this is its distance from their corner.
    if (letters) root.style.setProperty('--site-edge', `${((geometry.top - lettersAt) / Math.SQRT2).toFixed(1)}px`);
  };
  const measure = (): void => {
    const box = root.getBoundingClientRect(); width = box.width; height = box.height;
    const editor = base.querySelector<HTMLElement>('.hero-editor');
    const actions = base.querySelector<HTMLElement>('.hero-actions');
    const editorTop = editor ? editor.getBoundingClientRect().top - box.top : undefined;
    handleY = editorTop === undefined ? height * 0.6
      : actions ? (actions.getBoundingClientRect().bottom - box.top + editorTop) / 2 : editorTop - 30;
    handleY = Math.max(60, Math.min(height - 30, handleY));
    if (word && letters) {
      const end = word.getBoundingClientRect(), all = letters.getBoundingClientRect();
      lettersAt = all.left + all.top - box.left - box.top;
      const before = resting;
      resting = phone() ? RESTING : shareAt(end.left + end.width / 2 - box.left, end.top + end.height / 2 - box.top, width, height);
      if (rest === before) { rest = resting; if (!motion && !drag && p === before) p = rest; }
      // A font that arrives while the seam is on its way moves the place it is going to.
      if (motion && motion.target === before && !commits(motion)) motion.target = resting;
    }
    svg?.setAttribute('width', String(width)); svg?.setAttribute('height', String(height)); paint();
  };
  const stop = (): void => {
    if (frame !== undefined) env.cancelRaf(frame);
    frame = undefined;
    const previous = motion; motion = undefined; previous?.resolve?.('superseded');
  };
  const endDrag = (): void => {
    if (drag) {
      try { root.releasePointerCapture(drag.id); } catch { /* Capture can already be released by the browser. */ }
    }
    drag = undefined; root.classList.remove('hero-dragging');
  };
  const commit = (seen = true): void => {
    // Both edges show one scheme alone, so the seam can leave by one and come back from the other.
    entering = !seen ? undefined : p === 1 ? 0 : 1;
    // The seam has already changed the hero, so only the page below it is left to wipe.
    const below = root.getBoundingClientRect().bottom, view = root.ownerDocument.defaultView?.innerHeight ?? 0;
    controller.request(other(controller.theme), seen && below < view ? { scene: 'wipe', below } : { scene: 'none' });
  };
  // A hero fully in the other scheme is only ever on its way there, so it is no place to come back to.
  const home = (share: number): number => settle(share) === 1 ? 0 : share;
  const tick = (time: number): void => {
    frame = undefined;
    let active = motion;
    if (!active || disposed) return;
    if (active.generation !== controller.generation) { stop(); p = rest; paint(); return; }
    // The browser holds the page still while it pictures a change of scheme, so a return counts from its first frame.
    const start = active.start ??= time;
    let elapsed = Math.max(0, time - start);
    if (active.kind === 'glide' && elapsed >= active.duration && active.endpoint !== active.target) {
      elapsed -= active.duration;
      active = { ...active, kind: 'settle', start: start + active.duration, from: active.endpoint!, duration: 160, curve: undefined };
      motion = active;
    }
    const done = elapsed >= active.duration;
    p = done ? active.target : active.curve ? clamp(active.curve(elapsed)) : active.from + (active.target - active.from) * ease(elapsed / active.duration);
    paint();
    if (!done) { frame = env.raf(tick); return; }
    motion = undefined;
    if (commits(active)) commit(); else rest = p;
    active.resolve?.('committed');
  };
  const animate = (next: Motion): void => {
    stop(); motion = next;
    if (env.reducedMotion.matches || (next.target === next.from && !next.curve)) {
      p = next.target; paint(); motion = undefined;
      if (commits(next)) commit(); else rest = p;
      next.resolve?.('committed');
    } else frame = env.raf(tick);
  };
  const tween = (target: number, duration: number, kind: Motion['kind']): void => animate({ kind, generation: controller.generation, start: env.now(), from: p, target, duration });
  const sync = (): void => {
    stop(); endDrag();
    // A change of scheme can overtake the corner's arrival, and nothing would bring it back.
    if (phone()) rest = resting;
    p = entering !== undefined && base.dataset['theme'] !== controller.theme ? entering : rest; entering = undefined;
    base.dataset['theme'] = controller.theme; far.dataset['theme'] = other(controller.theme);
    line.dataset['theme'] = controller.theme; if (farLine) farLine.dataset['theme'] = other(controller.theme);
    const labels = handle.querySelectorAll<HTMLElement>('[data-handle-scheme]');
    labels.forEach((label, index) => {
      const scheme = index === 0 ? controller.theme : other(controller.theme);
      label.dataset['theme'] = scheme; label.textContent = scheme === 'light' ? CONTENT.hero.lightName : CONTENT.hero.darkName;
    });
    if (p !== rest) animate({ kind: 'return', generation: controller.generation, from: p, target: rest, duration: 720 });
    paint();
  };
  const onDown = (event: PointerEvent): void => {
    if (disposed || event.button !== 0) return;
    const target = event.target as Element | null;
    if (target?.closest?.('a, button, select')) return;
    // Over text, a press means the text; only the seam itself drags.
    const band = target?.closest?.('textarea') ? TEXT_BAND : undefined;
    const box = root.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top;
    const onTab = Boolean(target?.closest?.('[data-hero-handle]'));
    if (width <= PHONE || !inGrabBand({ x, y, onTab, pointerType: event.pointerType }, p, width, height, band)) return;
    event.preventDefault(); interacted = true; stop();
    drag = { id: event.pointerId, offset: x - (seamGeometry(p, width, height).top - y), samples: [[env.now(), p]] };
    root.setPointerCapture(event.pointerId); root.classList.add('hero-dragging');
  };
  const onMove = (event: PointerEvent): void => {
    if (!drag || drag.id !== event.pointerId) return;
    const box = root.getBoundingClientRect();
    p = shareAt(event.clientX - box.left - drag.offset, event.clientY - box.top, width, height);
    drag.samples.push([env.now(), p]); drag.samples = drag.samples.filter(([t]) => env.now() - t <= 90);
    paint();
  };
  const onRelease = (event: PointerEvent): void => {
    if (!drag || event.pointerId !== drag.id) return;
    const velocity = event.type === 'pointercancel' ? 0 : releaseVelocity(drag.samples, env.now());
    endDrag();
    const from = p;
    const edge = thrownTo(from, velocity, width, height);
    if (edge !== null) {
      rest = resting;
      const distance = Math.abs(edge - from), minimum = distance / (TAU * (1 - Math.exp(-720 / TAU)));
      const speed = Math.max(Math.abs(velocity), minimum);
      const duration = distance === 0 ? 0 : Math.min(720, -TAU * Math.log1p(-distance / (speed * TAU)));
      animate({ kind: 'flick', generation: controller.generation, start: env.now(), from, target: edge, duration, curve: glide(from, edge === 1 ? speed : -speed) });
      return;
    }
    const endpoint = clamp(from + velocity * TAU), target = restingShare(from, velocity);
    const remaining = Math.abs(endpoint - from), tolerance = 0.5 * Math.SQRT2 / (width + height);
    // Fix hand-over time in share coordinates so resizing cannot restart either release phase.
    const duration = remaining <= tolerance ? 0 : -TAU * Math.log1p(-(remaining - tolerance) / (Math.abs(velocity) * TAU));
    animate({ kind: 'glide', generation: controller.generation, start: env.now(), from, target, endpoint, duration, curve: glide(from, velocity) });
  };
  const onKey = (event: KeyboardEvent): void => {
    const target = keyStep(event.key, p); if (target === null || disposed) return;
    event.preventDefault(); interacted = true; endDrag(); if (target === 1) rest = resting;
    tween(target, event.key === 'Home' || event.key === 'End' ? 360 : 160, 'key');
  };
  const onReduced: EventListener = () => {
    if (!env.reducedMotion.matches || !motion) return;
    const active = motion; motion = undefined;
    if (frame !== undefined) env.cancelRaf(frame); frame = undefined;
    if (active.generation !== controller.generation) { p = rest; paint(); active.resolve?.('superseded'); return; }
    p = active.target; paint();
    if (commits(active)) commit(); else rest = p;
    active.resolve?.('committed');
  };
  const onResize: EventListener = measure;
  // Nobody sees the rest of a crossing on a hidden page, so it arrives at once.
  const onPageHide: EventListener = () => {
    const crossing = motion && commits(motion) ? motion.target : undefined;
    const returning = motion?.kind === 'return';
    stop(); endDrag(); p = crossing ?? (returning ? rest : settle(p)); paint();
    if (crossing !== undefined || p === 1) commit(false);
  };
  const onHide: EventListener = (event) => { if (root.ownerDocument.hidden) onPageHide(event); };
  const unsubscribe = controller.subscribe(sync);
  root.addEventListener('pointerdown', onDown); root.addEventListener('pointermove', onMove);
  root.addEventListener('pointerup', onRelease); root.addEventListener('pointercancel', onRelease);
  handle.addEventListener('keydown', onKey);
  env.reducedMotion.addEventListener('change', onReduced); env.resize.addEventListener('resize', onResize);
  root.ownerDocument.addEventListener('visibilitychange', onHide);
  root.ownerDocument.defaultView?.addEventListener('pagehide', onPageHide);
  sync(); measure();
  const sizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => { if (!disposed) measure(); });
  sizeObserver?.observe(root);
  void root.ownerDocument.fonts?.ready.then(() => { if (!disposed) measure(); });
  return {
    throwAcross(start = env.now()) {
      if (disposed) return Promise.resolve('superseded');
      interacted = true; endDrag();
      if (entering === undefined && motion?.kind !== 'return') rest = home(p);
      throwStart = rest;
      return new Promise((resolve) => animate({ kind: 'throw', generation: controller.generation, start, from: p, target: 1, duration: 720, resolve }));
    },
    cancelThrow() {
      // The seam can arrive a moment before the page does. Take the request back and return from there.
      const arrived = !motion && p === 1;
      if (motion?.kind !== 'throw' && !arrived) return;
      stop();
      if (arrived) { controller.request(controller.theme, { scene: 'none' }); p = 1; }
      tween(throwStart, 360, 'cancel');
    },
    arrive() { if (disposed || interacted || arrived || controller.generation !== initialGeneration) return; arrived = true; p = 0; paint(); tween(resting, 720, 'arrival'); },
    /** Enough of the hero in view to watch a throw; a strip at the top is not worth the wait. A phone has no seam to throw, so its page wipes. */
    onScreen() { if (phone()) return false; const box = root.getBoundingClientRect(), view = root.ownerDocument.defaultView?.innerHeight ?? 0; return box.bottom > view / 4 && box.top < view; },
    dispose() {
      if (disposed) return; disposed = true; stop(); endDrag(); unsubscribe(); sizeObserver?.disconnect();
      root.removeEventListener('pointerdown', onDown); root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerup', onRelease); root.removeEventListener('pointercancel', onRelease);
      handle.removeEventListener('keydown', onKey); env.reducedMotion.removeEventListener('change', onReduced);
      env.resize.removeEventListener('resize', onResize); root.ownerDocument.removeEventListener('visibilitychange', onHide);
      root.ownerDocument.defaultView?.removeEventListener('pagehide', onPageHide);
    },
  };
}
