import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// Made-up packages and registries: `top` depends on `base`, and `ext` is an editor extension.
// pnpm really packs and publishes here, to a server that lives as long as the test.
const SCRIPT = resolve('scripts/publish.mjs');
let root: string;
let server: Server;
let url: string;
let npm: Record<string, Record<string, Buffer>>;
let vsix: Record<'marketplace' | 'openvsx', Record<string, Buffer>>;
let failing: string | undefined;

const path = (...parts: string[]) => join(root, 'work', ...parts);
const read = (...parts: string[]) => JSON.parse(readFileSync(path(...parts), 'utf8'));
const json = (file: string, value: unknown) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'aion-publish-'));
  npm = {};
  vsix = { marketplace: {}, openvsx: {} };
  failing = undefined;
  server = createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on('data', (chunk: Buffer) => chunks.push(chunk));
    request.on('end', () => {
      const send = (status: number, body: Buffer | object) => {
        response.writeHead(status);
        response.end(Buffer.isBuffer(body) ? body : JSON.stringify(body));
      };
      const target = decodeURIComponent(request.url!);
      const name = Object.keys(npm).concat('@made-up/base', '@made-up/top').find((known) => target.startsWith(`/npm/${known}`));
      if (failing !== undefined && target.includes(failing)) return send(503, {});
      if (name && request.method === 'PUT') {
        const { versions, _attachments } = JSON.parse(Buffer.concat(chunks).toString());
        const [attachment] = Object.values(_attachments) as { data: string }[];
        (npm[name] ??= {})[Object.keys(versions)[0]!] = Buffer.from(attachment!.data, 'base64');
        return send(201, { ok: true });
      }
      if (name && target.endsWith('.tgz')) return send(200, npm[name]![target.slice(`/npm/${name}/`.length, -4)]!);
      if (name && npm[name]) {
        return send(200, { name, versions: Object.fromEntries(Object.keys(npm[name]!).map((version) =>
          [version, { name, version, dist: { tarball: `${url}/npm/${name}/${version}.tgz` } }])) });
      }
      if (target === '/marketplace/extensionquery') {
        const versions = Object.keys(vsix.marketplace).map((version) => ({ version }));
        return send(200, { results: [{ extensions: versions.length > 0 ? [{ versions }] : [] }] });
      }
      const download = /\/(marketplace|openvsx)\/.*?(\d+\.\d+\.\d+)\//.exec(target);
      if (download) return send(200, vsix[download[1] as 'marketplace' | 'openvsx'][download[2]!]!);
      if (target.startsWith('/openvsx/') && Object.keys(vsix.openvsx).length > 0) {
        return send(200, { allVersions: { latest: '', ...Object.fromEntries(Object.keys(vsix.openvsx).map((version) => [version, ''])) } });
      }
      return send(404, {});
    });
  });
  await new Promise<void>((done) => { server.listen(0, '127.0.0.1', done); });
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  for (const name of ['base', 'top', 'ext']) mkdirSync(path('packages', name), { recursive: true });
  const { packageManager } = JSON.parse(readFileSync('package.json', 'utf8'));
  json(path('package.json'), { name: 'fixture', private: true, packageManager });
  // Without `ignore`, pnpm looks up its own version online, which `--offline` forbids on a machine with an empty cache.
  writeFileSync(path('pnpm-workspace.yaml'), "packages:\n  - 'packages/*'\nfetchRetries: 0\npmOnFail: ignore\n");
  writeFileSync(path('.npmrc'), `//127.0.0.1:${(server.address() as AddressInfo).port}/npm/:_authToken=made-up\n`);
  const publishConfig = { access: 'public', registry: `${url}/npm/` };
  json(path('packages/base/package.json'), { name: '@made-up/base', version: '1.0.0', files: ['index.js'], publishConfig });
  json(path('packages/top/package.json'), { name: '@made-up/top', version: '1.0.0', files: ['index.js'], publishConfig,
    dependencies: { '@made-up/base': 'workspace:*' } });
  json(path('packages/ext/package.json'), { name: 'ext', displayName: 'Ext', publisher: 'made-up', private: true, version: '1.0.0', engines: { vscode: '*' } });
  for (const name of ['base', 'top']) writeFileSync(path('packages', name, 'index.js'), `export const from = '${name}';\n`);
  version('1.0.0');
  execFileSync('pnpm', ['install', '--offline'], { cwd: path(), stdio: 'ignore' });
}, 120_000);

afterEach(async () => {
  await new Promise((done) => { server.close(done); server.closeAllConnections(); });
  rmSync(root, { recursive: true, force: true });
});

function buildVsix(number: string, theme: string): Buffer {
  const directory = mkdtempSync(join(root, 'vsix-'));
  mkdirSync(join(directory, 'extension'));
  json(join(directory, 'extension/package.json'), { name: 'ext', version: number });
  writeFileSync(join(directory, 'extension/theme.json'), theme);
  writeFileSync(join(directory, 'extension.vsixmanifest'), `<Identity Language="en-US" Id="ext" Version="${number}" Publisher="made-up"/>`);
  execFileSync('zip', ['-qr', 'out.vsix', '.'], { cwd: directory });
  return readFileSync(join(directory, 'out.vsix'));
}

function version(number: string, theme = 'dark') {
  for (const name of ['base', 'top', 'ext']) json(path('packages', name, 'package.json'), { ...read('packages', name, 'package.json'), version: number });
  writeFileSync(path('packages/ext', `ext-${number}.vsix`), buildVsix(number, theme));
}

const change = (name: string) => writeFileSync(path('packages', name, 'index.js'), `export const from = 'new ${name}';\n`);

