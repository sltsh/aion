import { writeFileSync } from 'node:fs';
import { hex, hexAlpha } from './oklch.js';
import { isOklch, isOverlay } from './flatten.js';
import { buildPalette, lightPalette } from './preview.js';

// The last step of the build: both editor palettes as the hex a renderer gets.
const emitted = (_key: string, value: unknown): unknown => {
  if (isOklch(value)) return hex(value);
  if (isOverlay(value)) return hexAlpha(value.color, value.alpha);
  return value;
};

writeFileSync(
  new URL('../palette.json', import.meta.url),
  `${JSON.stringify({ dark: buildPalette(), light: lightPalette }, emitted, 2)}\n`,
);
