import { CONTRAST_FLOOR, NON_TEXT_FLOOR } from '@sltsh/aion-tokens';
import type { ColourScheme } from '@sltsh/aion-tokens';

/** A colour and the surface it lands on, as the port writes them. */
export interface Pair {
  readonly name: string;
  readonly foreground: string;
  readonly background: string;
  readonly floor: number;
}

export interface PortFile {
  /** Where the build writes it, from the repository root. */
  readonly path: string;
  /** Its name on the site and on a GitHub release. */
  readonly download?: string;
  /** An earlier name the site still serves, because published pages link to it. */
  readonly formerly?: string;
  /** What a project imports, for a file that ships in an npm package. */
  readonly npm?: string;
  readonly schemes: readonly ColourScheme[];
  readonly format: 'json' | 'toml' | 'yaml' | 'plist' | 'conf';
  readonly render: () => string;
}

/**
 * One app Aion ships a theme file for. The build, the tests, the site, the release and the
 * tables in the documents all read `PORTS`, so an entry there is the whole registration.
 */
export interface Port {
  readonly id: string;
  readonly name: string;
  /** The heading in this package's README that says how to install it, where that is not the name. */
  readonly guide?: string;
  /** The app and version that has loaded the file, for the tables in the documents. */
  readonly checked: string;
  readonly pairs: (scheme: ColourScheme) => readonly Pair[];
  readonly files: readonly PortFile[];
}

export const json = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;

const on = (floor: number) => (
  colours: Readonly<Record<string, string>>, foregrounds: readonly string[], backgrounds: readonly string[],
): Pair[] => foregrounds.flatMap((foreground) => backgrounds.map((background) => {
  const pair = { foreground: colours[foreground], background: colours[background] };
  if (!pair.foreground || !pair.background) throw new Error(`no colour for ${foreground} on ${background}`);
  return { name: `${foreground} on ${background}`, foreground: pair.foreground, background: pair.background, floor };
}));

/** Every named foreground on every named background, both keys of one colour map. */
export const text = on(CONTRAST_FLOOR);
export const edge = on(NON_TEXT_FLOOR);
