import { defineConfig } from 'vitest/config';

// Every package and app in one run. The root suite stays separate: it packs release files, and
// packages/obsidian checks that nothing in the repository changes while it runs.
export default defineConfig({
  test: {
    projects: ['packages/*', 'apps/*'],
  },
});
