import { expect, it } from 'vitest';
// @ts-expect-error A script without declarations.
import { fixedDefaults } from '../scripts/vscode-colours.mjs';

it('finds the colour keys whose default does not follow the theme', () => {
  const { keys, skipped } = fixedDefaults({
    'base.ts': `
      export const foreground = registerColor('foreground', { dark: '#cccccc', light: '#616161' }, 'text');
      const literal = new Color(new RGBA(1, 2, 3, 0.5));
      registerColor('area.literal', literal, 'a constant');
      registerColor('area.code', { dark: Color.white, light: Color.fromHex('#fff').transparent(0.5) }, 'an expression');
    `,
    'chat.ts': `
      registerColor('chat.one', { dark: transparent(foreground, 0.5), light: '#ffffff' }, 'derived in one scheme');
      registerColor('chat.derived', { dark: 'foreground', light: darken('foreground', 0.1) }, 'by name');
      registerColor('chat.unset', { dark: null, light: null, hcDark: '#ffffff' }, 'high contrast only');
      registerColor('chat.clear', '#00000000', 'draws nothing');
      registerColor('chat.old', '#ff0000', 'replaced', false, 'use chat.one');
      registerColor(name, '#ff0000', 'computed');
    `,
    'other.ts': "function draw() { const foreground = 'red'; }",
  });
  expect(keys).toEqual({
    'area.code': { dark: 'Color.white', light: "Color.fromHex('#fff').transparent(0.5)" },
    'area.literal': { dark: 'new Color(new RGBA(1, 2, 3, 0.5))', light: 'new Color(new RGBA(1, 2, 3, 0.5))' },
    'chat.one': { dark: null, light: '#ffffff' },
    foreground: { dark: '#cccccc', light: '#616161' },
  });
  expect(skipped).toEqual(['chat.ts: name']);
});
