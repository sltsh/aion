import { CONTENT } from '../content.js';
import type { SiteFlags } from '../flags.js';
import { rulesIsland } from './editor.js';
import { renderHero } from './hero.js';
import { renderInstall } from './install.js';
import { renderPalette } from './palette.js';
import { renderBar, renderFooter } from './shell.js';
import { renderWindows } from './windows.js';

/** The one section in full colour, and the only heading besides the opening that makes a claim. */
const why = (): string => `<section class="why slt-blue" id="why" aria-labelledby="why-title"><h2 class="slt-claim" id="why-title">${CONTENT.why.title}</h2><p class="slt-lead">${CONTENT.why.lead}</p>
  <dl>${CONTENT.why.facts.map(({ title, body }) => `<div><dt>${title}</dt><dd>${body}</dd></div>`).join('')}</dl></section>`;

export const landing = (flags: SiteFlags): string => `${renderBar()}${renderHero(flags)}<main id="content" tabindex="-1">${renderPalette()}${why()}${renderWindows()}${renderInstall(flags)}</main>
${renderFooter()}<p class="page-status slt-float" role="status"></p>${rulesIsland()}`;
