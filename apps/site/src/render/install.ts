import { APPS, CONTENT, REPO, SHELL } from '../content.js';
import { PORTS } from '../downloads.js';
import type { Port } from '../downloads.js';
import type { App } from '../content.js';
import type { SiteFlags } from '../flags.js';
import { icon } from './icons.js';
import { downloadAttribute, storeLink } from './links.js';
import { SCENES } from './scenes.js';
import { withLogo } from './shell.js';

const { also, alsoApps, more, both, guide } = CONTENT.install;
const TILES = new Set(APPS.map((app) => app.href));

/** The apps that take a theme file and have no picture above. */
export const MORE: readonly Port[] = PORTS.filter(({ files }) => !files.some(({ download }) => TILES.has(`/downloads/${download}`)));

const row = ({ name, guide: anchor, files }: Port): string => {
  const hidden = `<span class="visually-hidden">, ${name}</span>`;
  const links = files.flatMap(({ download, schemes }) => download
    ? [`<a href="/downloads/${download}" download>${schemes.length > 1 ? both : schemes[0] === 'dark' ? SHELL.darkName : SHELL.lightName}${hidden}</a>`] : []);
  return `<li><b>${name}</b><p>${links.join('')}<a href="${REPO}/blob/main/packages/terminal/README.md#${anchor}">${guide}${hidden}</a></p></li>`;
};

export function renderInstall(flags: SiteFlags): string {
  const tile = (app: App): string => {
    const download = downloadAttribute(app.href), note = app.next ? `<p>${app.next}${app.guide ? ` <a href="${app.guide.href}">${app.guide.label}</a>` : ''}</p>` : '';
    // Three buttons say the same thing, so each also names its app to a screen reader.
    const label = `${app.action}${download ? `<span class="visually-hidden">, ${app.name}</span>` : ''}`;
    return `<li class="app app-${app.id}" data-app="${app.id}" data-hue="${app.hue}"><div class="app-head"><h3>${app.name}</h3><a class="cut-button" href="${storeLink(app.href, flags)}"${download}>${icon(download ? 'download' : 'external')}<span>${label}</span></a>${note}</div>
      <div class="app-picture" aria-hidden="true">${SCENES[app.id](app.schemes)}</div></li>`;
  };
  return `<section class="install" id="install" aria-labelledby="install-title"><h2 id="install-title">${withLogo(CONTENT.install.title)}</h2><p class="also">${also} <a href="#more-apps">${alsoApps}</a>.</p><ul class="apps">${APPS.map(tile).join('')}</ul>
    <h3 class="more-title" id="more-apps">${more}</h3><ul class="more-apps">${MORE.map(row).join('')}</ul></section>`;
}
