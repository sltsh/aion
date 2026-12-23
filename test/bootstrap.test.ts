import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = JSON.parse(readFileSync('package.json', 'utf8')) as {
  scripts: Record<string, string>;
};
const site = JSON.parse(readFileSync('apps/site/package.json', 'utf8')) as {
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
};
const obsidian = JSON.parse(readFileSync('packages/obsidian/package.json', 'utf8')) as {
  scripts: Record<string, string>;
};
const lab = JSON.parse(readFileSync('apps/lab/package.json', 'utf8')) as {
  exports: Record<string, string | { types: string; default: string }>;
  scripts: Record<string, string>;
};

const CONSUMERS = ['packages/css', 'packages/obsidian', 'packages/terminal', 'packages/vscode', 'apps/lab', 'apps/site'];

// `pnpm -r run build` follows the dependency graph, so it builds the token package first by
// itself. A typecheck builds nothing: a clean checkout has no `packages/tokens/dist`, so every
// consumer fails to resolve `@sltsh/aion-tokens` unless the token build runs first and by name.
describe('a clean checkout', () => {
  it('builds the token package before it builds or checks a consumer', () => {
    expect(root.scripts['build']).toMatch(/^pnpm -r /);
    expect(root.scripts['build']).not.toMatch(/--no-sort|--parallel/);
    expect(root.scripts['typecheck']).toMatch(/^pnpm run build:tokens &&/);
    expect(root.scripts['build:tokens']).toBe('pnpm --filter @sltsh/aion-tokens run build');
  });

  it('builds the token package after an install, so a bare typecheck resolves', () => {
    expect(root.scripts['prepare']).toBe('pnpm run build:tokens');
  });

  it('prepares generated entries before an isolated site build or typecheck', () => {
    const prepare = 'pnpm --filter @sltsh/aion-tokens run build && pnpm --filter @sltsh/aion-css run build && pnpm --filter @sltsh/aion-lab run build:render && pnpm --filter @sltsh/aion-obsidian run build:colors';
    expect(site.scripts['prebuild']).toBe(prepare);
    expect(site.scripts['pretypecheck']).toBe(prepare);
    expect(site.dependencies['@sltsh/aion-obsidian']).toBe('workspace:*');
    expect(obsidian.scripts['build:colors']).toBe('tsc -p tsconfig.build.json');
  });

  it('loads the shared renderer from generated JavaScript rather than TypeScript source', () => {
    expect(lab.scripts['build:render']).toContain('tsc -p tsconfig.render.json');
    expect(lab.scripts['build:render']).toContain('src/render/editor.css dist/render/editor.css');
    expect(lab.exports['./variables']).toEqual({
      types: './dist/variables.d.ts',
      default: './dist/variables.js',
    });
    expect(lab.exports['./render/editor']).toEqual({
      types: './dist/render/editor.d.ts',
      default: './dist/render/editor.js',
    });
    expect(lab.exports['./render/icons']).toEqual({
      types: './dist/render/icons.d.ts',
      default: './dist/render/icons.js',
    });
    expect(lab.exports['./render/editor.css']).toBe('./dist/render/editor.css');
    expect(lab.exports['./render/code']).toEqual({
      types: './dist/render/code.d.ts',
      default: './dist/render/code.js',
    });
  });

  it('links the token package into every consumer rather than fetching a release', () => {
    for (const directory of CONSUMERS) {
      const manifest = JSON.parse(readFileSync(`${directory}/package.json`, 'utf8')) as {
        dependencies?: Record<string, string>;
      };
      expect(manifest.dependencies?.['@sltsh/aion-tokens']).toBe('workspace:*');
    }
  });
});
