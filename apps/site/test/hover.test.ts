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

it('stays flat: no shadow blur, rounding or filter outside the app pictures', () => {
  for (const [name, css] of sheets) {
    expect(css, name).not.toMatch(/filter\s*:(?! none)|text-shadow/);
    // The pictures show other software as it looks. Nothing else on the page may borrow from them.
    if (name === 'pictures.css') { for (const [, selectors] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{[^{}]*border-radius/g)) expect(selectors!.trim()).toMatch(/^\.(?:window|ovis|shell|review|kit)/); continue; }
    expect(css, name).not.toMatch(/border-radius:\s*[1-9]/);
    for (const [shadow] of css.matchAll(/box-shadow:[^;}]*/g)) expect(shadow, name).toMatch(/inset -?\d+(?:px)? -?\d+(?:px)? 0 /);
  }
});
