import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';

const folder = new URL('../src/styles/', import.meta.url);
const sheets = readdirSync(folder).map((name) => [name, readFileSync(new URL(name, folder), 'utf8')] as const);
const hoverBlock = /@media \(hover: hover\) \{((?:[^{}]|\{[^{}]*\})*)\}/g;
const motionBlock = /@media \(prefers-reduced-motion: no-preference\) \{((?:[^{}]|\{[^{}]*\})*)\}/g;

it('declares every hover state for pointers that can hover', () => {
  for (const [name, css] of sheets) expect(css.replace(hoverBlock, ''), name).not.toContain(':hover');
  expect(sheets.flatMap(([, css]) => [...css.matchAll(hoverBlock)])).not.toHaveLength(0);
});

it('moves nothing for visitors who ask for less motion', () => {
  // The theme scene is started by the controller, which checks the preference itself.
  for (const [name, css] of sheets) {
    const rest = css.replace(motionBlock, '').replace(/^html\[data-theme[^\n]*$/gm, '');
    expect(rest.match(/(?:transition|animation):(?! none)[^;}]*/g) ?? [], name).toEqual([]);
  }
});

it('stays flat: no shadow blur or filter outside the app pictures', () => {
  for (const [name, css] of sheets) {
    expect(css, name).not.toMatch(/filter\s*:(?! none)|text-shadow/);
    // The pictures show other software as it looks. Nothing else on the page may borrow from them.
    if (name === 'pictures.css') continue;
    for (const [shadow] of css.matchAll(/box-shadow:[^;}]*/g)) expect(shadow, name).toMatch(/inset -?\d+(?:px)? -?\d+(?:px)? 0 /);
  }
});

it('rounds uncut controls by one radius, and leaves cut ones and the structure square', () => {
  const rounded: string[] = [];
  for (const [name, css] of sheets) {
    for (const [, selectors, body] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const radius = /border-radius:\s*([^;}]+)/.exec(body!)?.[1]?.trim();
      if (!radius || radius === '0') continue;
      const selector = selectors!.trim();
      if (name === 'pictures.css') { expect(selector).toMatch(/^\.(?:window|ovis|shell|review|kit)/); continue; }
      expect(radius.replaceAll('var(--site-radius)', '').replace(/[0\s]/g, ''), selector).toBe('');
      expect(body, `${selector} is cut and rounded`).not.toContain('clip-path: polygon');
      rounded.push(selector);
    }
  }
  expect(rounded.sort()).toEqual(['.hero-handle', '.hero-handle span:first-child', '.hero-handle span:last-child', '.how pre', '.page-status[data-visible]', '.pick', '.skip-link', '.switch', '.switch::after']);
  const resets = sheets.find(([name]) => name === 'base.css')![1];
  expect(resets, 'the CSS package would round every button').toContain('button, select, input, code, pre { border-radius: 0; }');
});
