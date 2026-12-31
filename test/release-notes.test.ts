import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const CHANGELOG = `# Changelog

## 0.4.0

### Added

- A fourth version.

## 0.2.0

### Added

- A second version.

## 0.1.0

### Added

- A first version.
`;

let repository: string;

const run = (...args: string[]) =>
  spawnSync(process.execPath, [join(repository, 'scripts/release-notes.mjs'), ...args], {
    cwd: repository,
    encoding: 'utf8',
    env: { ...process.env, GITHUB_REPOSITORY: 'sltsh/aion' },
  });

beforeAll(() => {
  repository = mkdtempSync(join(tmpdir(), 'aion-release-notes-'));
  mkdirSync(join(repository, 'scripts'));
  cpSync('scripts/release-notes.mjs', join(repository, 'scripts/release-notes.mjs'));
  writeFileSync(join(repository, 'CHANGELOG.md'), CHANGELOG);
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: repository, stdio: 'ignore' });
  git('init', '-q');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  git('commit', '--allow-empty', '-m', 'Add the first version');
  git('tag', 'v0.1.0');
  git('tag', '-a', '0.1.0', '-m', 'Obsidian release');
  git('commit', '--allow-empty', '-m', 'Add the second version');
  git('tag', 'v0.2.0');
  git('commit', '--allow-empty', '-m', 'Add an undescribed version');
  git('tag', 'v0.3.0');
  git('commit', '--allow-empty', '-m', 'Add the fourth version');
  git('tag', '0.4.0');
});

afterAll(() => rmSync(repository, { recursive: true, force: true }));

describe('the release notes script', () => {
  it('writes the changelog section and the commits since the previous tag', () => {
    const result = run('v0.2.0');
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('A second version.');
    expect(result.stdout).toContain('Add the second version');
    expect(result.stdout).toMatch(/\/compare\/v?0\.1\.0\.\.\.v0\.2\.0/);
  });

  it('names what keeps its version, and leaves out what an earlier attempt published', () => {
    const plan = join(repository, 'plan.json');
    writeFileSync(plan, JSON.stringify([
      { registry: 'npm', name: '@made-up/base', live: '0.1.0', publish: false, unchanged: true },
      { registry: 'npm', name: '@made-up/top', live: '0.2.0', publish: false },
      { registry: 'Open VSX', name: 'Ext', live: '0.2.0', publish: true },
    ]));
    const { stdout } = run('v0.2.0', plan);
    expect(stdout).toMatch(/### Not published again\n\n.*\n\n- npm: @made-up\/base 0\.1\.0\n\n### Commits/);
    expect(stdout).not.toContain('@made-up/top');
    expect(run('v0.2.0').stdout).not.toContain('Not published again');
  });

  it('finds a previous tag from before the bare version scheme', () => {
    const result = run('0.4.0');
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('Add the fourth version');
    expect(result.stdout).not.toContain('Add an undescribed version');
    expect(result.stdout).toContain('/compare/v0.3.0...0.4.0');
  });

  it('fails on a tag that has no changelog section', () => {
    const result = run('v0.3.0');
    expect(result.status).not.toBe(0);
    expect(result.stdout.trim()).toBe('');
    expect(result.stderr).toContain('has no "## 0.3.0" section');
  });

  it('fails on a tag that the repository does not have', () => {
    const result = run('v9.9.9');
    expect(result.status).not.toBe(0);
    expect(result.stdout.trim()).toBe('');
  });

  it('fails on a missing argument', () => {
    const result = run();
    expect(result.status).not.toBe(0);
  });
});
