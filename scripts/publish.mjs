import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

// Every package carries the project's version, and a registry gets a package only when the files
// it ships differ from the last version published there.
const USAGE = `usage: node scripts/publish.mjs plan [--as X.Y.Z] [--out plan.json]
       node scripts/publish.mjs npm --plan plan.json [--dry-run]

plan   compare each package with its registries and say what would be published; publishes nothing
       --as   decide as if this were the version, to try it before a release
npm    publish the npm packages the plan names`;

const MARKETPLACE = process.env.AION_MARKETPLACE_URL ?? 'https://marketplace.visualstudio.com/_apis/public/gallery';
const OPEN_VSX = process.env.AION_OPEN_VSX_URL ?? 'https://open-vsx.org/api';

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const numeric = (a, b) => a.localeCompare(b, 'en', { numeric: true });
const newest = (versions) => versions.filter((version) => /^\d+\.\d+\.\d+$/.test(version)).sort(numeric).at(-1);

function stop(message) {
  console.error(message);
  process.exit(1);
}

// Anything but "this does not exist" stops the run: guessing on a failing registry would publish
// a package that did not change, or skip one that did.
async function request(url, options) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000), ...options });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response;
}

async function npmVersions(registry, name) {
  const found = await (await request(`${registry.replace(/\/$/, '')}/${name.replace('/', '%2F')}`))?.json();
  return Object.fromEntries(Object.entries(found?.versions ?? {}).map(([version, { dist }]) => [version, dist.tarball]));
}

