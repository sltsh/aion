import { KINDS, listed, NPM, PICTURES, portGuide } from '../apps.js';
import type { App, Kind, PictureId, Step } from '../apps.js';
import { CONTENT, portRequest, SHELL } from '../content.js';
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

/** One colour for each kind of app, in the list and beside the steps. */
const COLOURS = ['blue', 'teal', 'violet', 'copper'];
const tag = (kind: Kind, id = ''): string => { const colour = COLOURS[KINDS.indexOf(kind)]; return `<p class="slt-tag${colour ? ` slt-kind-${colour}` : ''}"${id}>${kind}</p>`; };

const step = ([does, text]: Step): string => `<li><div class="step"><p>${escapeHtml(does)}</p>${text
  ? `<button type="button" class="copy slt-second slt-small slt-confirm" data-copy data-text="${escapeAttr(text)}" disabled><span>${icon('copy')}${copy.label}</span><span>${icon('check')}${copy.copied}</span></button></div><pre tabindex="0">${escapeHtml(text)}</pre>` : '</div>'}</li>`;

/** One app's button and steps. An app set up by pasting commands leads with them, and its files are the second way. */
const how = (app: App, flags: SiteFlags): string => {
  const port = PORTS.find(({ id }) => id === app.port);
  const files = (port?.files ?? []).flatMap(({ download, schemes }) => download
    ? [{ href: `/downloads/${download}`, name: schemes.length > 1 ? install.both : schemes[0] === 'dark' ? SHELL.darkName : SHELL.lightName }] : []);
  const pasted = files.length > 0 && app.steps[0]?.[1]?.includes('/downloads/');
  const downloads = (size = ''): string => files.map(({ href, name }) => `<a class="slt-second slt-transfer${size}" href="${href}" download>${icon('download')}${install.download(name)}</a>`).join('');
  // A store installs the theme. npm is a page to read, because its command is in the steps.
  const store = app.store && (app.store.href === NPM ? `<div class="slt-links"><a href="${storeLink(app.store.href, flags)}">${icon('npm')}<span>${app.store.label}</span></a></div>`
    : `<a class="slt-action" href="${storeLink(app.store.href, flags)}">${icon('external')}${app.store.label}</a>`);
  const buttons = store ?? (pasted ? '' : downloads());
  // Before a release the store has nothing yet, so its commands would fail.
  const steps = app.store && !flags.released ? [] : app.steps, guide = app.guide ?? (port && portGuide(port));
  const more = (pasted ? downloads(' slt-small') : '') + (guide ? `<a class="slt-link" href="${guide}">${icon('notes')}${install.guide}<span class="visually-hidden">, ${app.name}</span></a>` : '');
  return `<article class="how" id="${app.id}" data-picture="${app.picture}"${app === OPENING ? ' data-on' : ''}><h3 class="slt-subheading">${app.name}</h3>${tag(app.kind)}${buttons ? `<div class="how-get">${buttons}</div>` : ''}${steps.length ? `<ol>${steps.map(step).join('')}</ol>` : ''}${more ? `<div class="how-more">${more}</div>` : ''}</article>`;
};

const kinds = (): string => KINDS.map((kind, index) => `<div class="picker-kind" role="group" aria-labelledby="kind-${index}">${tag(kind, ` id="kind-${index}"`)}<ul class="slt-choices">${LISTED.filter((app) => app.kind === kind).map((app) =>
  `<li><a class="slt-second" href="#${app.id}" data-app="${app.id}"${app.words ? ` data-words="${app.words}"` : ''}${app === OPENING ? ' aria-current="true"' : ''}>${app.name}</a></li>`).join('')}</ul></div>`).join('');

const picture = (id: PictureId): string => `<div class="app-${id}" data-shows="${id}"${id === OPENING.picture ? ' data-on' : ''}><div class="app-picture">${SCENES[id]()}</div></div>`;

const request = `<a class="slt-link" href="${portRequest()}">${icon('github')}${install.request}</a>`;

/** The heading picks the app. Every app's steps are in the page, and without JavaScript they stand one under another. */
export const renderInstall = (flags: SiteFlags): string => `<section class="install" id="install" aria-labelledby="install-title" data-install>
  <h2 class="slt-heading" id="install-title">${withLogo(install.title)} <span class="pick-all">${install.every}</span><button type="button" class="pick slt-pick slt-opens" data-pick aria-expanded="false" aria-controls="picker" aria-describedby="pick-hint" disabled><b data-pick-name>${OPENING.name}</b></button></h2><span id="pick-hint" hidden>${install.change}</span>
  <div class="turns" data-turns><div class="picker slt-panel" id="picker" data-picker hidden><div class="picker-field slt-field"><span class="slt-search">${icon('search')}<input type="search" data-picker-field aria-label="${install.find}" placeholder="${install.find}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"></span></div>${kinds()}<div class="picker-none" data-picker-none hidden><b></b>${request}</div></div>
  <div class="stage slt-panel" data-stage><div class="stage-steps">${LISTED.map((app) => how(app, flags)).join('')}</div><div class="stage-view" aria-hidden="true">${PICTURES.map(picture).join('')}</div></div></div>
  <div class="missing"><h3 class="slt-subheading">${install.missing}</h3>${request}</div></section>`;
