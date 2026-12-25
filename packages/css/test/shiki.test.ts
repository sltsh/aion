import { codeToHtml, codeToTokens } from 'shiki';
import { expect, test } from 'vitest';
import { buildSchemePalette, hex } from '@sltsh/aion-tokens';
import aion from '@sltsh/aion-css/shiki/aion.json' with { type: 'json' };
import aionLight from '@sltsh/aion-css/shiki/aion-light.json' with { type: 'json' };

const code = '// note\nconst total = "x";';

test.each([['dark', aion], ['light', aionLight]] as const)('Shiki paints the %s theme in the token colours', async (scheme, theme) => {
  const { neutral, comment, syntax } = buildSchemePalette(scheme);
  const { bg, fg, tokens } = await codeToTokens(code, { lang: 'ts', theme });
  const painted = Object.fromEntries(tokens.flat().map((token) => [token.content.trim(), token.color?.toLowerCase()]));
  expect([bg, fg]).toEqual([hex(neutral.editor), hex(neutral.textSecondary)]);
  expect(painted['// note']).toBe(hex(comment));
  expect(painted['const']).toBe(hex(syntax.keyword));
  expect(painted['"x"']).toBe(hex(syntax.string));
});

test('the pair works as Shiki light and dark themes', async () => {
  const html = await codeToHtml(code, { lang: 'ts', themes: { light: aionLight, dark: aion } });
  expect(html).toContain('shiki-themes aion-light aion');
});