// Asynchronous, because the registries answer from this process.
const run = (...args: string[]) => new Promise<{ status: number; output: string }>((done) => {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(GITHUB_|ACTIONS_|npm_)/.test(key)));
  execFile(process.execPath, [SCRIPT, ...args], {
    cwd: path(), encoding: 'utf8',
    env: { ...env, AION_MARKETPLACE_URL: `${url}/marketplace`, AION_OPEN_VSX_URL: `${url}/openvsx`, GITHUB_OUTPUT: path('output') },
  }, (error, stdout, stderr) => done({ status: error ? Number(error.code) : 0, output: stdout + stderr }));
});

async function plan(...args: string[]) {
  const result = await run('plan', '--out', 'plan.json', ...args);
  expect(result.status, result.output).toBe(0);
  return result.output;
}

async function publish() {
  const output = await plan();
  const result = await run('npm', '--plan', 'plan.json');
  // The steps that publish the extension take the same VSIX to both registries.
  for (const row of read('plan.json') as { registry: string; version: string; publish: boolean }[]) {
    const registry = { 'Visual Studio Marketplace': 'marketplace', 'Open VSX': 'openvsx' }[row.registry] as keyof typeof vsix | undefined;
    if (registry && row.publish) vsix[registry][row.version] = readFileSync(path('packages/ext', `ext-${row.version}.vsix`));
  }
  return { ...result, output: output + result.output };
}

const versions = (name: string) => Object.keys(npm[name] ?? {});
function publishedDependency(name: string, number: string): string {
  const archive = join(root, 'published.tgz');
  writeFileSync(archive, npm[name]![number]!);
  return JSON.parse(execFileSync('tar', ['-xzOf', archive, 'package/package.json'], { encoding: 'utf8' })).dependencies['@made-up/base'];
}

describe('publishing', { timeout: 120_000 }, () => {
  it('publishes everything once, and nothing when only the version moved', async () => {
    expect((await publish()).output).toContain('publish  npm: @made-up/top 1.0.0, nothing is published yet');
    expect(publishedDependency('@made-up/top', '1.0.0')).toBe('1.0.0');

    version('1.1.0');
    const { output } = await publish();
    for (const name of ['npm: @made-up/base', 'npm: @made-up/top', 'Visual Studio Marketplace: Ext', 'Open VSX: Ext']) {
      expect(output).toContain(`skip     ${name} 1.1.0, the files are the same as in 1.0.0`);
    }
    expect(readFileSync(path('output'), 'utf8')).toMatch(/marketplace=false\nopenvsx=false\n$/);
    expect([versions('@made-up/base'), versions('@made-up/top')]).toEqual([['1.0.0'], ['1.0.0']]);
  });

  it('points a changed package at the version of its skipped dependency that exists', async () => {
    await publish();
    version('1.1.0');
    change('top');
    await publish();
    version('1.2.0');
    change('ext');
    const { output } = await publish();
    expect(versions('@made-up/base')).toEqual(['1.0.0']);
    expect(versions('@made-up/top')).toEqual(['1.0.0', '1.1.0']);
    expect(publishedDependency('@made-up/top', '1.1.0')).toBe('1.0.0');
    expect(output).toContain('skip     npm: @made-up/top 1.2.0, the files are the same as in 1.1.0');
    expect(read('packages/base/package.json').version).toBe('1.2.0');
  });

  it('publishes a package again when its dependency changed', async () => {
    await publish();
    version('1.1.0');
    change('base');
    const { output } = await publish();
    expect(output).toContain('npm: @made-up/base 1.1.0, changed since 1.0.0: package/index.js');
    expect(output).toContain('npm: @made-up/top 1.1.0, changed since 1.0.0: package/package.json');
    expect(publishedDependency('@made-up/top', '1.1.0')).toBe('1.1.0');
  });

  it('finishes a release that stopped halfway', async () => {
    await publish();
    version('1.1.0', 'darker');
    change('base');
    await plan();
    failing = '@made-up/top';
    expect((await run('npm', '--plan', 'plan.json')).status).not.toBe(0);
    vsix.openvsx['1.1.0'] = readFileSync(path('packages/ext/ext-1.1.0.vsix'));
    expect([versions('@made-up/base'), versions('@made-up/top')]).toEqual([['1.0.0', '1.1.0'], ['1.0.0']]);

    failing = undefined;
    const { output } = await publish();
    expect(output).toContain('skip     npm: @made-up/base 1.1.0, 1.1.0 is already published');
    expect(output).toContain('publish  Visual Studio Marketplace: Ext 1.1.0, changed since 1.0.0: extension/theme.json');
    expect(output).toContain('skip     Open VSX: Ext 1.1.0, 1.1.0 is already published');
    expect(publishedDependency('@made-up/top', '1.1.0')).toBe('1.1.0');
  });

  it('publishes nothing in a dry run, and can decide for a version before the bump', async () => {
    await publish();
    change('top');
    expect(await plan('--as', '1.1.0')).toContain('publish  npm: @made-up/top 1.1.0, changed since 1.0.0');
    const dry = await run('npm', '--plan', 'plan.json', '--dry-run');
    expect(dry.status, dry.output).toBe(0);
    expect(versions('@made-up/top')).toEqual(['1.0.0']);
  });

  it('leaves a registry alone when it already has a newer version', async () => {
    version('2.0.0');
    await publish();
    version('1.5.0');
    change('base');
    expect((await publish()).output).toContain('skip     npm: @made-up/base 1.5.0, 2.0.0 is newer and already published');
    expect(versions('@made-up/base')).toEqual(['2.0.0']);
  });

  it('stops when a registry fails instead of guessing', async () => {
    failing = 'extensionquery';
    const result = await run('plan', '--out', 'plan.json');
    expect(result.status).not.toBe(0);
    expect(result.output).toContain('answered 503');
  });
});
