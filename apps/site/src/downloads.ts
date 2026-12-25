import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

interface PortFile {
  readonly path: string;
  readonly download?: string;
  readonly formerly?: string;
  readonly schemes: readonly ('dark' | 'light')[];
}
export interface Port { readonly id: string; readonly name: string; readonly guide: string; readonly files: readonly PortFile[] }

/** Every app with a theme file, as `packages/terminal` lists them. Read when the page is built, never in the browser. */
export const PORTS = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../../packages/terminal/ports.json'), 'utf8')) as readonly Port[];

/** Site path to the generated file it serves, relative to the repository root. */
export const DOWNLOADS: Readonly<Record<string, string>> = Object.fromEntries(PORTS.flatMap((port) => port.files).flatMap(
  ({ path, download, formerly }) => [download, formerly].filter((name) => name !== undefined).map((name) => [`downloads/${name}`, path])));
