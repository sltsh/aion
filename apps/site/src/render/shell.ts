import { REPO, SHELL } from '../content.js';
import { escapeAttr } from './html.js';
import { icon } from './icons.js';

/** `picture` is the clipped copy in the other scheme: the same pixels, with nothing to operate. */
export type Mode = 'live' | 'picture';

const themedImage = (className: string, dark: string, light: string, label: string, width: number, height: number): string =>
  `<span class="theme-image ${className}"><img data-theme-asset="dark" src="${dark}" alt="${escapeAttr(label)}" width="${width}" height="${height}"><img data-theme-asset="light" src="${light}" alt="${escapeAttr(label)}" width="${width}" height="${height}"></span>`;

/** The approved lockup without its margins. A phone shows the glyph alone. */
const lockup = themedImage('lockup', '/aion-lockup.webp', '/aion-lockup-light.webp', SHELL.darkName, 389, 128);
const wordmark = themedImage('word-logo', '/aion-word.webp', '/aion-word-light.webp', SHELL.darkName, 648, 128);
/** A line of text with the name drawn as the logo. Read aloud, it is still the word. */
export const withLogo = (text: string): string => text.replace(/\bAion\b/, wordmark);

// It takes the colours of the layer it is in, so the hero's seam recolours it on the way across.
const switchFace = `<span class="switch" aria-hidden="true">${icon('moon')}${icon('sun')}</span>`;
// Rendered for the dark scheme and hidden; the client sets it to the scheme in use.
export const renderToggle = (): string => `<button type="button" class="scheme-toggle" data-scheme-toggle data-state="dark" aria-label="${SHELL.toggle.light}" hidden>${switchFace}</button>`;

const brand = `<a class="site-brand" href="#overview">${lockup}</a>`;
const navLinks = SHELL.nav.map(({ id, label }) => `<a href="#${id}">${withLogo(label)}</a>`).join('');
const sourceLink = `<a class="source-link slt-second slt-quiet slt-icon-only" href="${REPO}" aria-label="${SHELL.github}">${icon('github')}</a>`;

export function renderHeader(mode: Mode): string {
  if (mode === 'picture') return `<div class="site-head"><span class="site-brand">${lockup}</span>
    <div class="site-nav">${SHELL.nav.map(({ label }) => `<span>${withLogo(label)}</span>`).join('')}</div>
    <div class="site-controls"><span class="scheme-toggle" data-scheme-picture data-state="dark" hidden>${switchFace}</span><span class="source-link slt-second slt-quiet slt-icon-only">${icon('github')}</span></div></div>`;
  return `<a class="skip-link" href="#content">${SHELL.skip}</a><header class="site-head">${brand}
    <nav class="site-nav" aria-label="${SHELL.navigation}">${navLinks}</nav>
    <div class="site-controls">${renderToggle()}${sourceLink}</div></header>`;
}

/** The header again, thin, for the page below the hero. The client shows one of the two at a time. */
export const renderBar = (): string => `<div class="site-bar" data-bar>${brand}<nav class="site-nav" aria-label="${SHELL.navigation}">${navLinks}</nav><div class="site-controls">${renderToggle()}${sourceLink}</div></div>`;

/** SLT's own artwork, as it is: the brand rules allow no other colours or shapes for it. */
const maker = `<a class="site-maker" href="${SHELL.maker.href}">${themedImage('maker-wordmark', '/slt-wordmark.webp', '/slt-wordmark-light.webp', SHELL.maker.label, 384, 112)}</a>`;

export const renderFooter = (): string => `<footer class="site-foot"><nav aria-label="${SHELL.footerNavigation}"><div class="slt-links">${SHELL.footer.map(({ href, label, icon: name }) =>
  `<a href="${href}">${icon(name)}<span>${label}</span></a>`).join('')}</div>${maker}</nav><p>${SHELL.name} ${SHELL.licence}</p></footer>`;
