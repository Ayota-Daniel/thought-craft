import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Runs only the M17C review probes, with the same Obsidian stub as the product suite.
export default defineConfig({
  root: fileURLToPath(new URL('../../../../', import.meta.url)),
  resolve: {
    alias: {
      obsidian: fileURLToPath(
        new URL('../../../../tests/obsidian-adapter-stub.ts', import.meta.url),
      ),
    },
  },
  test: {
    include: ['docs/milestones/M17C/experiments/**/*.test.ts'],
    environment: 'node',
  },
});
