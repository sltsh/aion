import { KINDS, listed, PICTURES, portGuide } from '../apps.js';
import type { App, PictureId, Step } from '../apps.js';
import { CONTENT, REPO, SHELL } from '../content.js';
import { PORTS } from '../downloads.js';
import type { SiteFlags } from '../flags.js';
import { escapeAttr, escapeHtml } from './html.js';
import { icon } from './icons.js';
import { storeLink } from './links.js';
import { SCENES } from './scenes.js';
import { withLogo } from './shell.js';

const { install, copy } = CONTENT;
const LISTED = listed(PORTS);
const OPENING = LISTED[0]!;

const list = (names: readonly string[]): string => names.join(' and ');

const step = ([does, text]: Step): string => `<li><div class="step"><p>${escapeHtml(does)}</p>${text
  ? `<button type="button" class="copy" data-copy data-text="${escapeAttr(text)}" disabled><span class="copy-label">${icon('copy')}${copy.label}</span><span class="copy-done is-copied">${copy.copied}</span></button></div><pre tabindex="0">${escapeHtml(text)}</pre>` : '</div>'}</li>`;

/** One app's button and steps. An app set up by pasting commands leads with them, and its files are the second way. */
const how = (app: App, flags: SiteFlags): string => {
  const port = PORTS.find(({ id }) => id === app.port);
  const files = (port?.files ?? []).flatMap(({ download, schemes }) => download
    ? [{ href: `/downloads/${download}`, name: schemes.length > 1 ? install.both : schemes[0] === 'dark' ? SHELL.darkName : SHELL.lightName }] : []);
  const pasted = files.length > 0 && app.steps[0]?.[1]?.includes('/downloads/');
  const button = (href: string, name: 'download' | 'external', label: string, index = 0): string =>
    `<a class="cut-button${index ? ' is-second' : ''}" href="${href}"${name === 'download' ? ' download' : ''}>${icon(name)}<span>${label}</span></a>`;
  const buttons = app.store ? [button(storeLink(app.store.href, flags), 'external', app.store.label)] : pasted ? [] : files.map(({ href, name }, index) => button(href, 'download', install.download(name), index));
  // Before a release the store has nothing yet, so its commands would fail.
  const steps = app.store && !flags.released ? [] : app.steps, guide = app.guide ?? (port && portGuide(port));
  const more = [pasted ? install.orDownload(list(files.map(({ href, name }) => `<a href="${href}" download>${name}</a>`))) : '', guide ? `<a href="${guide}">${install.guide}<span class="visually-hidden">, ${app.name}</span></a>` : ''].filter(Boolean);
  return `<article class="how" id="${app.id}" data-picture="${app.picture}" data-hue="${PICTURES[app.picture]}"${app === OPENING ? ' data-on' : ''}><h3>${app.name}</h3>${buttons.length ? `<div class="how-get">${buttons.join('')}</div>` : ''}${steps.length ? `<ol>${steps.map(step).join('')}</ol>` : ''}${more.length ? `<p class="how-more">${more.join(' ')}</p>` : ''}</article>`;
};

const kinds = (): string => KINDS.map((kind, index) => `<div class="picker-kind" role="group" aria-labelledby="kind-${index}"><p id="kind-${index}">${kind}</p><ul>${LISTED.filter((app) => app.kind === kind).map((app) =>
  `<li><a href="#${app.id}" data-app="${app.id}"${app.words ? ` data-words="${app.words}"` : ''}${app === OPENING ? ' aria-current="true"' : ''}>${app.name}</a></li>`).join('')}</ul></div>`).join('');

const picture = (id: PictureId): string => `<div class="app-${id}" data-shows="${id}"${id === OPENING.picture ? ' data-on' : ''}><div class="app-picture">${SCENES[id]()}</div></div>`;

const missing = install.instead('<a href="#base16">Base16</a>, <a href="#base24">Base24</a> or <a href="#tmtheme">.tmTheme</a>', `<a href="${REPO}/blob/main/docs/APP-THEMING.md">${install.colourGuide}</a>`);

/** The heading picks the app. Every app's steps are in the page, and without JavaScript they stand one under another. */
export const renderInstall = (flags: SiteFlags): string => `<section class="install" id="install" aria-labelledby="install-title" data-install>
  <h2 id="install-title">${withLogo(install.title)} <span class="pick-all">${install.every}</span><button type="button" class="pick" data-pick aria-expanded="false" aria-controls="picker" aria-describedby="pick-hint" disabled><b data-pick-name>${OPENING.name}</b>${icon('more')}</button></h2><span id="pick-hint" hidden>${install.change}</span>
  <div class="picker" id="picker" data-picker hidden><div class="picker-field">${icon('search')}<input type="text" data-picker-field aria-label="${install.find}" placeholder="${install.find}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"></div>${kinds()}<div class="picker-none" data-picker-none hidden><b></b><p>${missing}</p></div></div>
  <div class="stage" data-stage><div class="stage-steps">${LISTED.map((app) => how(app, flags)).join('')}</div><div class="stage-view" aria-hidden="true">${(Object.keys(PICTURES) as PictureId[]).map(picture).join('')}</div></div>
  <div class="missing"><h3>${install.missing}</h3><p>${missing}</p></div></section>`;
