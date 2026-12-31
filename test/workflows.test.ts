import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const release = readFileSync('.github/workflows/release.yml', 'utf8');
const ci = readFileSync('.github/workflows/ci.yml', 'utf8');

const indentOf = (line: string): number => line.length - line.trimStart().length;

function step(workflow: string, name: string): string {
  const lines = workflow.split('\n');
  const start = lines.findIndex((line) => line.trim() === `- name: ${name}`);
  if (start === -1) throw new Error(`no step named ${name}`);
  const end = lines.findIndex(
    (line, index) => index > start && line.trim().startsWith('- name:')
      && indentOf(line) <= indentOf(lines[start]!),
  );
  return lines.slice(start, end === -1 ? undefined : end).join('\n');
}

function body(stepText: string): string {
  const lines = stepText.split('\n');
  const start = lines.findIndex((line) => line.trim() === 'run: |');
  if (start === -1) throw new Error('the step does not use a block scalar');
  const margin = indentOf(lines[start]!) + 2;
  const kept: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.trim() !== '' && indentOf(line) < margin) break;
    kept.push(line.slice(margin));
  }
  return kept.join('\n');
}

const order = (workflow: string, first: string, second: string): boolean =>
  workflow.indexOf(`- name: ${first}`) < workflow.indexOf(`- name: ${second}`);

describe('the release notes step', () => {
  it('stops the workflow when the notes script fails', () => {
    const repository = mkdtempSync(join(tmpdir(), 'aion-notes-step-'));
    try {
      mkdirSync(join(repository, 'scripts'));
      cpSync('scripts/release-notes.mjs', join(repository, 'scripts/release-notes.mjs'));
      writeFileSync(join(repository, 'CHANGELOG.md'), '# Changelog\n');
      execFileSync('git', ['init', '-q'], { cwd: repository, stdio: 'ignore' });
      const result = spawnSync('bash', ['-e', '-c', body(step(release, 'Write the release notes'))], {
        cwd: repository,
        encoding: 'utf8',
        env: { ...process.env, TAG: '9.9.9' },
      });
      expect(result.status).not.toBe(0);
    } finally {
      rmSync(repository, { recursive: true, force: true });
    }
  });

  it('runs under bash, so a pipeline cannot hide the exit code', () => {
    expect(step(release, 'Write the release notes')).toContain('shell: bash');
  });
});

describe('a rehearsal', () => {
  it('runs on the branch it was started from, and a release on its tag', () => {
    expect(release).toContain('ref: ${{ inputs.dry_run && github.ref || inputs.tag || github.ref }}');
    expect(step(release, 'Tag the commit inside a rehearsal')).toContain('if: ${{ inputs.dry_run }}');
    expect(release).not.toContain('git push');
  });

  it.each([{ tagged: false }, { tagged: true }])('writes the notes of a version, already tagged: $tagged', ({ tagged }) => {
    const repository = mkdtempSync(join(tmpdir(), 'aion-rehearsal-'));
    const git = (...args: string[]): string => execFileSync(
      'git', ['-c', 'user.name=a', '-c', 'user.email=a@example.invalid', ...args], { cwd: repository, encoding: 'utf8' }).trim();
    try {
      mkdirSync(join(repository, 'scripts'));
      cpSync('scripts/release-notes.mjs', join(repository, 'scripts/release-notes.mjs'));
      writeFileSync(join(repository, 'CHANGELOG.md'), '# Changelog\n\n## 9.9.9\n\n- A change.\n');
      writeFileSync(join(repository, 'publish-plan.json'), '[]');
      git('init', '-q');
      git('add', '-A');
      git('commit', '-q', '-m', 'Release Aion 9.9.9');
      const released = git('rev-parse', 'HEAD');
      if (tagged) {
        git('tag', '9.9.9');
        git('commit', '-q', '--allow-empty', '-m', 'Add a later change');
      }
      for (const name of ['Tag the commit inside a rehearsal', 'Write the release notes']) {
        const result = spawnSync('bash', ['-e', '-c', body(step(release, name))], {
          cwd: repository, encoding: 'utf8', env: { ...process.env, TAG: '9.9.9', RUNNER_TEMP: repository },
        });
        expect(result.status, `${name}: ${result.stderr}`).toBe(0);
      }
      expect(git('rev-parse', '9.9.9')).toBe(released);
      expect(readFileSync(join(repository, 'release-notes.md'), 'utf8')).toContain('- A change.');
    } finally {
      rmSync(repository, { recursive: true, force: true });
    }
  });
});

