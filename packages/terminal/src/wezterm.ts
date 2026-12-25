import { ANSI_ORDER, buildSchemePalette, hex } from '@sltsh/aion-tokens';
import type { ColourScheme } from '@sltsh/aion-tokens';
import { SCHEME_NAME, terminalColours } from './colours.js';

export const weztermScheme = (scheme: ColourScheme): string => {
  const { background, foreground, cursor, cursorText, selection, slots } = terminalColours(scheme);
  const { neutral } = buildSchemePalette(scheme);
  const row = (from: number): string => ANSI_ORDER.slice(from, from + 8).map((slot) => `  "${slots[slot]}",`).join('\n');
  return `# ${SCHEME_NAME[scheme]} for WezTerm. Generated from the Aion tokens; do not edit.

[metadata]
name = "${SCHEME_NAME[scheme]}"
author = "SLT"
origin_url = "https://github.com/sltsh/aion"

[colors]
background = "${background}"
foreground = "${foreground}"
cursor_bg = "${cursor}"
cursor_border = "${cursor}"
cursor_fg = "${cursorText}"
selection_bg = "${selection}"
# Selected text keeps its colour.
selection_fg = "none"
scrollbar_thumb = "${hex(neutral.hairline)}"
split = "${hex(neutral.divider)}"
ansi = [
${row(0)}
]
brights = [
${row(8)}
]
`;
};
