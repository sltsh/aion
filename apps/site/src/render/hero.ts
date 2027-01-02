import { CONTENT, MARKETPLACE, PREVIEW } from '../content.js';
import type { SiteFlags } from '../flags.js';
import { renderEditor } from './editor.js';
import { storeLink } from './links.js';
import { icon } from './icons.js';
import { renderHeader } from './shell.js';
import type { Mode } from './shell.js';

export function renderHero(flags: SiteFlags): string {
  const { hero } = CONTENT;
  const layer = (mode: Mode): string => {
    const live = mode === 'live', heading = live ? 'h1' : 'div';
    const action = (className: string, href: string, label: string): string => live ? `<a class="${className}" href="${href}">${label}</a>` : `<span class="${className}">${label}</span>`;
    return `${renderHeader(mode)}
    <div class="hero-copy"><${heading} class="hero-headline slt-word slt-stripes slt-light"${live ? ' id="hero-title"' : ''}>${hero.headline[0]} <span data-hero-edge>${hero.headline[1]}</span></${heading}>
    <p class="hero-sub slt-lead">${hero.sub}</p>
    <div class="hero-actions">${action('hero-primary slt-action', storeLink(MARKETPLACE, flags), hero.install)}${action('hero-secondary slt-link on-wide', storeLink(PREVIEW, flags), icon('external') + hero.preview)}${action('hero-secondary slt-link on-phone', '#install', hero.apps)}</div></div>
    ${renderEditor(mode)}`;
  };
  return `<div class="hero-shell"><section class="diptych" id="overview" aria-labelledby="hero-title" data-hero>
    <div class="hero-layer hero-base" data-hero-base>${layer('live')}</div>
    <div class="hero-layer hero-far" data-hero-far data-theme="light" aria-hidden="true" inert>${layer('picture')}</div>
    <svg class="hero-seam-svg" aria-hidden="true"><line data-hero-seam data-theme="dark" /><line data-hero-seam-far data-theme="light" /></svg>
    <div class="hero-handle" data-hero-handle role="slider" tabindex="0" aria-label="${hero.slider}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-valuetext="0% ${hero.lightName}"><span data-handle-scheme data-theme="dark">${hero.darkName}</span><span data-handle-scheme data-theme="light">${hero.lightName}</span></div>
  </section></div>`;
}
