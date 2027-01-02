import { expect, test } from 'vitest';
import { buildPalette, compositeEmitted, contrastEmitted, hexToOklch, lightPalette } from '@sltsh/aion-tokens';
import { dark, light } from '@sltsh/aion-css';
import { variables } from '@sltsh/aion-lab/variables';
import { measures, measureIsland } from '../src/measures.js';
import { SITE_PAIRS } from '../src/pairs.js';
import { schemeStyles } from '../src/scheme.js';

for (const scheme of ['dark', 'light'] as const) {
  const palette = scheme === 'dark' ? buildPalette() : lightPalette;
  test(`measures every syntax figure with contrastEmitted in ${scheme}`, () => {
    const result = measures(scheme);
    expect(result.syntax.map((row) => row.role)).toEqual(
      ['keyword', 'function', 'type', 'string', 'number', 'variable', 'operator', 'comment']);
    for (const row of result.syntax) expect(row.ratio).toBe(contrastEmitted(
      row.role === 'comment' ? palette.comment : palette.syntax[row.role], palette.neutral.editor));
  });
  test(`every site text pair passes in ${scheme}`, () => {
    const values = { ...(scheme === 'dark' ? dark() : light()), ...variables(palette) };
    for (const { fg, bg, on, where, floor } of SITE_PAIRS) {
      const ground = values[bg]!, solid = hexToOklch(ground.slice(0, 7));
      // A see-through ground without the surface under it would be read as if it were solid.
      expect(ground.length === 9, where).toBe(on !== undefined);
      expect(contrastEmitted(hexToOklch(values[fg]!), on ? compositeEmitted(solid, parseInt(ground.slice(7), 16) / 255, hexToOklch(values[on]!)) : solid), where).toBeGreaterThanOrEqual(floor);
    }
  });
}

test('ships only the intro figures, never a colour, in the measures island', () => {
  const island = measureIsland();
  expect(island).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  expect(JSON.parse(island.replace(/^<script[^>]*>|<\/script>$/g, ''))).toEqual(measures('dark'));
});

test('scheme styles cover explicit schemes and the system fallback without element rules', () => {
  const styles = schemeStyles();
  expect(styles).toContain(':root[data-theme="dark"], [data-theme="dark"]');
  expect(styles).toContain(':root[data-theme="light"], [data-theme="light"]');
  expect(styles).toContain('@media (prefers-color-scheme: light)');
  expect(styles).toContain(':root:not([data-theme])');
  for (const [name, value] of Object.entries(variables(buildPalette()))) expect(styles).toContain(`${name}: ${value};`);
  for (const [name, value] of Object.entries(variables(lightPalette))) expect(styles).toContain(`${name}: ${value};`);
});
