import { APPS, CONTENT } from '../content.js';
import type { App } from '../content.js';
import type { SiteFlags } from '../flags.js';
import { downloadAttribute, storeLink } from './links.js';
import { SCENES } from './scenes.js';

const label = (app: App): string => `<span class="app-name"><b>${app.name}</b><span>${app.action}</span></span>`;
const next = (app: App): string => app.next ? `<p class="app-next">${app.next}${app.guide ? ` <a href="${app.guide.href}">${app.guide.label}</a>` : ''}</p>` : '';

export function renderInstall(flags: SiteFlags): string {
  const link = (app: App, className: string, body: string): string => `<a class="${className}" href="${storeLink(app.href, flags)}"${downloadAttribute(app.href)} data-app="${app.id}">${body}</a>${next(app)}`;
  const tile = (app: App): string => `<li>${link(app, 'tile', `<span class="tile-picture" aria-hidden="true">${app.schemes.map((scheme) =>
    `<span class="tile-half" data-theme="${scheme}"><span class="tile-object">${SCENES[app.id]!(scheme)}</span></span>`).join('')}</span>${label(app)}`)}</li>`;
  return `<section class="install" id="install" aria-labelledby="install-title"><h2 id="install-title">${CONTENT.install.title}</h2>
  <ul class="tiles">${APPS.filter((app) => SCENES[app.id]).map(tile).join('')}</ul>
  <ul class="rows">${APPS.filter((app) => !SCENES[app.id]).map((app) => `<li>${link(app, 'row', label(app))}</li>`).join('')}</ul></section>`;
}
