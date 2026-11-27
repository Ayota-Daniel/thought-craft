import { build } from 'esbuild';

// The entry point is bundled in memory so isolated pilot code stays out of main.js.
const result = await build({
  entryPoints: ['experiments/m13b-pilot/cli.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
});
await import(
  'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64')
);