async function marketplaceVersions({ publisher, name }) {
  const response = await request(`${MARKETPLACE}/extensionquery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json;api-version=7.2-preview.1' },
    // Filter 7 is the full extension name, and flag 1 asks for every version.
    body: JSON.stringify({ filters: [{ criteria: [{ filterType: 7, value: `${publisher}.${name}` }] }], flags: 1 }),
  });
  if (response === null) throw new Error('the Marketplace query was not found');
  const versions = (await response.json()).results?.[0]?.extensions?.[0]?.versions ?? [];
  return Object.fromEntries(versions.map(({ version }) =>
    [version, `${MARKETPLACE}/publishers/${publisher}/vsextensions/${name}/${version}/vspackage`]));
}

async function openVsxVersions({ publisher, name }) {
  const found = await (await request(`${OPEN_VSX}/${publisher}/${name}`))?.json();
  return Object.fromEntries(Object.keys(found?.allVersions ?? {}).map((version) =>
    [version, `${OPEN_VSX}/${publisher}/${name}/${version}/file/${publisher}.${name}-${version}.vsix`]));
}

function within(directory, action) {
  const path = mkdtempSync(join(tmpdir(), `aion-${directory}-`));
  try { return action(path); } finally { rmSync(path, { recursive: true, force: true }); }
}

// A package as the files a user gets: each path with its content, and the version left out.
function contents(archive) {
  return within('contents', (directory) => {
    if (archive.endsWith('.vsix')) execFileSync('unzip', ['-q', archive, '-d', directory]);
    else execFileSync('tar', ['-xzf', archive, '-C', directory]);
    const files = {};
    for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const file = join(entry.parentPath, entry.name);
      const path = relative(directory, file);
      if (path === 'package/package.json' || path === 'extension/package.json') {
        const { version, ...manifest } = readJson(file);
        files[path] = manifest;
      } else if (path === 'extension.vsixmanifest') {
        files[path] = readFileSync(file, 'utf8').replace(/(<Identity\b[^>]*\sVersion=")[^"]*/, '$1');
      } else {
        files[path] = createHash('sha256').update(readFileSync(file)).digest('hex');
      }
    }
    return files;
  });
}

async function published(url, extension) {
  const response = await request(url);
  if (response === null) throw new Error(`${url} is listed but not there`);
  const bytes = Buffer.from(await response.arrayBuffer());
  return within('published', (directory) => {
    const archive = join(directory, `published${extension}`);
    writeFileSync(archive, bytes);
    return contents(archive);
  });
}

const changedFiles = (before, after) => [...new Set([...Object.keys(before), ...Object.keys(after)])]
  .filter((path) => !isDeepStrictEqual(before[path], after[path])).sort();

// `live` is the version users get from this registry once the release is done.
async function decide({ version, versions, extension, pack }) {
  if (version in versions) return { publish: false, live: version, reason: `${version} is already published` };
  const last = newest(Object.keys(versions));
  if (last === undefined) return { publish: true, live: version, reason: 'nothing is published yet' };
  // Publishing an older version now would move `latest` backwards.
  if (numeric(last, version) > 0) return { publish: false, live: last, reason: `${last} is newer and already published` };
  const changed = changedFiles(await published(versions[last], extension), pack());
  if (changed.length === 0) return { publish: false, live: last, unchanged: true, reason: `the files are the same as in ${last}` };
  const named = changed.slice(0, 3).join(', ') + (changed.length > 3 ? ` and ${changed.length - 3} more` : '');
  return { publish: true, live: version, reason: `changed since ${last}: ${named}` };
}

function workspace() {
  return readdirSync('packages', { withFileTypes: true }).filter((entry) => entry.isDirectory())
    .map((entry) => ({ directory: `packages/${entry.name}`, manifest: readJson(`packages/${entry.name}/package.json`) }))
    .sort((a, b) => a.directory.localeCompare(b.directory));
}

function npmPackages(packages) {
  const open = packages.filter(({ manifest }) => !manifest.private);
  const names = new Set(open.map(({ manifest }) => manifest.name));
  const own = ({ manifest }) => Object.keys(manifest.dependencies ?? {}).filter((name) => names.has(name));
  const ordered = [];
  while (ordered.length < open.length) {
    const next = open.find((entry) => !ordered.includes(entry)
      && own(entry).every((name) => ordered.some(({ manifest }) => manifest.name === name)));
    if (!next) throw new Error('the npm packages depend on each other in a circle');
    ordered.push(next);
  }
  return ordered.map((entry) => ({ ...entry, own: own(entry) }));
}

// pnpm writes `workspace:*` as the version in the dependency's own package.json. A skipped
// dependency still carries the project's version there, which its registry never got, so the
// version users can install stands in while pnpm packs or publishes.
function withLiveDependencies({ own }, live, packages, action) {
  const files = own.map((name) => `${packages.find(({ manifest }) => manifest.name === name).directory}/package.json`);
  const originals = files.map((path) => readFileSync(path, 'utf8'));
  try {
    own.forEach((name, i) => writeFileSync(files[i], `${JSON.stringify({ ...JSON.parse(originals[i]), version: live[name] }, null, 2)}\n`));
    return action();
  } finally {
    files.forEach((path, i) => writeFileSync(path, originals[i]));
  }
}

const pnpm = (params) => {
  const result = spawnSync('pnpm', params, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  if (result.status !== 0) throw new Error(`pnpm ${params.join(' ')} failed\n${result.stdout}`);
  return result.stdout;
};

async function plan(as) {
  const packages = workspace();
  const rows = [];
  const live = {};
  for (const entry of npmPackages(packages)) {
    const { name, version, publishConfig } = entry.manifest;
    const decision = await decide({
      version: as ?? version,
      versions: await npmVersions(publishConfig?.registry ?? 'https://registry.npmjs.org/', name),
      extension: '.tgz',
      pack: () => within('packed', (directory) => withLiveDependencies(entry, live, packages, () => {
        pnpm(['--filter', `./${entry.directory}`, 'pack', '--pack-destination', directory]);
        return contents(join(directory, readdirSync(directory)[0]));
      })),
    });
    live[name] = decision.live;
    rows.push({ registry: 'npm', name, directory: entry.directory, version: as ?? version,
      dependencies: Object.fromEntries(entry.own.map((dependency) => [dependency, live[dependency]])), ...decision });
  }
  for (const { directory, manifest } of packages.filter((entry) => entry.manifest.engines?.vscode)) {
    const archive = join(directory, `${manifest.name}-${manifest.version}.vsix`);
    if (!existsSync(archive)) throw new Error(`${archive} is missing; run pnpm --filter ./${directory} run package first`);
    for (const [registry, versionsOf] of [['Visual Studio Marketplace', marketplaceVersions], ['Open VSX', openVsxVersions]]) {
      rows.push({ registry, name: manifest.displayName ?? manifest.name, directory, version: as ?? manifest.version,
        ...await decide({ version: as ?? manifest.version, versions: await versionsOf(manifest), extension: '.vsix', pack: () => contents(archive) }) });
    }
  }
  return rows;
}

const sentence = ({ registry, name, version, publish, reason }) =>
  `${publish ? 'publish' : 'skip   '}  ${registry}: ${name} ${version}, ${reason}`;

function publishNpm(rows, dryRun) {
  const packages = workspace();
  const byName = Object.fromEntries(npmPackages(packages).map((entry) => [entry.manifest.name, entry]));
  for (const row of rows.filter(({ registry }) => registry === 'npm')) {
    console.log(sentence(row));
    if (!row.publish) continue;
    withLiveDependencies(byName[row.name], row.dependencies, packages, () => console.log(pnpm(
      ['--filter', `./${row.directory}`, 'publish', ...(dryRun ? ['--dry-run'] : []), '--tag', 'latest', '--no-git-checks'])));
  }
}

const [command, ...options] = process.argv.slice(2);
const option = (name) => {
  const index = options.indexOf(name);
  return index === -1 ? undefined : options[index + 1] ?? stop(USAGE);
};

try {
  if (command === 'plan') {
    const as = option('--as');
    if (as !== undefined && !/^\d+\.\d+\.\d+$/.test(as)) stop(USAGE);
    const rows = await plan(as);
    const lines = rows.map(sentence);
    console.log(lines.join('\n'));
    const out = option('--out');
    if (out) writeFileSync(out, `${JSON.stringify(rows, null, 2)}\n`);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Publishing\n\n${lines.map((line) => `- ${line}`).join('\n')}\n`);
    if (process.env.GITHUB_OUTPUT) {
      const wanted = (registry) => rows.some((row) => row.registry === registry && row.publish);
      appendFileSync(process.env.GITHUB_OUTPUT, `marketplace=${wanted('Visual Studio Marketplace')}\nopenvsx=${wanted('Open VSX')}\n`);
    }
  } else if (command === 'npm' && option('--plan')) {
    publishNpm(readJson(option('--plan')), options.includes('--dry-run'));
  } else {
    stop(USAGE);
  }
} catch (error) {
  stop(`publishing stopped: ${error.message}`);
}
