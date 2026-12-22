import { CONTENT } from '../content.js';
import type { AppId } from '../content.js';
import type { Theme } from '../theme.js';
import { colourLines } from './editor.js';
import { escapeHtml } from './html.js';
import { icon } from './icons.js';

const { scenes } = CONTENT;
const ansi = (slot: string): string => `var(--ansi-${slot.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)})`;
const coloured = ([slot, text]: readonly [string, string]): string => `<span style="color:${ansi(slot)}">${escapeHtml(text)}</span>`;

/** A capture of the app running Aion. `public` holds one file per scheme. */
const shot = (name: string, scheme: Theme, width: number, height: number, attributes = ''): string =>
  `<img class="shot"${attributes} src="/aion-${name}${scheme === 'light' ? '-light' : ''}.webp" width="${width}" height="${height}" alt="" loading="lazy" decoding="async">`;
/** Both captures travel along and the page's scheme picks one. */
const shots = (schemes: readonly Theme[], name: string, width: number, height: number): string => schemes.map((scheme) => shot(name, scheme, width, height, ` data-only="${scheme}"`)).join('');

/** One window, cut between its two schemes. */
const vscode = (schemes: readonly Theme[]): string => `<div class="vscode window">${schemes.map((scheme) =>
  `<div class="shot-half" data-theme="${scheme}">${shot('vscode', scheme, 2000, 1251)}</div>`).join('')}</div>`;

const obsidian = (schemes: readonly Theme[]): string => `<div class="obsidian window">${shots(schemes, 'obsidian', 1440, 1350)}</div>`;
const t3code = (schemes: readonly Theme[]): string => `<div class="t3code window">${shots(schemes, 't3code', 1800, 1350)}</div>`;
const ovis = (schemes: readonly Theme[]): string => `<div class="ovis window">${shots(schemes, 'ovis', 1500, 1033)}</div><div class="ovis-phone window">${shots(schemes, 'ovis-phone', 780, 1688)}</div>`;

/** Water level over three days, about two highs a day and each a little higher. */
const COLUMNS = 72;
const level = (column: number): number => { const day = column / COLUMNS * 3; return 54 + Math.sin(day * 1.93 * Math.PI * 2 - 1) * (30 + day * 5); };

const terminal = (): string => {
  const { terminal: shell } = scenes;
  return `<div class="shell window" data-theme="dark"><div class="shell-tabs"><span>${shell.tab}${icon('close')}</span>${icon('plus')}${icon('more')}<i>${icon('minimise')}${icon('maximise')}${icon('close')}</i></div><div class="shell-screen">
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

/** One day of tide for the chart, high at 06:12 and again 12 h 25 min later, as a path in a box of 480 by 200. */
const HIGH = 6.2;
const height = (hour: number): number => 104 - Math.cos((hour - HIGH) / 12.42 * Math.PI * 2) * (58 + hour * .6);
const day = Array.from({ length: 97 }, (_, step) => `${step * 5} ${height(step / 4).toFixed(1)}`).join('L');

const css = (): string => {
  const { level: tide, alerts, booking } = scenes.kit;
  return `<div class="kit"><div class="kit-card kit-level"><div class="kit-head"><b>${tide.title}</b><div class="kit-ranges">${tide.ranges.map((range) => `<span>${range}</span>`).join('')}</div></div>
    <div class="kit-value"><b>${tide.value}</b><span>${tide.state}</span></div>
    <div class="kit-chart"><svg viewBox="0 0 480 200" preserveAspectRatio="none"><defs><linearGradient id="tide-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".34"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="M${day}V200H0Z" fill="url(#tide-fill)"/><path d="M${day}" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><i style="left:${(HIGH / 24 * 100).toFixed(1)}%;top:${(height(HIGH) / 2).toFixed(1)}%"><b>${tide.now}</b></i></div>
    <div class="kit-hours">${tide.hours.map((hour) => `<span>${hour}</span>`).join('')}</div></div>
  <div class="kit-card kit-alerts"><div class="kit-head"><b>${alerts.title}</b>${icon('bell')}</div>${alerts.rows.map(([name, when, on]) => `<div class="kit-row"><p><b>${name}</b><span>${when}</span></p><i class="kit-toggle${on ? ' is-on' : ''}"></i></div>`).join('')}
    <div class="kit-limit"><p><b>${alerts.limit}</b><span>${alerts.value}</span></p><i class="kit-slider"></i></div></div>
  <div class="kit-card kit-booking"><div class="kit-head"><b>${booking.title}</b></div><p>${booking.text}</p><div class="kit-field is-focused"><b>${booking.name}</b><span>${booking.boat}</span></div><div class="kit-field"><b>${booking.arrival}</b><span>${booking.day}${icon('more')}</span></div><div class="kit-actions"><b>${booking.submit}</b><span>${booking.cancel}</span></div></div></div>`;
};

/** Each app as it looks with Aion on. Pictures: nothing in them is read out or pressed. */
export const SCENES: Record<AppId, (schemes: readonly Theme[]) => string> = { vscode, obsidian, terminal, openvsx, t3code, ovis, css };
