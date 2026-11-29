import { build } from 'esbuild';

const result = await build({
  entryPoints: ['experiments/m15-pilot/cli.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
});
await import(
  'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64')
);
