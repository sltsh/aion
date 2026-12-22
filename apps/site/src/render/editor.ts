import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildPalette } from '@sltsh/aion-tokens';
import { icons } from '@sltsh/aion-lab/render/icons';
import { variables } from '@sltsh/aion-lab/variables';
import { CONTENT } from '../content.js';
import { createHighlighter } from '../editor/highlight.js';
import type { Coloured, Rules } from '../editor/highlight.js';
import { lineMarkup } from '../editor/lines.js';
import { LANGUAGES, SAMPLES } from '../editor/samples.js';
import type { Language } from '../editor/samples.js';
import { SHOWN_ROLES } from '../roles.js';
import type { Mode } from './shell.js';

// The file the extension ships, so the page colours code by the rules VS Code uses.
const theme = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../../../packages/vscode/themes/aion.json'), 'utf8')) as { colors: Record<string, string>; tokenColors: Rules['tokenColors'] };
const dark = variables(buildPalette());
export const RULES: Rules = {
  tokenColors: theme.tokenColors, foreground: theme.colors['editor.foreground']!, background: theme.colors['editor.background']!,
  roles: Object.fromEntries(SHOWN_ROLES.map((role) => [dark[`--s-${role}`]!.toLowerCase(), role])),
};
const highlighter = await createHighlighter(RULES);
await Promise.all([highlighter.load('typescript'), highlighter.load('python')]);

export const OPENING: Coloured = highlighter.colour(SAMPLES.typescript!, 'typescript');

/** A sample without its first line, which is addressed to the live editor. */
export const pictureLines = (language: 'typescript' | 'python'): string =>
  highlighter.colour(SAMPLES[language]!.split('\n').slice(1).join('\n'), language).lines.map(lineMarkup).join('');

export const rulesIsland = (): string => `<script type="application/json" id="aion-rules">${JSON.stringify(RULES).replace(/</g, '\\u003c')}</script>`;

// Inert until the client makes the editor live: disabled controls, or hidden where they would promise something.
export function renderEditor(mode: Mode): string {
  const live = mode === 'live', { editor } = CONTENT, first: Language = 'typescript';
  const files = (Object.keys(SAMPLES) as Language[]).map((language) => {
    const on = language === first, name = `${editor.file}.${LANGUAGES[language].ext}`;
    return live ? `<button type="button" class="code-file" data-file="${language}" aria-pressed="${on}"${on ? ' data-on' : ''} disabled>${name}</button>`
      : `<span class="code-file" data-file="${language}"${on ? ' data-on' : ''}>${name}</span>`;
  }).join('');
  const language = live
    ? `<label class="code-language"><span class="visually-hidden">${editor.language}</span><select data-language autocomplete="off" disabled>${Object.entries(LANGUAGES).map(([id, { label }]) => `<option value="${id}">${label}</option>`).join('')}</select>${icons.caretDown}</label>`
    : `<span class="code-language"><span data-language-name>${LANGUAGES[first].label}</span>${icons.caretDown}</span>`;
  return `<div class="hero-editor"><div class="code-window">
    <div class="code-activity" aria-hidden="true">${(['files', 'search', 'branch', 'debug', 'blocks'] as const).map((name) => `<span>${icons[name]}</span>`).join('')}</div>
    <div class="code-files"${live ? ` role="group" aria-label="${editor.files}"` : ''}><b>${editor.project}</b>${files}</div>
    <div class="code-tabs"><span class="code-tab" data-tab>${editor.file}.${LANGUAGES[first].ext}</span>${live
      ? `<button type="button" class="code-own" data-own hidden>${editor.own}</button>` : `<span class="code-own" data-own hidden>${editor.own}</span>`}</div>
    <div class="code-view" data-code><div class="code-lines">${OPENING.lines.map(lineMarkup).join('')}</div></div>
    <div class="code-status"><span class="code-branch" aria-hidden="true">${icons.branch} ${editor.branch}</span><span>${editor.privacy}</span>${language}</div>
  </div></div>`;
}
