import { ANSI_ORDER } from '@sltsh/aion-tokens';
import type { AnsiSlot, ColourScheme } from '@sltsh/aion-tokens';
import { SCHEME_NAME, terminalColours } from './colours.js';

export interface Scheme {
  readonly name: string;
  readonly background: string;
  readonly foreground: string;
  readonly cursorColor: string;
  readonly selectionBackground: string;
  readonly black: string;
  readonly red: string;
  readonly green: string;
  readonly yellow: string;
  readonly blue: string;
  readonly purple: string;
  readonly cyan: string;
  readonly white: string;
  readonly brightBlack: string;
  readonly brightRed: string;
  readonly brightGreen: string;
  readonly brightYellow: string;
  readonly brightBlue: string;
  readonly brightPurple: string;
  readonly brightCyan: string;
  readonly brightWhite: string;
}

// Windows Terminal calls the magenta slots "purple". Everything else keeps its own name.
const slotName = (slot: AnsiSlot): keyof Scheme =>
  slot === 'magenta' ? 'purple' : slot === 'brightMagenta' ? 'brightPurple' : slot;

export const scheme = (which: ColourScheme = 'dark'): Scheme => {
  const { background, foreground, cursor, selection, slots } = terminalColours(which);
  return {
    name: SCHEME_NAME[which],
    background,
    foreground,
    cursorColor: cursor,
    selectionBackground: selection,
    ...Object.fromEntries(ANSI_ORDER.map((slot) => [slotName(slot), slots[slot]])) as Pick<Scheme, 'black'>,
  } as Scheme;
};

const schemes = (): Scheme[] => [scheme('dark'), scheme('light')];

export const fragment = () => ({
  $schema: 'https://aka.ms/terminal-profiles-schema',
  schemes: schemes(),
});

export const settingsSnippet = () => ({ schemes: schemes() });
