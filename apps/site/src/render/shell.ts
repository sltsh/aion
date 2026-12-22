import { REPO, SHELL } from '../content.js';
import { escapeAttr } from './html.js';
import { icon } from './icons.js';

/** `picture` is the clipped copy in the other scheme: the same pixels, with nothing to operate. */
export type Mode = 'live' | 'picture';

const themedImage = (className: string, dark: string, light: string, label: string, width: number, height: number): string =>
  `<span class="theme-image ${className}"><img data-theme-asset="dark" src="${dark}" alt="${escapeAttr(label)}" width="${width}" height="${height}"><img data-theme-asset="light" src="${light}" alt="${escapeAttr(label)}" width="${width}" height="${height}"></span>`;

const wordmark = (className: string): string => themedImage(className, '/aion-word.webp', '/aion-word-light.webp', SHELL.darkName, 648, 128);
/** A line of text with the name drawn as the logo. Read aloud, it is still the word. */
export const withLogo = (text: string): string => text.replace(/\bAion\b/, wordmark('word-logo'));

// It takes the colours of the layer it is in, so the hero's seam recolours it on the way across.
const switchFace = `<span class="switch" aria-hidden="true">${icon('moon')}${icon('sun')}</span>`;
// Rendered for the dark scheme and hidden; the client sets it to the scheme in use.
export const renderToggle = (): string => `<button type="button" class="scheme-toggle" data-scheme-toggle data-state="dark" aria-label="${SHELL.toggle.light}" hidden>${switchFace}</button>`;

const navLinks = SHELL.nav.map(({ id, label }) => `<a href="#${id}">${withLogo(label)}</a>`).join('');
const sourceLink = `<a class="source-link" href="${REPO}" aria-label="${SHELL.github}">${icon('github')}</a>`;
const home = `<a class="mark" href="#overview" aria-label="${SHELL.home}">${wordmark('header-wordmark')}</a>`;

export function renderHeader(mode: Mode): string {
  const mark = '<slt-site-mark placement="inline"></slt-site-mark>';
  if (mode === 'picture') return `<div class="site-head"><div class="site-path">${mark}<span class="mark">${wordmark('header-wordmark')}</span></div>
    <div class="site-nav">${SHELL.nav.map(({ label }) => `<span>${withLogo(label)}</span>`).join('')}</div>
    <div class="site-controls"><span class="scheme-toggle" data-scheme-picture data-state="dark" hidden>${switchFace}</span><span class="source-link">${icon('github')}</span></div></div>`;
  return `<a class="skip-link" href="#content">${SHELL.skip}</a><header class="site-head"><div class="site-path">${mark}${home}</div>
    <nav class="site-nav" aria-label="${SHELL.navigation}">${navLinks}</nav>
    <div class="site-controls">${renderToggle()}${sourceLink}</div></header>`;
}

/** The header again, thin, for the page below the hero. The client shows one of the two at a time. */
export const renderBar = (): string => `<div class="site-bar" data-bar>${home}<nav class="site-nav" aria-label="${SHELL.navigation}">${navLinks}</nav><div class="site-controls">${renderToggle()}${sourceLink}</div></div>`;

/** SLT's own artwork, as it is: the brand rules allow no other colours or shapes for it. */
const maker = `<a class="site-maker" href="${SHELL.maker.href}">${themedImage('maker-wordmark', '/slt-wordmark.webp', '/slt-wordmark-light.webp', SHELL.maker.label, 384, 112)}</a>`;

export const renderFooter = (): string => `<footer class="site-foot"><nav aria-label="${SHELL.footerNavigation}">${SHELL.footer.map(({ href, label, icon: name }) =>
  `<a href="${href}">${icon(name)}<span>${label}</span></a>`).join('')}${maker}</nav><p>${SHELL.licence}</p></footer>`;
