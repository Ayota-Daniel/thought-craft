import { build } from 'esbuild';

const result = await build({
  entryPoints: ['experiments/m16-recette/cli.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
});
try {
  await import(
    'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64')
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
