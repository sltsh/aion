import { createHighlighterCore } from 'shiki/core';
import type { ThemeRegistrationRaw } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import type { ShownRole } from '../roles.js';
import { escapeHtml } from '../render/html.js';
import type { RoleCounts } from './lines.js';
import type { Language } from './samples.js';

// One import per grammar, so a visitor downloads only the language they show.
const GRAMMARS = {
  typescript: () => import('@shikijs/langs/typescript'), tsx: () => import('@shikijs/langs/tsx'), python: () => import('@shikijs/langs/python'), rust: () => import('@shikijs/langs/rust'),
  go: () => import('@shikijs/langs/go'), java: () => import('@shikijs/langs/java'), csharp: () => import('@shikijs/langs/csharp'), cpp: () => import('@shikijs/langs/cpp'), php: () => import('@shikijs/langs/php'),
  ruby: () => import('@shikijs/langs/ruby'), css: () => import('@shikijs/langs/css'), html: () => import('@shikijs/langs/html'), sql: () => import('@shikijs/langs/sql'), shellscript: () => import('@shikijs/langs/shellscript'),
  json: () => import('@shikijs/langs/json'), yaml: () => import('@shikijs/langs/yaml'),
} satisfies Record<Language, unknown>;

/** The published theme file's own rules, and the role each of its colours belongs to. */
export interface Rules {
  readonly tokenColors: ThemeRegistrationRaw['settings'];
  readonly foreground: string;
  readonly background: string;
  readonly roles: Readonly<Record<string, ShownRole>>;
}
export interface Coloured { readonly lines: readonly string[]; readonly counts: RoleCounts }
export interface Highlighter {
  has(language: Language): boolean;
  load(language: Language): Promise<void>;
  colour(code: string, language: Language): Coloured;
}

/** Longer code keeps its text; only the first part is coloured, so typing stays quick. */
export const COLOURED_LIMIT = 24_000;

export async function createHighlighter(rules: Rules): Promise<Highlighter> {
  const core = await createHighlighterCore({
    engine: createJavaScriptRegexEngine({ forgiving: true }), langs: [],
    themes: [{ name: 'aion', type: 'dark', colors: { 'editor.foreground': rules.foreground, 'editor.background': rules.background }, settings: rules.tokenColors }],
  });
  const loaded = new Set<Language>();
  return {
    has: (language) => loaded.has(language),
    async load(language) {
      if (loaded.has(language)) return;
      await core.loadLanguage(GRAMMARS[language]());
      loaded.add(language);
    },
    colour(code, language) {
      const cut = code.length > COLOURED_LIMIT ? code.lastIndexOf('\n', COLOURED_LIMIT) + 1 || COLOURED_LIMIT : code.length;
      const counts: Partial<Record<ShownRole, number>> = {};
      const lines = core.codeToTokensBase(code.slice(0, cut), { lang: language, theme: 'aion' }).map((tokens) => tokens.map(({ content, color }) => {
        const role = rules.roles[(color ?? '').toLowerCase()];
        if (!role) return escapeHtml(content);
        counts[role] = (counts[role] ?? 0) + content.replace(/\s/g, '').length;
        // A role name, not a value, so both schemes read the same markup.
        return `<span class="t-${role}">${escapeHtml(content)}</span>`;
      }).join(''));
      if (cut === code.length) return { lines, counts };
      const rest = code.slice(cut).split('\n').map(escapeHtml);
      return { lines: code[cut - 1] === '\n' ? [...lines.slice(0, -1), ...rest] : [...lines.slice(0, -1), (lines.at(-1) ?? '') + rest[0]!, ...rest.slice(1)], counts };
    },
  };
}
