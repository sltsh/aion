import { REPO, SHELL } from '../content.js';
import { escapeAttr } from './html.js';
import { icon } from './icons.js';

/** `picture` is the clipped copy in the other scheme: the same pixels, with nothing to operate. */
export type Mode = 'live' | 'picture';

export const themedImage = (className: string, dark: string, light: string, label: string, width: number, height: number): string =>
  `<span class="theme-image ${className}"><img data-theme-asset="dark" src="${dark}" alt="${escapeAttr(label)}" width="${width}" height="${height}"><img data-theme-asset="light" src="${light}" alt="${escapeAttr(label)}" width="${width}" height="${height}"></span>`;

// Rendered for the dark scheme and hidden; the client labels it for the scheme in use.
export const renderToggle = (): string => `<button type="button" class="scheme-toggle" data-scheme-toggle aria-label="${SHELL.toggle.light.name}" hidden>${SHELL.toggle.light.label}</button>`;

export function renderHeader(mode: Mode): string {
  const wordmark = themedImage('header-wordmark', '/aion-wordmark.webp', '/aion-wordmark-light.webp', SHELL.darkName, 144, 48);
  const mark = '<slt-site-mark placement="inline"></slt-site-mark>';
  if (mode === 'picture') return `<div class="site-head"><div class="site-path">${mark}<span class="mark">${wordmark}</span></div>
    <div class="site-nav">${SHELL.nav.map(({ label }) => `<span>${label}</span>`).join('')}</div>
    <div class="site-controls"><span class="scheme-toggle" data-scheme-picture hidden>${SHELL.toggle.light.label}</span><span class="source-link">${icon('github')}</span></div></div>`;
  return `<a class="skip-link" href="#content">${SHELL.skip}</a><header class="site-head"><div class="site-path">${mark}<a class="mark" href="#overview" aria-label="${SHELL.home}">${wordmark}</a></div>
    <nav class="site-nav" aria-label="${SHELL.navigation}">${SHELL.nav.map(({ id, label }) => `<a href="#${id}">${label}</a>`).join('')}</nav>
    <div class="site-controls">${renderToggle()}<a class="source-link" href="${REPO}" aria-label="${SHELL.github}">${icon('github')}</a></div></header>`;
}

export const renderFooter = (): string => `<footer class="site-foot"><nav aria-label="${SHELL.footerNavigation}">${SHELL.footer.map(({ href, label }) =>
  `<a href="${href}">${label}</a>`).join('')}${renderToggle()}</nav><p>${SHELL.licence}</p></footer>`;
