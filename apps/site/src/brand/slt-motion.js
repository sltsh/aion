/* SLT brand motion. Generated copy: change the source, not this file. */

/* The movements that CSS cannot do alone. Each call changes the page first and then shows how, so nothing waits for it and
   nothing is lost when it cannot run. With reduced motion every one of them settles at once. Needs slt-brand.css. */

const OUT = 'cubic-bezier(.22,1,.36,1)';
const MOVE = 'cubic-bezier(.65,0,.15,1)';
const LEAVE = 'cubic-bezier(.5,0,.9,.5)';
const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: true };
const live = new Set();

if (typeof document !== 'undefined') {
  calm.addEventListener?.('change', () => { if (calm.matches) for (const effect of [...live]) effect.finish(); });
  // Grow and Light do not play again for a visitor who comes back to a page. The guide has the same line for the head of a page, where it is in time.
  if (performance.getEntriesByType?.('navigation')[0]?.type === 'back_forward') document.documentElement.dataset.sltStill = '';
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const own = (element) => element.getBoundingClientRect();

async function move(element, frames, duration, options) {
  if (calm.matches || !element.animate) return;
  const effect = element.animate(frames, { duration, easing: OUT, fill: 'backwards', ...options });
  live.add(effect);
  await effect.finished.catch(() => {});
  live.delete(effect);
}

/* What moves is drawn on a cover over the element, and its content only turns invisible. So the nodes of a framework stay where they are,
   and whoever reads the element reads its real text: the cover has no text, only attributes that the stylesheet shows. */
function cover(element) {
  const over = document.createElement('span');
  over.dataset.sltCover = '';
  over.ariaHidden = 'true';
  element.append(over);
  element.dataset.sltCovered = '';
  return over;
}

function uncover(element, over) {
  over.remove();
  if (!element.querySelector(':scope > [data-slt-cover]')) delete element.dataset.sltCovered;
}

/** Where the element's own words stand, without the cover. */
function wordsOf(element) {
  const range = document.createRange();
  const nodes = [...element.childNodes].filter((node) => !node.dataset?.hasOwnProperty('sltCover') && node.textContent.trim());
  if (!nodes.length) return null;
  range.setStartBefore(nodes[0]);
  range.setEndAfter(nodes.at(-1));
  return range;
}

/* ---- Join in a button ---- */

const working = new WeakMap();
/** What can be seen in the button, each line of words and each icon in its own place. */
function copyOf(button, over) {
  const frame = own(over);
  const parts = [];
  const put = (part, box, style) => {
    Object.assign(part.style, { position: 'absolute', margin: '0', left: `${box.left - frame.left}px`, top: `${box.top - frame.top}px`, ...style });
    parts.push(part);
  };
  // Words for screen readers only stand in a box of one pixel.
  const unseen = (one) => one !== button && ((one.getClientRects().length > 0 && own(one).width <= 1) || unseen(one.parentElement));
  delete button.dataset.sltCovered;
  const walk = document.createTreeWalker(button, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (node) => (node === over || node.parentNode.localName === 'svg' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
  while (walk.nextNode()) {
    const node = walk.currentNode;
    const text = node.nodeType === Node.TEXT_NODE;
    const holder = text ? node.parentElement : node;
    if (!text && !['svg', 'img'].includes(node.localName)) continue;
    if (unseen(holder) || holder.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) === false) continue;
    if (!text) {
      const icon = node.cloneNode(true);
      icon.removeAttribute('id');
      const box = own(node);
      put(icon, box, { width: `${box.width}px`, height: `${box.height}px` });
      continue;
    }
    const lines = [];
    const range = document.createRange();
    for (const word of node.data.matchAll(/\S+/g)) {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const box = range.getBoundingClientRect();
      const line = lines.at(-1);
      if (!box.width) continue;
      if (line && Math.abs(line.box.top - box.top) < 2) line.words.push(word[0]);
      else lines.push({ box, words: [word[0]] });
    }
    const { font, color } = getComputedStyle(holder);
    for (const { box, words } of lines) {
      const part = document.createElement('span');
      part.dataset.sltNow = words.join(' ');
      put(part, box, { ...(holder === button ? {} : { font, color }), lineHeight: `${box.height}px`, textBox: 'normal' });
    }
  }
  button.dataset.sltCovered = '';
  return parts;
}

const between = (low, value, high) => Math.min(high, Math.max(low, value));

/**
 * Run `task` from a button. Its label leaves on the 45 degree line, two moving slabs follow, then the tick, and the label comes back the same way.
 * The button keeps its size, and the time follows the work: the slabs only come when it takes longer than 200 ms, the tick comes the moment it
 * is done, and after short work it also goes sooner. `running` and `done` are what a screen reader says meanwhile, and what stands in the
 * button with reduced motion. A label that the page writes meanwhile is the one that comes back.
 * Gives back what the task gives back, as soon as it does. When the task fails, the label returns and the error is passed on.
 * A press while the task runs gives back the same promise. A press after it, also while the tick still shows, runs the task again.
 */
export function work(button, task, { running = 'Saving', done = 'Saved' } = {}) {
  const last = working.get(button);
  if (last?.busy) return last.result;

  // A press while the tick still shows goes on from what is there.
  const shown = last?.over ? last : null;
  const state = { busy: true, over: shown?.over ?? null, keep: shown?.keep, name: shown?.name ?? null, said: shown?.said };
  working.set(button, state);
  const mine = () => working.get(button) === state;
  // A name that the page has set meanwhile is the one to come back to.
  const say = (text) => {
    const name = button.getAttribute('aria-label');
    if (name !== state.said) state.name = name;
    state.said = text ?? state.name;
    if (state.said === null) button.removeAttribute('aria-label');
    else button.setAttribute('aria-label', state.said);
  };
  const layer = (...parts) => {
    const one = document.createElement('span');
    one.append(...parts);
    state.over.append(one);
    return one;
  };
  const written = (text) => { const words = document.createElement('span'); words.dataset.sltNow = text; return words; };
  // Two slabs. With reduced motion they would stand still and say little, so the words stand there instead, where they fit.
  const sign = (look, text) => {
    const slabs = Object.assign(document.createElement('span'), { className: look });
    if (!calm.matches) return [slabs];
    const words = written(text);
    const one = layer(words);
    const fits = words.offsetWidth <= one.clientWidth - 16;
    one.remove();
    return [fits ? words : slabs];
  };
  const label = () => copyOf(button, state.over);
  // Everything in the button goes one place further on the line. What is still on its way just keeps going.
  const pass = async (duration, parts) => {
    if (!state.over) {
      state.over = cover(button);
      // A page that writes a new label takes the cover out with the old one. It comes back before anything is drawn.
      state.keep = new MutationObserver(() => { const { over } = working.get(button) ?? {}; if (over && over.parentNode !== button) button.append(over); });
      state.keep.observe(button, { childList: true });
      layer(...label());
    }
    const far = button.offsetHeight / 2 + 16;
    const leaving = [...state.over.children];
    const moving = leaving.some((one) => one.getAnimations().some((effect) => effect.playState === 'running'));
    const options = { easing: moving ? OUT : 'cubic-bezier(.6,0,.15,1)', fill: 'both' };
    const coming = layer(...parts());
    for (const one of leaving) move(one, [{ transform: getComputedStyle(one).transform }, { transform: `translate(${far}px, ${-far}px)` }], duration, options).then(() => one.remove());
    await move(coming, [{ transform: `translate(${-far}px, ${far}px)` }, { transform: 'none' }], duration, options);
  };

  button.setAttribute('aria-busy', 'true');
  const started = performance.now();
  state.result = (async () => task())();

  (async () => {
    const over = state.result.then(() => true, () => false).then((good) => {
      state.busy = false;
      if (mine()) button.removeAttribute('aria-busy');
      return { good };
    });
    if (!await Promise.race([over, wait(200)])) {
      say(running);
      pass(260, () => sign('slt-running', running));
    }
    const { good } = await over;
    if (!mine()) return;
    const took = performance.now() - started;
    const pace = between(240, 220 + took / 10, 340);
    if (good) {
      say(done);
      await pass(pace, () => sign('slt-done', done));
      await wait(between(500, took / 2, 1100));
      if (!mine()) return;
    }
    say(null);
    if (state.over) await pass(pace, label);
    if (!mine()) return;
    state.keep?.disconnect();
    if (state.over) uncover(button, state.over);
    working.delete(button);
  })();
  return state.result;
}

/* ---- Roll ---- */

const rolling = new WeakMap();

function amount(text) {
  const digits = text.replace(/[^\d.,\u2212-]/g, '').replace('\u2212', '-');
  return Number(digits.replace(/[.,](?=.*[.,])|[.,](?=\d{3}$)/g, '').replace(',', '.'));
}

/** The digits of a number turn over, up when it rises. Call it when the new number is in the element, with the text that was there before. */
export async function roll(element, before) {
  rolling.get(element)?.();
  const range = wordsOf(element);
  const now = range?.toString().trim() ?? '';
  const was = before.trim();
  if (!now || now === was || calm.matches || range.getClientRects().length > element.childNodes.length) return;
  const way = amount(now) < amount(was) ? -1 : 1;
  const place = own(range);
  const over = cover(element);
  const turns = [];
  [...now].forEach((sign, index, all) => {
    // Counted from the end, so 9.9 to 10.2 compares tenths with tenths.
    const old = [...was].at(index - all.length) ?? '';
    const same = over.lastChild;
    if (sign === old && same && !('sltWas' in same.dataset)) { same.dataset.sltNow += sign; return; }
    const box = over.appendChild(document.createElement('span'));
    box.dataset.sltNow = sign;
    if (sign !== old) { box.dataset.sltWas = old; turns.push(box); }
  });
  const at = own(over);
  over.style.left = `${place.left - at.left}px`;
  over.style.top = `${place.top + place.height / 2 - at.top - at.height / 2}px`;
  const stop = () => { uncover(element, over); if (rolling.get(element) === stop) rolling.delete(element); };
  rolling.set(element, stop);
  await Promise.all(turns.flatMap((box, index) => [
    move(box, [{ transform: `translateY(${way * 125}%)` }, { transform: 'none' }], 420, { delay: index * 45, pseudoElement: '::before' }),
    move(box, [{ transform: 'none' }, { transform: `translateY(${way * -125}%)` }], 420, { delay: index * 45, fill: 'both', pseudoElement: '::after' }),
  ]));
  if (rolling.get(element) === stop) stop();
}

/* ---- Slice ---- */

/** What is deleted is cut in two, and the list closes the gap. `remove` takes the row out of the page and may return a promise. */
export async function slice(row, remove) {
  const list = row.closest('table') ?? row.parentElement;
  const rest = [...row.parentElement.children].filter((other) => other !== row);
  const home = list.parentElement;
  // Measured from the list, because the page may be scrolled while `remove` waits.
  const frame = own(list);
  const before = new Map(rest.map((other) => [other, own(other).top - frame.top]));
  const box = own(row);
  const tall = frame.height;
  const halves = calm.matches || !home ? [] : [-1, 1].map((side) => {
    const shell = list.cloneNode(false);
    const copy = row.cloneNode(true);
    [...copy.children].forEach((cell, index) => { if (copy.localName === 'tr') cell.style.width = `${own(row.children[index]).width}px`; });
    if (copy.localName === 'tr') shell.appendChild(document.createElement('tbody')).append(copy);
    else shell.append(copy);
    for (const part of [shell, ...shell.querySelectorAll('[id], [name]')]) { part.removeAttribute('id'); part.removeAttribute('name'); }
    shell.inert = true;
    shell.ariaHidden = 'true';
    const middle = box.width / 2 + box.height / 2;
    const foot = box.width / 2 - box.height / 2;
    Object.assign(shell.style, {
      position: 'absolute', top: '0', left: '0', margin: '0', boxSizing: 'border-box', width: `${box.width}px`, height: `${box.height}px`, minHeight: '0', pointerEvents: 'none', tableLayout: 'fixed',
      background: 'var(--aion-status-error-subtle)',
      clipPath: side < 0 ? `polygon(0 0, ${middle}px 0, ${foot}px 100%, 0 100%)` : `polygon(${middle}px 0, 100% 0, 100% 100%, ${foot}px 100%)`,
    });
    return shell;
  });

  await remove();
  if (!home?.isConnected) return;
  const top = list.isConnected ? own(list).top : own(home).top;
  const left = list.isConnected ? own(list).left : own(home).left;
  const gaps = rest.filter((other) => other.isConnected).map((other) => [other, before.get(other) - (own(other).top - top)]).filter(([, gap]) => Math.abs(gap) > 0.5);
  for (const [other, gap] of gaps) move(other, [{ transform: `translateY(${gap}px)` }, { transform: 'none' }], 300, { delay: 300, easing: MOVE });
  // What stands below the list follows together with the rows.
  const margin = parseFloat(getComputedStyle(list).marginBottom) || 0;
  move(list, [{ marginBottom: `${margin + tall - own(list).height}px` }, { marginBottom: `${margin}px` }], 300, { delay: 300, easing: MOVE });
  home.append(...halves);
  await Promise.all(halves.map(async (half, index) => {
    const at = own(half);
    half.style.top = `${top + box.top - frame.top - at.top}px`;
    half.style.left = `${left + box.left - frame.left - at.left}px`;
    const way = index ? 1 : -1;
    await move(half, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${way * 14}px)`, opacity: 1, offset: 0.6 }, { transform: `translateX(${way * 26}px)`, opacity: 0 }], 460, { fill: 'forwards' });
    half.remove();
  }));
}

/* ---- Rewrite ---- */

const letter = (sign) => sign.toLowerCase() !== sign.toUpperCase();
let finishRewrite = null;
let rewriting = 0;

function linesOf(node) {
  const range = document.createRange();
  const lines = [];
  let top = null;
  for (const word of node.data.matchAll(/\S+/g)) {
    range.setStart(node, word.index);
    range.setEnd(node, word.index + word[0].length);
    const box = range.getClientRects()[0];
    if (!box) return null;
    if (top === null || Math.abs(box.top - top) > box.height / 2) lines.push(word[0]);
    else lines[lines.length - 1] += ` ${word[0]}`;
    top = box.top;
  }
  return lines;
}

/**
 * The same words said another way: another language or another unit. They are written over from left to right, and each letter turns in gold first.
 * `change` puts the new text in and may return a promise. Elements that hold more than plain text just change.
 */
export async function rewrite(elements, change) {
  const mine = ++rewriting;
  finishRewrite?.();
  const plain = [...elements].filter((element) => element.childNodes.length === 1 && element.firstChild.nodeType === 3);
  const before = new Map(plain.map((element) => [element, { text: element.textContent, lines: linesOf(element.firstChild), width: own(element).width }]));
  await change();
  // A newer call has taken over, or this one waited while another was still writing.
  if (calm.matches || mine !== rewriting) return;
  finishRewrite?.();
  const jobs = plain.flatMap((element) => {
    const node = element.firstChild;
    const was = before.get(element);
    if (!element.isConnected || node?.nodeType !== 3 || element.childNodes.length !== 1 || node.data === was.text) return [];
    const box = own(element);
    const to = linesOf(node);
    if (!to || !was.lines || box.bottom < 0 || box.top > innerHeight) return [];
    return [{ element, node, from: was.lines, to, final: node.data, written: null, top: box.top, space: element.style.whiteSpace, width: was.width, newWidth: box.width }];
  });
  if (!jobs.length) return;
  const top = Math.min(...jobs.map((job) => job.top));
  const height = Math.max(1, ...jobs.map((job) => job.top - top));
  let over = false;
  const settle = () => {
    over = true;
    for (const job of jobs) {
      if (job.node.data === job.written) job.node.data = job.final;
      job.element.style.whiteSpace = job.space;
    }
    CSS.highlights?.delete('slt-turning');
    if (finishRewrite === settle) finishRewrite = null;
  };
  finishRewrite = settle;
  for (const job of jobs) {
    job.element.style.whiteSpace = 'pre';
    job.wait = 260 * (job.top - top) / height;
    // A button or a tag grows with its words.
    if (getComputedStyle(job.element).display.startsWith('inline') && Math.abs(job.width - job.newWidth) > 1) {
      move(job.element, [{ boxSizing: 'border-box', width: `${job.width}px` }, { boxSizing: 'border-box', width: `${job.newWidth}px` }], 420, { easing: MOVE, delay: job.newWidth < job.width ? 260 : 0 });
    }
  }
  const sweep = 340;
  const turn = 120;
  const started = performance.now();
  while (!over) {
    await new Promise(requestAnimationFrame);
    const time = performance.now() - started;
    if (over || calm.matches || time > 260 + sweep + turn) break;
    const turning = [];
    for (const job of jobs) {
      if (job.written !== null && job.node.data !== job.written) continue;
      let text = '';
      const spots = [];
      job.to.forEach((to, index) => {
        const from = job.from[index] ?? '';
        const reach = Math.floor(Math.min(1, Math.max(0, (time - job.wait) / sweep)) * to.length);
        const still = Math.floor(Math.min(1, Math.max(0, (time - job.wait - turn) / sweep)) * to.length);
        const pool = [...to].filter(letter).join('').toLowerCase();
        if (index) text += '\n';
        for (let at = 0; at < reach; at += 1) {
          const sign = to[at];
          if (at < still || !letter(sign)) { text += sign; continue; }
          const other = pool[(at * 7 + Math.floor(time / 40) * 13) % pool.length];
          spots.push(text.length);
          text += sign === sign.toUpperCase() ? other.toUpperCase() : other;
        }
        text += from.slice(Math.floor(from.length * (to.length ? reach / to.length : 1)));
      });
      job.node.data = text;
      job.written = job.node.data;
      for (const spot of spots) turning.push(new StaticRange({ startContainer: job.node, startOffset: spot, endContainer: job.node, endOffset: spot + 1 }));
    }
    CSS.highlights?.set('slt-turning', new Highlight(...turning));
  }
  if (!over) settle();
}

/* ---- From page to page, inside one document ---- */

let scene = 0;
const held = new WeakMap();

async function pass(kind, change, play) {
  const root = document.documentElement;
  if (calm.matches || document.hidden || !document.startViewTransition) { await change(); return; }
  const mine = ++scene;
  root.dataset.sltMove = kind;
  const effects = [];
  const transition = document.startViewTransition(change);
  const stop = () => { if (calm.matches) transition.skipTransition(); };
  calm.addEventListener('change', stop);
  transition.ready.then(() => play?.((part, frames, duration, options) => { effects.push(root.animate(frames, { duration, easing: OUT, fill: 'both', ...options, pseudoElement: `::view-transition-${part}` })); }), () => {});
  transition.finished.catch(() => {}).then(() => {
    calm.removeEventListener('change', stop);
    for (const effect of effects) effect.cancel();
    if (mine === scene) delete root.dataset.sltMove;
  });
  await transition.updateCallbackDone;
  await transition.finished.catch(() => {});
}

/** Fold: the large word of the page folds into a line and the next one rises from it. `change` puts the new page in. */
export function fold(change) {
  return pass('fold', change);
}

/**
 * Coupling: two pages with a fixed order pull each other along, with a gold and a blue slab between them.
 * `view` is the element that holds the page, `change` puts the next one in, and `way` is 1 for the next and -1 for the one before.
 */
export async function couple(view, change, way = 1) {
  const style = getComputedStyle(view);
  const [gold, blue] = ['--aion-gold-fill', '--aion-blue-fill'].map((name) => style.getPropertyValue(name));
  // Two calls may overlap. The last one to end gives the name back.
  const hold = held.get(view) ?? { given: view.style.viewTransitionName, calls: 0 };
  held.set(view, hold);
  hold.calls += 1;
  view.style.viewTransitionName = 'slt-view';
  try {
    await pass('couple', change, (animate) => {
      const { width, height } = own(view);
      const wide = Math.max(36, width * 0.07);
      const ends = [height, height + wide, height + wide + 12, height + wide * 1.6 + 12];
      const full = ends[3];
      const far = width + full + 32;
      const [a, b, c, d] = ends.map((end) => `${end / Math.SQRT2}px`);
      const slide = { easing: MOVE };
      const ground = { backgroundImage: `linear-gradient(135deg, transparent ${a}, ${gold} ${a} ${b}, transparent ${b} ${c}, ${blue} ${c} ${d}, transparent ${d})`, backgroundSize: `${full}px ${height}px` };
      const path = [width + 16, -full - 16].map((x) => ({ ...ground, backgroundPosition: `${x}px 0` }));
      animate('image-pair(slt-view)', way > 0 ? path : path.reverse(), 620, slide);
      animate('old(slt-view)', [{ transform: 'none' }, { transform: `translateX(${-way * far}px)` }], 620, slide);
      animate('new(slt-view)', [{ transform: `translateX(${way * far}px)` }, { transform: 'none' }], 620, slide);
    });
  } finally {
    hold.calls -= 1;
    if (!hold.calls) { held.delete(view); view.style.viewTransitionName = hold.given; }
  }
}

let letGo = null;
let carrying = 0;

/**
 * Carry: the words that were pressed travel to the head of the next page, and back again.
 * Put data-carry="<key>" on them in the list and on the same words of the page, and data-carry-row on every row of the list.
 * What is around them fades in: the element with data-carry-view, or else the main element.
 */
export function carry(key, change) {
  letGo?.();
  const mine = ++carrying;
  const named = [];
  const name = () => {
    const words = [...document.querySelectorAll(`[data-carry="${CSS.escape(key)}"]`)];
    const rows = [...document.querySelectorAll('[data-carry-row]')].filter((row) => own(row).bottom > 0 && own(row).top < innerHeight);
    const pressed = rows.findIndex((row) => row.contains(words[0]));
    const mark = (element, title, group) => { named.push(element); element.style.viewTransitionName = title; if (group) element.style.viewTransitionClass = group; return title; };
    words.forEach((element, index) => mark(element, `slt-carry-${index}`, 'carried'));
    return pressed < 0 ? [] : rows.flatMap((row, index) => (index === pressed ? [] : [[mark(row, `slt-row-${index}`), index < pressed]]));
  };
  const clear = () => { for (const element of named.splice(0)) { element.style.viewTransitionName = ''; element.style.viewTransitionClass = ''; } };
  if (calm.matches || !document.startViewTransition) return Promise.resolve(change()).then(() => {});
  letGo = clear;
  const leaving = name();
  let coming = [];
  return pass('carry', async () => {
    clear();
    await change();
    if (mine === carrying) coming = name();
  }, (animate) => {
    const away = (above) => ({ transform: `translateY(${above ? -56 : 88}px)`, opacity: 0 });
    for (const [row, above] of leaving) animate(`old(${row})`, [{ transform: 'none', opacity: 1 }, { opacity: 0, offset: 0.45 }, away(above)], 440);
    for (const [row, above] of coming) animate(`new(${row})`, [away(above), { opacity: 0, offset: 0.55 }, { transform: 'none', opacity: 1 }], 440);
    const view = document.querySelector('[data-carry-view]') ?? document.querySelector('main');
    // Only what holds none of the words: they would fade with it.
    const around = (part) => [...part.children].flatMap((child) => {
      if (child.matches('[data-carry-row]') || child.dataset.carry === key) return [];
      return child.querySelector(`[data-carry="${CSS.escape(key)}"], [data-carry-row]`) ? around(child) : [child];
    });
    for (const part of view ? around(view) : []) move(part, [{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1, offset: 0.8 }, { opacity: 1 }], 440, { easing: 'linear' });
  }).finally(clear);
}

/* ---- Openings ---- */

/** The HTML of a large word for slt-grow, for a page that is built by a program: <h1 class="slt-word slt-grow" aria-label="High water">…</h1> */
export function letters(text) {
  const safe = (sign) => sign.replace(/[&<>]/g, (one) => `&#${one.codePointAt(0)};`);
  return `<span aria-hidden="true">${text.trim().split(/\s+/).map((word) => `<span>${[...word].map((sign) => `<span>${safe(sign)}</span>`).join('')}</span>`).join(' ')}</span>`;
}

/**
 * A first visit of your own. `play` starts it and gets a signal; when that aborts, clean up and show the finished page.
 * It runs once per visit, never on the way back and never with reduced motion, and any click, key, touch or scroll ends it.
 * The page must be complete without it: hide nothing before `play` runs.
 */
export async function firstVisit(play, { name = 'slt-first-visit' } = {}) {
  try {
    if (sessionStorage.getItem(name)) return false;
    sessionStorage.setItem(name, '1');
  } catch { return false; }
  if (calm.matches || document.hidden || 'sltStill' in document.documentElement.dataset) return false;
  const visit = new AbortController();
  const end = () => visit.abort();
  const over = { signal: visit.signal, passive: true, capture: true };
  for (const event of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll']) addEventListener(event, end, over);
  document.addEventListener('visibilitychange', end, over);
  calm.addEventListener('change', end, over);
  try { await play(visit.signal); } finally { end(); }
  return true;
}
