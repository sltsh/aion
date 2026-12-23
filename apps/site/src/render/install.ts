import { APPS, CONTENT } from '../content.js';
import type { App } from '../content.js';
import type { SiteFlags } from '../flags.js';
import { icon } from './icons.js';
import { downloadAttribute, storeLink } from './links.js';
import { SCENES } from './scenes.js';
import { withLogo } from './shell.js';

export function renderInstall(flags: SiteFlags): string {
  const tile = (app: App): string => {
    const download = downloadAttribute(app.href), note = app.next ? `<p>${app.next}${app.guide ? ` <a href="${app.guide.href}">${app.guide.label}</a>` : ''}</p>` : '';
    // Three buttons say the same thing, so each also names its app to a screen reader.
    const label = `${app.action}${download ? `<span class="visually-hidden">, ${app.name}</span>` : ''}`;
    return `<li class="app app-${app.id}" data-app="${app.id}" data-hue="${app.hue}"><div class="app-head"><h3>${app.name}</h3><a class="cut-button" href="${storeLink(app.href, flags)}"${download}>${icon(download ? 'download' : 'external')}<span>${label}</span></a>${note}</div>
      <div class="app-picture" aria-hidden="true">${SCENES[app.id](app.schemes)}</div></li>`;
  };
  return `<section class="install" id="install" aria-labelledby="install-title"><h2 id="install-title">${withLogo(CONTENT.install.title)}</h2><ul class="apps">${APPS.map(tile).join('')}</ul></section>`;
}
