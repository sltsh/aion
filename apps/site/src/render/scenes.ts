import { obsidianColors } from '@sltsh/aion-obsidian/colors';
import { CONTENT } from '../content.js';
import type { AppId } from '../content.js';
import type { Theme } from '../theme.js';
import { colourLines } from './editor.js';
import { escapeAttr, escapeHtml } from './html.js';
import { icon } from './icons.js';

const { scenes } = CONTENT;
const ansi = (slot: string): string => `var(--ansi-${slot.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)})`;
const coloured = ([slot, text]: readonly [string, string]): string => `<span style="color:${ansi(slot)}">${escapeHtml(text)}</span>`;

/** The application itself, captured for the README, cut between its two schemes. */
const vscode = (schemes: readonly Theme[]): string => schemes.map((scheme) =>
  `<div class="shot-half" data-theme="${scheme}"><img class="shot" src="/aion-vscode${scheme === 'light' ? '-light' : ''}.webp" width="2000" height="1251" alt="" loading="lazy" decoding="async"></div>`).join('');

/** Folder colours, headings and marks are what the theme does to a vault. Both sets of values travel along; the page's scheme picks one. */
const obsidian = (schemes: readonly Theme[]): string => schemes.map((scheme) => {
  const { notes } = scenes, colour = obsidianColors(scheme);
  const style = escapeAttr(Object.entries(colour).map(([name, value]) => `${name}:${value}`).join(';'));
  return `<div class="note" data-only="${scheme}" style="${style}"><div class="note-files"><b>${notes.vault}</b>${notes.folders.map(([hue, name, files]) =>
    `<div style="--site-folder:var(--aion-obsidian-folder-${hue});--site-guide:var(--aion-obsidian-folder-${hue}-guide)"><span class="note-folder${files.length ? ' is-open' : ''}">${name}</span>${files.map((file) =>
      `<span class="note-file${file === notes.file ? ' is-active' : ''}">${file}</span>`).join('')}</div>`).join('')}</div>
    <div class="note-page"><b class="note-h1">${notes.title}</b><p>${notes.text}</p><b class="note-h2">${notes.tasks}</b><span class="note-task is-done">${notes.done}</span><span class="note-task">${notes.open}</span><b class="note-h3">${notes.later}</b><p class="note-quote">${notes.quote}</p></div></div>`;
}).join('');

/** Water level over three days, about two highs a day and each a little higher. */
const COLUMNS = 72;
const level = (column: number): number => { const day = column / COLUMNS * 3; return 54 + Math.sin(day * 1.93 * Math.PI * 2 - 1) * (30 + day * 5); };

const terminal = (): string => {
  const { terminal: shell } = scenes;
  return `<div class="shell" data-theme="dark"><div class="shell-tabs"><span>${shell.tab}</span></div><div class="shell-screen">
    <p>${coloured(['green', shell.prompt])}${coloured(['brightBlack', ' $ '])}${coloured(['white', shell.command])}</p>
    <div class="tide">${Array.from({ length: COLUMNS }, (_, column) => `<i style="height:${Math.round(level(column))}%"></i>`).join('')}</div><div class="tide-days">${shell.days.map((day) => `<span>${day}</span>`).join('')}</div>
    ${shell.rows.map((row) => `<p>${row.map(coloured).join('')}</p>`).join('')}<p>${coloured(['green', shell.prompt])}${coloured(['brightBlack', ' $ '])}<i class="shell-caret"></i></p></div></div>`;
};

/** An agent's change waiting for an answer: the part of these editors that VS Code's picture does not show. */
const openvsx = (): string => {
  const { review } = scenes, removed = new Set<number>(review.removed), added = new Set<number>(review.added);
  return `<div class="review"><div class="review-ask">${escapeHtml(review.ask)}</div><div class="review-lines">${colourLines(review.code, 'python').map((line, index) =>
    `<div class="review-line${removed.has(index) ? ' is-removed' : added.has(index) ? ' is-added' : ''}">${line}</div>`).join('')}</div><div class="review-answer"><span>${review.reject}</span><span>${review.accept}</span></div></div>`;
};

const t3code = (): string => {
  const { chat } = scenes;
  return `<div class="chat"><p class="chat-ask">${chat.ask}</p><p class="chat-worked">${chat.worked}</p><p>${chat.answer}</p><div class="chat-files"><span>${chat.files}</span><b class="is-added">${chat.added}</b><b class="is-removed">${chat.removed}</b></div><div class="chat-field"><span>${chat.placeholder}</span><i>${icon('up')}</i></div></div>`;
};

const ovis = (schemes: readonly Theme[]): string => {
  const { phone } = scenes;
  return schemes.map((scheme) => `<div class="phone" data-theme="${scheme}"><div class="phone-screen"><b class="phone-title">${phone.title}</b><p>${phone.text}</p><div class="phone-card"><b>${phone.ask}</b><code>${phone.command}</code>${phone.options.map((option, index) => `<span><i>${index + 1}</i>${option}</span>`).join('')}</div><div class="phone-field">${phone.placeholder}</div></div></div>`).join('');
};

const css = (): string => {
  const { kit } = scenes;
  return `<div class="kit"><div class="kit-head"><b>${kit.title}</b><span class="kit-state">${kit.state}</span></div><div class="kit-tags">${kit.tags.map((tag) => `<span>${tag}</span>`).join('')}</div><div class="kit-field"><span>${kit.field}</span><b>${kit.value}</b></div><div class="kit-row"><span>${kit.alert}</span><i class="kit-toggle"></i></div><div class="kit-actions"><b>${kit.save}</b><span>${kit.cancel}</span></div></div>`;
};

/** What Aion does in each app, and only there. Pictures: nothing in them is read out or pressed. */
export const SCENES: Record<AppId, (schemes: readonly Theme[]) => string> = { vscode, obsidian, terminal, openvsx, t3code, ovis, css };
