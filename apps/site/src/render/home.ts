import { COMMAND, CONTENT, MARKETPLACE } from '../content.js';
import type { SiteFlags } from '../flags.js';
import { rulesIsland } from './editor.js';
import { renderHero } from './hero.js';
import { icon } from './icons.js';
import { renderInstall } from './install.js';
import { storeLink } from './links.js';
import { renderPalette } from './palette.js';
import { renderBar, renderFooter } from './shell.js';
import { renderWindows } from './windows.js';

const reasons = (): string => `<section class="reasons" id="why">${[CONTENT.why, CONTENT.how].map(({ title, body }) => `<div><h2>${title}</h2><p>${body}</p></div>`).join('')}</section>`;

const close = (flags: SiteFlags): string => `<section class="close" data-theme="dark" aria-labelledby="close-title"><h2 id="close-title">${CONTENT.close.title}</h2>
  <div class="close-actions"><a class="cut-button" href="${storeLink(MARKETPLACE, flags)}">${CONTENT.hero.install}</a>${flags.released
    ? `<div class="command"><code>${COMMAND}</code><button type="button" data-copy data-text="${COMMAND}" disabled><span class="command-copy">${icon('copy')}${CONTENT.copy.label}</span><span class="command-copied is-copied">${CONTENT.copy.copied}</span></button></div>` : ''}</div>
  <p class="close-note">${CONTENT.close.name}</p></section>`;

export const landing = (flags: SiteFlags): string => `${renderBar()}${renderHero(flags)}<main id="content" tabindex="-1">${renderPalette()}${renderWindows()}${renderInstall(flags)}${reasons()}${close(flags)}</main>
${renderFooter()}<p class="page-status" role="status"></p>${rulesIsland()}`;
