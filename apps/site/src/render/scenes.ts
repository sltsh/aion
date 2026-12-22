import { obsidianColors } from '@sltsh/aion-obsidian/colors';
import { CONTENT } from '../content.js';
import type { AppId } from '../content.js';
import type { Theme } from '../theme.js';
import { pictureLines } from './editor.js';
import { escapeAttr, escapeHtml } from './html.js';

const pane = (title: string, body: string): string => `<span class="pane"><span class="pane-title">${title}</span>${body}</span>`;
const ansi = (slot: string): string => `var(--ansi-${slot.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)})`;

// The application itself, captured for the README.
const vscode = (scheme: Theme): string => `<img class="shot" src="/aion-vscode${scheme === 'light' ? '-light' : ''}.webp" width="2000" height="1251" alt="" loading="lazy" decoding="async">`;

const terminal = (): string => pane(CONTENT.scenes.shell, `<span class="pane-terminal">${CONTENT.scenes.session.map((row) =>
  `<span>${row.map(([slot, text]) => `<span style="color:${ansi(slot)}">${escapeHtml(text)}</span>`).join('')}</span>`).join('')}<span><span style="color:${ansi('green')}">${CONTENT.scenes.shell}</span><span style="color:${ansi('brightBlack')}"> $ </span><i class="pane-caret"></i></span></span>`);

const python = (): string => pane(CONTENT.scenes.python, `<span class="pane-code">${pictureLines('python').replaceAll('<div', '<span').replaceAll('</div>', '</span>')}</span>`);

const obsidian = (scheme: Theme): string => {
  const { notes } = CONTENT.scenes;
  return `<span class="pane note" style="${escapeAttr(Object.entries(obsidianColors(scheme)).map(([name, value]) => `${name}:${value}`).join(';'))}">
    <span class="note-files"><b>${notes.vault}</b>${notes.files.map((file, index) => `<span${index ? '' : ' class="is-open"'}>${file}</span>`).join('')}</span>
    <span class="note-page"><b class="note-title">${notes.title}</b>
      <span>${notes.before} <u>${notes.link}</u> ${notes.after} <span class="note-tag">${notes.tag}</span></span>
      <b class="note-heading">${notes.heading}</b>
      <span class="note-task is-done">${notes.done}</span><span class="note-task">${notes.open}</span>
      <span class="note-quote">${notes.quote}</span></span></span>`;
};

/** What each app looks like in one scheme. Pictures only: they sit inside a link. */
export const SCENES: Partial<Record<AppId, (scheme: Theme) => string>> = { vscode, obsidian, terminal, openvsx: python };
