import { roll } from '../brand/slt-motion.js';
import { CONTENT } from '../content.js';
import { escapeHtml } from '../render/html.js';
import { SHOWN_ROLES } from '../roles.js';
import type { Highlighter } from './highlight.js';
import { changedLines, lineMarkup, roleShares } from './lines.js';
import type { RoleCounts } from './lines.js';
import { LANGUAGES, SAMPLES, guess } from './samples.js';
import type { Language } from './samples.js';

export interface EditorEnv {
  /** Fetches the highlighter and its grammars. Called on first use, not on page load. */
  readonly highlighter: () => Promise<Highlighter>;
  readonly announce: (message: string, kind?: 'error') => void;
}

/** Far past any file worth previewing; it keeps a stray megabyte from freezing the page. */
const TEXT_LIMIT = 200_000;

/**
 * Makes the hero's editor live. The hero draws the editor twice, once per scheme. One
 * transparent text field lies over both, so the caret and selection cross the seam with
 * the text, and every edit is drawn into both layers.
 */
export function mountEditor(hero: HTMLElement, env: EditorEnv): () => void {
  const doc = hero.ownerDocument, view = doc.defaultView!;
  const lifetime = new AbortController(), { signal } = lifetime;
  const all = <T extends HTMLElement = HTMLElement>(selector: string): T[] => [...doc.querySelectorAll<T>(selector)];
  const area = hero.querySelector<HTMLElement>('[data-hero-base] [data-code]')!;
  const panes = all('[data-code]').map((pane) => ({ pane, rows: pane.firstElementChild as HTMLElement, current: null as Element | null }));
  const select = hero.querySelector<HTMLSelectElement>('[data-language]')!;
  const files = all('[data-file]'), own = all('[data-own]');
  const sample = (language: Language): string => SAMPLES[language] ?? '';
  const opened = (): Language | undefined => (Object.keys(SAMPLES) as Language[]).find((name) => SAMPLES[name] === field.value);

  const field = doc.createElement('textarea');
  field.className = 'code-input'; field.maxLength = TEXT_LIMIT; field.spellcheck = false; field.autocapitalize = 'off'; field.autocomplete = 'off';
  field.setAttribute('autocorrect', 'off'); field.setAttribute('translate', 'no'); field.setAttribute('aria-label', CONTENT.editor.field);
  field.value = sample('typescript'); field.toggleAttribute('data-sample', true);
  hero.insertBefore(field, hero.querySelector('.hero-seam-svg'));
  // The field now holds this text for assistive technology.
  area.setAttribute('aria-hidden', 'true');

  let language: Language = 'typescript', turn = 0, replaced = false;
  let lines: readonly string[] = [...panes[0]!.rows.children].map((row) => row.firstElementChild!.innerHTML);
  let source: readonly string[] = field.value.split('\n'), drawn: Language = language;
  let ready: Highlighter | undefined, loading: Promise<Highlighter> | undefined;

  const place = (): void => {
    const box = hero.getBoundingClientRect(), rect = area.getBoundingClientRect();
    const gutter = parseFloat(view.getComputedStyle(area).getPropertyValue('--site-gut'));
    Object.assign(field.style, { left: `${rect.left - box.left + gutter}px`, top: `${rect.top - box.top}px`, width: `${rect.width - gutter}px`, height: `${rect.height}px` });
  };
  const scroll = (): void => {
    const { scrollLeft, scrollTop } = field;
    for (const { pane } of panes) { pane.style.setProperty('--site-x', String(scrollLeft)); pane.style.setProperty('--site-y', String(scrollTop)); }
  };
  const markLine = (): void => {
    const line = doc.activeElement === field ? field.value.slice(0, field.selectionStart).split('\n').length - 1 : -1;
    for (const entry of panes) {
      const next = entry.rows.children[line] ?? null;
      if (next === entry.current) continue;
      entry.current?.classList.remove('is-current'); next?.classList.add('is-current'); entry.current = next;
    }
  };
  // The field lies over both schemes but can only select in one, so each layer draws the selection in its own.
  const selection = typeof Highlight === 'function' && CSS.highlights ? new Highlight() : undefined;
  if (selection) { CSS.highlights.set('code-selection', selection); field.toggleAttribute('data-drawn', true); }
  const markSelection = (): void => {
    if (!selection) return;
    selection.clear();
    const { selectionStart: from, selectionEnd: to, value } = field;
    if (doc.activeElement !== field || from === to) return;
    for (const { rows } of panes) {
      const range = doc.createRange();
      const edge = (offset: number, set: (node: Node, at: number) => void): void => {
        const before = value.slice(0, offset).split('\n'), row = rows.children[before.length - 1]?.firstElementChild;
        if (!row) return;
        let left = before.at(-1)!.length, last: Node = row;
        const walker = doc.createTreeWalker(row, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const { length } = node as Text;
          if (left <= length) { set(node, left); return; }
          left -= length; last = node;
        }
        set(last, (last as Text).length ?? 0);
      };
      edge(from, (node, at) => range.setStart(node, at)); edge(to, (node, at) => range.setEnd(node, at));
      selection.add(range);
    }
  };
  const mark = (): void => { markLine(); markSelection(); };
  const show = (next: readonly string[]): void => {
    const { start, removed, added } = changedLines(lines, next), markup = added.map(lineMarkup).join('');
    for (const { rows } of panes) {
      for (let count = 0; count < removed; count += 1) rows.children[start]!.remove();
      const after = rows.children[start];
      if (after) after.insertAdjacentHTML('beforebegin', markup); else rows.insertAdjacentHTML('beforeend', markup);
    }
    lines = next; source = field.value.split('\n'); mark(); scroll();
  };
  /** Another file turns the percentages over. While someone types they just change. */
  let turning = false;
  const weigh = (counts: RoleCounts): void => {
    const shares = roleShares(counts, SHOWN_ROLES);
    for (const role of SHOWN_ROLES) {
      for (const slat of all(`[data-slat="${role}"]`)) slat.style.setProperty('--site-share', String(shares[role].width));
      for (const bar of all(`[data-share="${role}"]`)) bar.style.setProperty('--site-bar', String(shares[role].bar));
      for (const label of all(`[data-percent="${role}"]`)) {
        const before = label.textContent!; label.textContent = `${shares[role].percent}%`;
        if (turning) void roll(label, before);
      }
    }
    turning = false;
  };
  const load = (): Promise<Highlighter> => loading ??= env.highlighter().then((next) => ready = next, (error: unknown) => { loading = undefined; throw error; });
  const warm = (next: Language): void => { load().then((coloured) => coloured.load(next)).catch(() => { /* Painting reports a failure when it matters. */ }); };

  const paint = async (): Promise<void> => {
    const mine = ++turn, wanted = language;
    if (!ready?.has(wanted)) {
      // Until the grammar is here, lines that did not change keep the colours they have.
      const next = field.value.split('\n'), { start, removed, added } = drawn === wanted ? changedLines(source, next) : { start: 0, removed: lines.length, added: next };
      show([...lines.slice(0, start), ...added.map(escapeHtml), ...lines.slice(start + removed)]);
      const fetched = async (): Promise<void> => (await load()).load(wanted);
      // One dropped connection is common enough to ask again before saying so.
      try { await fetched().catch(fetched); } catch {
        if (mine === turn && !signal.aborted) env.announce(CONTENT.editor.failed(LANGUAGES[wanted].label), 'error');
        return;
      }
      if (mine !== turn || signal.aborted) return;
    }
    const { lines: next, counts } = ready!.colour(field.value, wanted);
    drawn = wanted; show(next); weigh(counts);
  };

  const speak = (next: Language): void => {
    language = next; select.value = next;
    for (const label of all('[data-language-name]')) label.textContent = LANGUAGES[next].label;
  };
  const rename = (open?: Language): void => {
    const name = open || opened() ? CONTENT.editor.file : CONTENT.editor.ownFile;
    field.toggleAttribute('data-sample', name === CONTENT.editor.file);
    for (const label of all('[data-tab]')) label.textContent = `${name}.${LANGUAGES[language].ext}`;
    for (const file of files) {
      const on = file.dataset['file'] === open;
      file.toggleAttribute('data-on', on);
      if (file.matches('button')) file.setAttribute('aria-pressed', String(on));
    }
  };
  const labelOwn = (text: string): void => { for (const label of own) label.textContent = text; };
  const idle = (): void => labelOwn(CONTENT.editor.own);

  for (const file of files) {
    if (!file.matches('button')) continue;
    (file as HTMLButtonElement).disabled = false;
    const next = file.dataset['file'] as Language;
    for (const intent of ['pointerenter', 'focus']) file.addEventListener(intent, () => warm(next), { signal, once: true });
    file.addEventListener('click', () => {
      field.value = sample(next); field.scrollTo(0, 0);
      speak(next); rename(next); idle(); turning = true; void paint();
    }, { signal });
  }
  for (const label of own) {
    label.hidden = false;
    if (!label.matches('button')) continue;
    // The field keeps its focus. Its blur would rewrite this label mid-press, and Safari then drops the click.
    label.addEventListener('mousedown', (event) => event.preventDefault(), { signal });
    label.addEventListener('click', () => {
      field.focus({ preventScroll: true }); field.select(); warm(language);
      labelOwn(CONTENT.editor.ready); env.announce(CONTENT.editor.selected);
    }, { signal });
  }
  select.disabled = false;
  select.addEventListener('change', () => { speak(select.value as Language); rename(); turning = true; void paint(); }, { signal });

  field.addEventListener('scroll', scroll, { signal });
  field.addEventListener('paste', () => { replaced = field.selectionEnd - field.selectionStart >= field.value.trimEnd().length; }, { signal });
  field.addEventListener('input', () => {
    // Only a paste over everything is a new file; an edit keeps the language in use.
    if (replaced) {
      replaced = false; turning = true;
      const found = guess(field.value);
      if (found) speak(found);
      view.requestAnimationFrame(() => field.scrollTo(0, 0));
    }
    // Undoing a paste brings a sample back, and its language with it.
    const known = opened();
    if (known) speak(known);
    rename(known); idle(); void paint();
  }, { signal });
  field.addEventListener('blur', () => { idle(); mark(); }, { signal });
  field.addEventListener('focus', () => { warm(language); mark(); }, { signal });
  field.addEventListener('pointerenter', () => warm(language), { signal, once: true });
  doc.addEventListener('selectionchange', mark, { signal });

  const size = new ResizeObserver(place);
  size.observe(area); size.observe(hero); place();
  void doc.fonts.ready.then(() => { if (!signal.aborted) place(); });
  return () => { lifetime.abort(); size.disconnect(); CSS.highlights?.delete('code-selection'); field.remove(); area.removeAttribute('aria-hidden'); };
}
