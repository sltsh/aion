import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { json } from './port.js';
import { MANIFEST_PATH, PORTS, manifest } from './ports.js';

const write = (path: string, content: string): void => {
  const target = fileURLToPath(new URL(`../../../${path}`, import.meta.url));
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
  console.log(path);
};

for (const { path, render } of PORTS.flatMap((port) => port.files)) write(path, render());
write(MANIFEST_PATH, json(manifest()));
