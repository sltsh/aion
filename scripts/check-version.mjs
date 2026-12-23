import { readFileSync, readdirSync } from 'node:fs';

const tag = process.argv[2];
const version = tag?.replace(/^v/, '');

if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
  console.error(`expected a tag of the form 1.2.3, got ${tag ?? '(nothing)'}`);
  process.exit(1);
}

const manifests = readdirSync('packages', { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => `packages/${entry.name}/package.json`);

const wrong = manifests
  .map((path) => ({ path, ...JSON.parse(readFileSync(path, 'utf8')) }))
  .filter((manifest) => manifest.version !== version);

for (const manifest of wrong) {
  console.error(`${manifest.path} is ${manifest.version}, the tag says ${version}`);
}

const obsidian = JSON.parse(readFileSync('manifest.json', 'utf8'));
if (obsidian.version !== version) {
  console.error(`Obsidian manifest is ${obsidian.version}, the tag says ${version}`);
}

// Any other range can resolve to an older release from the registry. pnpm publishes
// `workspace:*` as the exact version.
const unlinked = manifests.flatMap((path) =>
  Object.entries(JSON.parse(readFileSync(path, 'utf8')).dependencies ?? {})
    .filter(([name, range]) => name.startsWith('@sltsh/aion-') && range !== 'workspace:*')
    .map(([name]) => ({ path, name })));
for (const { path, name } of unlinked) console.error(`${path} must depend on ${name} as workspace:*`);

if (wrong.length > 0 || unlinked.length > 0 || obsidian.version !== version) process.exit(1);
console.log(`${manifests.length} packages are at ${version}`);
