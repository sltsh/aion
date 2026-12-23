import { buildPalette, contrastEmitted, lightPalette } from '@sltsh/aion-tokens';
import { SHOWN_ROLES } from './roles.js';
import type { ShownRole } from './roles.js';
import type { Theme } from './theme.js';

export type Scheme = Theme;

/** What the intro prints on its slats: each syntax colour's contrast on the editor. */
export interface SchemeMeasures { readonly syntax: readonly { role: ShownRole; ratio: number }[] }

const palettes = { dark: buildPalette(), light: lightPalette };

export const measures = (scheme: Scheme): SchemeMeasures => {
  const palette = palettes[scheme];
  return { syntax: SHOWN_ROLES.map((role) => ({ role, ratio: contrastEmitted(role === 'comment' ? palette.comment : palette.syntax[role], palette.neutral.editor) })) };
};

/** The intro is dark in both schemes, so the page ships no light figures. */
export const measureIsland = (): string =>
  `<script type="application/json" id="aion-measures">${JSON.stringify(measures('dark'))}</script>`;
