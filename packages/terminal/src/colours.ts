import { ANSI_ORDER, buildSchemePalette, hex } from '@sltsh/aion-tokens';
import type { AnsiSlot, ColourScheme } from '@sltsh/aion-tokens';
import { edge, text } from './port.js';
import type { Pair } from './port.js';

export const SCHEME_NAME: Record<ColourScheme, string> = { dark: 'Aion', light: 'Aion Light' };

export interface TerminalColours {
  readonly background: string;
  readonly foreground: string;
  readonly cursor: string;
  readonly cursorText: string;
  readonly selection: string;
  /** For a terminal that repaints selected text instead of keeping its colour. */
  readonly selectionText: string;
  readonly slots: Record<AnsiSlot, string>;
}

/** What every standalone terminal gets, whatever its file format calls the parts. */
export const terminalColours = (scheme: ColourScheme): TerminalColours => {
  const { neutral, ansi, cursor, terminalSelection } = buildSchemePalette(scheme);
  return {
    // A standalone terminal takes the editor value, one step from the VS Code panel.
    background: hex(neutral.editor),
    foreground: hex(neutral.textSecondary),
    cursor: hex(cursor),
    // The Light caret is a mid gold: the page reads 3.7:1 on it and only slot 0 clears 4.5.
    cursorText: hex(ansi.black),
    selection: hex(terminalSelection),
    selectionText: hex(neutral.textPrimary),
    slots: Object.fromEntries(ANSI_ORDER.map((slot) => [slot, hex(ansi[slot])])) as Record<AnsiSlot, string>,
  };
};

const TEXT_SLOTS = ANSI_ORDER.filter((slot) => slot !== 'black');

export const terminalPairs = (scheme: ColourScheme): Pair[] => {
  const { slots, ...parts } = terminalColours(scheme);
  const colours = { ...slots, ...parts };
  return [
    ...text(colours, ['foreground', ...TEXT_SLOTS], ['background', 'selection']),
    ...text(colours, ['selectionText'], ['selection']),
    ...text(colours, ['cursorText'], ['cursor']),
    ...edge(colours, ['cursor'], ['background']),
    // Dark slot 0 is a background and carries the two whites. Light slot 0 is text.
    ...scheme === 'dark'
      ? text(colours, ['white', 'brightWhite'], ['black'])
      : text(colours, ['black'], ['background', 'selection']),
  ];
};
