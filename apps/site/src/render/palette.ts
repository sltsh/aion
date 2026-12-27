import { dark, light } from '@sltsh/aion-css';
import { buildPalette, lightPalette } from '@sltsh/aion-tokens';
import { variables } from '@sltsh/aion-lab/variables';
import { CONTENT, SHELL } from '../content.js';
import { roleShares } from '../editor/lines.js';
import { groups } from '../groups.js';
import { SHOWN_ROLES } from '../roles.js';
import { OPENING } from './editor.js';
import { escapeAttr, escapeHtml } from './html.js';

const SCHEMES = [{ scheme: 'dark', name: SHELL.darkName }, { scheme: 'light', name: SHELL.lightName }] as const;
const syntax = { dark: variables(buildPalette()), light: variables(lightPalette) };
const css = { dark: dark(), light: light() };

const swatch = (name: string, scheme: string, hex: string): string =>
  `<button type="button" class="hex" data-copy data-text="${hex}" aria-label="${escapeAttr(CONTENT.palette.copy(name, scheme, hex))}" disabled><i style="background:${hex}"></i><span class="hex-value">${hex}</span><span class="hex-copied is-copied" aria-hidden="true">${CONTENT.copy.copied}</span></button>`;

/** Page to text, so the row reads as one ramp. Aion Light's cards are lighter than its page, so its grounds start there. The hairline and divider are see-through, so they have no step of their own. */
const LINES_AND_TEXT = ['border-ui', 'fg-dim', 'fg-secondary', 'fg-primary'] as const;
const RAMP = {
  dark: ['bg-page', 'bg-surface', 'bg-raised', 'bg-input', 'bg-hover', ...LINES_AND_TEXT],
  light: ['bg-input', 'bg-raised', 'bg-page', 'bg-surface', 'bg-hover', ...LINES_AND_TEXT],
} as const;

export function renderPalette(): string {
  const { palette } = CONTENT, shares = roleShares(OPENING.counts, SHOWN_ROLES), sets = groups();
  const named = new Map(sets.flatMap((group) => group.swatches.map((row) => [row.variable, row.label])));
  return `<section class="palette" id="palette" aria-labelledby="palette-title">
    <div class="strip" role="img" aria-label="${palette.strip}">${SHOWN_ROLES.map((role) =>
      `<i data-slat="${role}" style="--site-share:${shares[role].width};--site-dark:${syntax.dark[`--s-${role}`]};--site-light:${syntax.light[`--s-${role}`]}"></i>`).join('')}</div>
    <div class="palette-lead"><h2 id="palette-title">${palette.title}</h2><p>${palette.lede}</p></div>
    <ul class="roles">${SHOWN_ROLES.map((role) => `<li><b>${palette.roles[role]}</b><span class="percent" data-percent="${role}" style="color:var(--s-${role})">${shares[role].percent}%</span>${SCHEMES.map(({ scheme, name }) =>
      swatch(palette.roles[role].toLowerCase(), name, syntax[scheme][`--s-${role}`]!)).join('')}</li>`).join('')}</ul>
    <div class="neutrals"><h3>${palette.neutrals}</h3>${SCHEMES.map(({ scheme, name }) => `<div class="ramp"><span>${name}</span>${RAMP[scheme].map((key) =>
      swatch(named.get(`--aion-${key}`)!.toLowerCase(), name, css[scheme][`--aion-${key}`]!)).join('')}</div>`).join('')}</div>
    <details class="every-colour"><summary>${palette.all(sets.reduce((sum, group) => sum + group.swatches.length, 0))}</summary><div class="colour-groups">${sets.map((group) =>
      `<section><h3>${escapeHtml(group.title)}</h3><ul>${group.swatches.map((row) => `<li><span>${escapeHtml(row.label)}</span>${SCHEMES.map(({ scheme, name }) => swatch(row.label.toLowerCase(), name, row[scheme])).join('')}</li>`).join('')}</ul></section>`).join('')}</div></details>
  </section>`;
}
