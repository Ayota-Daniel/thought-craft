import { build } from 'esbuild';
import { resolve } from 'node:path';

const result = await build({
  entryPoints: ['experiments/m16-recette/benchmark.ts'],
  alias: { obsidian: resolve('tests/obsidian-adapter-stub.ts') },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
});
await import(
  'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64')
);