describe('both workflows', () => {
  it('build the generated token package before anything reads its types', () => {
    for (const workflow of [ci, release]) {
      expect(order(workflow, 'Build', 'Typecheck')).toBe(true);
      expect(order(workflow, 'Build', 'Test')).toBe(true);
    }
  });
});

describe('the GitHub release', () => {
  it('is triggered by the bare version tag Obsidian reads the theme from', () => {
    expect(release).toContain("- '[0-9]+.[0-9]+.[0-9]+'");
    expect(release).not.toContain("- 'v[0-9]");
  });

  it('is the only release, and attaches what the ports declare after every gate', () => {
    expect(release.match(/gh release create/g)).toHaveLength(1);
    const publish = step(release, 'Create the GitHub release');
    expect(publish).toContain('if: ${{ !inputs.dry_run }}');
    expect(publish).toContain('ASSETS: ${{ steps.assets.outputs.paths }}');
    expect(publish).toContain('gh release create "$TAG" "${assets[@]}"');
    expect(order(release, 'Generated files match the tag', 'Prepare the release assets')).toBe(true);
    expect(order(release, 'Package the extension', 'List the release assets')).toBe(true);
    expect(order(release, 'List the release assets', 'Publish npm packages')).toBe(true);
  });

  it.each([
    { state: 'missing', created: true },
    { state: 'a draft', created: true },
    { state: 'finished', created: false },
  ])('hands every listed path to gh as its own argument unless the release is there: $state', ({ state, created }) => {
    const directory = mkdtempSync(join(tmpdir(), 'aion-gh-step-'));
    try {
      const log = join(directory, 'calls');
      writeFileSync(log, '');
      writeFileSync(join(directory, 'gh'), `#!/bin/bash
if [ "$2" = view ]; then
  case "$STATE" in missing) echo 'release not found' >&2; exit 1 ;; 'a draft') echo true ;; *) echo false ;; esac
  exit 0
fi
printf '%s\\n' "$@" > "$CALLS"
`);
      chmodSync(join(directory, 'gh'), 0o755);
      const script = body(step(release, 'Create the GitHub release')).replace(/\$\{\{[^}]*\}\}/g, '');
      const result = spawnSync('bash', ['-e', '-c', script], {
        encoding: 'utf8',
        env: { ...process.env, PATH: `${directory}:${process.env.PATH}`, CALLS: log, STATE: state, TAG: '9.9.9', ASSETS: 'a.vsix\nmanifest.json' },
      });
      expect(result.status, result.stderr).toBe(0);
      expect(readFileSync(log, 'utf8').split('\n').slice(0, 5))
        .toEqual(created ? ['release', 'create', '9.9.9', 'a.vsix', 'manifest.json'] : ['']);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

describe('site deployment', () => {
  it('deploys from main only, after every gate in the Node 24 job', () => {
    const site = ci.slice(ci.indexOf('\n  site:'));
    expect(site).toContain('needs: gate');
    expect(site).toContain("if: github.ref == 'refs/heads/main'");
    expect(ci.indexOf('actions/upload-pages-artifact')).toBeGreaterThan(ci.indexOf('- name: Generated files match the commit'));
    expect(ci.indexOf('actions/deploy-pages')).toBeGreaterThan(ci.indexOf('\n  site:'));
  });
});

describe('a version bump on main', () => {
  const job = ci.slice(ci.indexOf('\n  release:'));

  it('is released from main only, after the gates', () => {
    expect(job).toContain('needs: gate');
    expect(job).toContain("if: github.ref == 'refs/heads/main'");
    expect(release).toContain('workflow_dispatch:');
  });

  it('is not cancelled by the next push to main, which would release that commit instead', () => {
    expect(ci).toContain("cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}");
  });

  it.each([
    { result: 'success', title: 'o/r: Aion 9.9.9 published', url: 'https://github.com/o/r/releases/tag/9.9.9' },
    { result: 'failure', title: 'o/r: Aion 9.9.9 release failure', url: 'run' },
  ])('announces a release $result, but no rehearsal', ({ result, title, url }) => {
    expect(release).toContain('if: ${{ always() && !inputs.dry_run }}');
    const directory = mkdtempSync(join(tmpdir(), 'aion-announce-step-'));
    try {
      const log = join(directory, 'posted');
      writeFileSync(join(directory, 'curl'), '#!/bin/bash\ncat > "$POSTED"\n');
      chmodSync(join(directory, 'curl'), 0o755);
      const run = spawnSync('bash', ['-e', '-c', body(step(release, 'Post the result to Discord'))], {
        encoding: 'utf8',
        env: { ...process.env, PATH: `${directory}:${process.env.PATH}`, POSTED: log, RESULT: result, REPOSITORY: 'o/r', RUN_URL: 'run', TAG: '9.9.9' },
      });
      expect(run.status, run.stderr).toBe(0);
      expect(JSON.parse(readFileSync(log, 'utf8')).embeds[0]).toMatchObject({ title, url });
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  const lookup = 'api --silent repos/o/r/git/ref/tags/9.9.9';
  const create = 'api --silent repos/o/r/git/refs -f ref=refs/tags/9.9.9 -f sha=abc';
  const start = 'workflow run release.yml --ref 9.9.9 -f tag=9.9.9 -f dry_run=false';
  const remove = 'api --silent --method DELETE repos/o/r/git/refs/tags/9.9.9';
  it.each([
    { mode: 'untagged', expected: [lookup, create, start], success: true },
    { mode: 'tagged', expected: [lookup], success: true },
    { mode: 'mismatched', expected: [lookup], success: false },
    { mode: 'tag-refused', expected: [lookup, create], success: false },
    { mode: 'start-refused', expected: [lookup, create, start, remove], success: false },
  ])('handles $mode', ({ mode, expected, success }) => {
    const directory = mkdtempSync(join(tmpdir(), 'aion-tag-step-'));
    try {
      const log = join(directory, 'calls');
      mkdirSync(join(directory, 'scripts'));
      writeFileSync(join(directory, 'scripts/check-version.mjs'), "process.exit(process.env.MODE === 'mismatched' ? 1 : 0)");
      writeFileSync(join(directory, 'manifest.json'), '{"version":"9.9.9"}');
      writeFileSync(join(directory, 'gh'), `#!/bin/bash
printf '%s\\n' "$*" >> "$CALLS"
case "$*" in
  *git/ref/*) [ "$MODE" = tagged ] ;;
  *"git/refs -f"*) [ "$MODE" != tag-refused ] ;;
  workflow*) [ "$MODE" != start-refused ] ;;
esac
`);
      chmodSync(join(directory, 'gh'), 0o755);
      const result = spawnSync('bash', ['-e', '-c', body(step(ci, 'Tag the version and start its release'))], {
        cwd: directory,
        encoding: 'utf8',
        env: { ...process.env, PATH: `${directory}:${process.env.PATH}`, MODE: mode, CALLS: log, GH_REPO: 'o/r', GITHUB_SHA: 'abc' },
      });
      expect(result.status === 0, result.stderr).toBe(success);
      expect(readFileSync(log, 'utf8').trim().split('\n')).toEqual(expected);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

// test/publish.test.ts runs the decision and the npm publishing against made-up registries.
describe('publication', () => {
  const registries = ['Publish npm packages', 'Publish to the Visual Studio Marketplace', 'Publish to Open VSX'];

  it('decides after the gates and the packaging, and publishes only outside a rehearsal', () => {
    for (const before of ['Build', 'Typecheck', 'Contrast gate', 'Test', 'Generated files match the tag', 'Package the extension']) {
      expect(order(release, before, 'Decide what to publish')).toBe(true);
    }
    for (const name of ['Write the release notes', 'Check npm packages', ...registries]) {
      expect(order(release, 'Decide what to publish', name)).toBe(true);
    }
    for (const name of registries) expect(step(release, name)).toContain('if: ${{ !inputs.dry_run');
    expect(step(release, 'Check npm packages')).toContain('--dry-run');
    expect(step(release, 'Publish npm packages')).not.toContain('--dry-run');
    expect(release).toContain('id-token: write');
  });

  it('leaves a marketplace alone when the plan has nothing for it', () => {
    expect(step(release, 'Decide what to publish')).toContain('id: plan');
    expect(step(release, registries[1]!)).toContain("steps.plan.outputs.marketplace == 'true'");
    expect(step(release, registries[2]!)).toContain("steps.plan.outputs.openvsx == 'true'");
  });

  it('gives every step that needs it the same plan', () => {
    for (const name of ['Decide what to publish', 'Write the release notes', 'Check npm packages', 'Publish npm packages']) {
      expect(step(release, name), name).toContain('"$RUNNER_TEMP/publish-plan.json"');
    }
  });
});
