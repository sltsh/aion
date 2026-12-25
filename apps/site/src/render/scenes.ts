import { CONTENT } from '../content.js';
import type { PictureId } from '../apps.js';
import { SAMPLES } from '../editor/samples.js';
import type { Theme } from '../theme.js';
import { colourLines } from './editor.js';
import { escapeHtml } from './html.js';
import { icon } from './icons.js';

const { scenes } = CONTENT;
const SCHEMES: readonly Theme[] = ['dark', 'light'];
const ansi = (slot: string): string => `var(--ansi-${slot.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)})`;
const coloured = ([slot, text]: readonly [string, string]): string => `<span style="color:${ansi(slot)}">${escapeHtml(text)}</span>`;

/** A capture of the app running Aion. `public` holds one file per scheme. */
const shot = (name: string, scheme: Theme, width: number, height: number, attributes = ''): string =>
  `<img class="shot"${attributes} src="/aion-${name}${scheme === 'light' ? '-light' : ''}.webp" width="${width}" height="${height}" alt="" loading="lazy" decoding="async">`;
/** Both captures travel along and the page's scheme picks one. */
const shots = (name: string, width: number, height: number): string => SCHEMES.map((scheme) => shot(name, scheme, width, height, ` data-only="${scheme}"`)).join('');

/** One window, cut between its two schemes. */
const vscode = (): string => `<div class="vscode window">${SCHEMES.map((scheme) =>
  `<div class="shot-half" data-theme="${scheme}">${shot('vscode', scheme, 2000, 1251)}</div>`).join('')}</div>`;

/** The whole windows, also shown in a row above the steps. */
export const CAPTURES = { obsidian: shots('obsidian', 1440, 1350), t3code: shots('t3code', 1800, 1350), ovis: shots('ovis', 1500, 1033) } as const;
const obsidian = (): string => `<div class="obsidian window">${CAPTURES.obsidian}</div>`;
const t3code = (): string => `<div class="t3code window">${CAPTURES.t3code}</div>`;
const ovis = (): string => `<div class="ovis window">${CAPTURES.ovis}</div><div class="ovis-phone window">${shots('ovis-phone', 780, 1688)}</div>`;

/** Water level over three days, about two highs a day and each a little higher. */
const COLUMNS = 72;
const level = (column: number): number => { const day = column / COLUMNS * 3; return 54 + Math.sin(day * 1.93 * Math.PI * 2 - 1) * (30 + day * 5); };

const terminal = (): string => {
  const { terminal: shell } = scenes;
  return `<div class="shell window"><div class="shell-tabs"><span>${shell.tab}${icon('close')}</span>${icon('plus')}${icon('more')}<i>${icon('minimise')}${icon('maximise')}${icon('close')}</i></div><div class="shell-screen">
    <p>${coloured(['green', shell.prompt])}${coloured(['brightBlack', ' $ '])}${coloured(['white', shell.command])}</p>
    <div class="tide">${Array.from({ length: COLUMNS }, (_, column) => `<i style="height:${Math.round(level(column))}%"></i>`).join('')}</div><div class="tide-days">${shell.days.map((day) => `<span>${day}</span>`).join('')}</div>
    ${shell.rows.map((row) => `<p>${row.map(coloured).join('')}</p>`).join('')}<p>${coloured(['green', shell.prompt])}${coloured(['brightBlack', ' $ '])}<i class="shell-caret"></i></p></div></div>`;
};

/** An agent's change waiting for an answer: the part of these editors that VS Code's picture does not show. */
const openvsx = (): string => {
  const { review } = scenes, removed = new Set<number>(review.removed), added = new Set<number>(review.added);
  let number = review.first - 1;
  return `<div class="review window"><div class="review-tabs">${review.files.map((file) => `<span>${file}${icon('close')}</span>`).join('')}</div><div class="review-ask"><span>${escapeHtml(review.ask)}</span><i>${icon('up')}</i></div><div class="review-lines">${colourLines(review.code, 'python').map((line, index) => {
    // A removed line has no place in the new file, so it takes no number from the ones after it.
    if (!removed.has(index)) number += 1;
    return `<div class="review-line${removed.has(index) ? ' is-removed' : added.has(index) ? ' is-added' : ''}"><i>${removed.has(index) ? '' : number}</i>${line}</div>`;
  }).join('')}</div><div class="review-answer"><span>${review.reject}</span><span>${review.accept}</span></div></div>`;
};

/** A file open in an editor with nothing of its own to show: the code is the picture. */
const editor = (): string => {
  // The opening sample without its first line, which speaks to the visitor.
  const code = SAMPLES.typescript!.split('\n').slice(1).join('\n');
  return `<div class="review window"><div class="review-tabs"><span>${scenes.editor.file}${icon('close')}</span></div><div class="review-lines">${colourLines(code, 'typescript').map((line, index) => `<div class="review-line"><i>${index + 1}</i>${line}</div>`).join('')}</div></div>`;
};

/** One day of tide for the chart, high at 06:12 and again 12 h 25 min later, as a path in a box of 480 by 200. */
const HIGH = 6.2;
const height = (hour: number): number => 104 - Math.cos((hour - HIGH) / 12.42 * Math.PI * 2) * (58 + hour * .6);
const day = Array.from({ length: 97 }, (_, step) => `${step * 5} ${height(step / 4).toFixed(1)}`).join('L');

const css = (): string => {
  const { level: tide, alerts } = scenes.kit;
  return `<div class="kit"><div class="kit-card kit-level"><div class="kit-head"><b>${tide.title}</b><div class="kit-ranges">${tide.ranges.map((range) => `<span>${range}</span>`).join('')}</div></div>
    <div class="kit-value"><b>${tide.value}</b><span>${tide.state}</span></div>
    <div class="kit-chart"><svg viewBox="0 0 480 200" preserveAspectRatio="none"><defs><linearGradient id="tide-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".34"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="M${day}V200H0Z" fill="url(#tide-fill)"/><path d="M${day}" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><i style="left:${(HIGH / 24 * 100).toFixed(1)}%;top:${(height(HIGH) / 2).toFixed(1)}%"><b>${tide.now}</b></i></div>
    <div class="kit-hours">${tide.hours.map((hour) => `<span>${hour}</span>`).join('')}</div></div>
  <div class="kit-card kit-alerts"><div class="kit-head"><b>${alerts.title}</b>${icon('bell')}</div>${alerts.rows.map(([name, when, on]) => `<div class="kit-row"><p><b>${name}</b><span>${when}</span></p><i class="kit-toggle${on ? ' is-on' : ''}"></i></div>`).join('')}
    <div class="kit-limit"><p><b>${alerts.limit}</b><span>${alerts.value}</span></p><i class="kit-slider"></i></div></div></div>`;
};

/** Each app as it looks with Aion on. Pictures: nothing in them is read out or pressed. */
export const SCENES: Record<PictureId, () => string> = { vscode, obsidian, terminal, openvsx, editor, t3code, ovis, css };
