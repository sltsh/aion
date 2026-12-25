import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PORTS } from './ports.js';

// The release attaches every download under the name the site gives it.
const root = new URL('../../../', import.meta.url);
const release = new URL('packages/terminal/dist/release/', root);
rmSync(release, { recursive: true, force: true });
mkdirSync(release, { recursive: true });
for (const { path, download } of PORTS.flatMap((port) => port.files)) {
  if (download) copyFileSync(fileURLToPath(new URL(path, root)), fileURLToPath(new URL(download, release)));
}
