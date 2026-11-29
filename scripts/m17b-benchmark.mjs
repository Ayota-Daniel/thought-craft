/* SPDX-License-Identifier: MPL-2.0 */

import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';

const modulePath = resolve('.artifacts/m17b-benchmark-module.mjs');
await mkdir(dirname(modulePath), { recursive: true });
await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: 'tsx',
    contents: `
      export { EntityTypeRegistry } from './src/application/entity-type-registry';
      export { WorkspaceRegistry } from './src/application/workspace-registry';
      export { RegistryWrites } from './src/application/registry-writes';
      export { TemplateInstallation } from './src/application/template-installation';
      export { TemplateCatalog } from './src/infrastructure/template-catalog';
      export { readTemplate, templateText } from './src/infrastructure/template-json';
      export { countCollectionTypes, queryCollection } from './src/application/collection-query';
      export { paginateInbox } from './src/application/inbox-pagination';
      export { EntityCollection } from './src/ui/collections/entity-collection';
      export { createElement } from 'react';
      export { renderToString } from 'react-dom/server';
    `,
  },
  alias: { obsidian: resolve('tests/obsidian-adapter-stub.ts') },
  bundle: true,
  platform: 'node',
  external: ['react', 'react/jsx-runtime', 'react-dom/server'],
  format: 'esm',
  define: { 'process.env.NODE_ENV': '"production"' },
  outfile: modulePath,
});
const bench = await import(pathToFileURL(modulePath).href);
const catalogue = new bench.TemplateCatalog(
  {
    async read() {
      return null;
    },
  },
  () => [],
);
const date = new Date().toISOString();
const entities = Array.from({ length: 25000 }, (_, index) => ({
  id: String(index),
  title: 'Item ' + index,
  type: 'item',
  workspaceId: index % 5 ? 'game' : 'other',
  createdAt: date,
  updatedAt: date,
  relations: [],
}));
const notes = entities.map(({ workspaceId }) => ({ workspaceId, type: 'idea' }));
const samples = [];

for (let run = 0; run < 8; run++) {
  const times = {};
  let start = performance.now();
  const { entries } = await catalogue.list();
  times.catalogue = performance.now() - start;
  const source = entries.find(({ template }) => template.id === 'game-design').template;
  start = performance.now();
  const template = bench.readTemplate(bench.templateText(source));
  times.validation = performance.now() - start;
  const writes = new bench.RegistryWrites();
  const types = new bench.EntityTypeRegistry(undefined, undefined, writes);
  const workspaces = new bench.WorkspaceRegistry(undefined, undefined, ['idea'], undefined, writes);
  const installer = new bench.TemplateInstallation(
    types,
    workspaces,
    async () => undefined,
    () => notes,
  );
  start = performance.now();
  const plan = installer.preview({ template, id: 'new-game', label: 'Game', choices: new Map() });
  await plan.confirm();
  times.installInMemory = performance.now() - start;
  start = performance.now();
  const counts = bench.countCollectionTypes(entities, 'game');
  const hits = bench.queryCollection(entities, 'game', 'item', 'Item 22', 'az');
  const page = bench.paginateInbox(hits, 2, 50);
  times.countSearchPage = performance.now() - start;
  start = performance.now();
  const html = bench.renderToString(
    bench.createElement(bench.EntityCollection, {
      entities,
      workspaceId: 'game',
      type: 'item',
      typeLabel: 'Item',
      collection: { label: 'Items', singular: 'Item' },
      disabledMessage: '',
      available: true,
      enabled: true,
      isOnBoard: () => false,
    }),
  );
  times.collectionSSR = performance.now() - start;
  if (
    counts.get('item') !== 20000 ||
    hits.length < 50 ||
    page.items.length !== 50 ||
    !html.includes('Items')
  )
    throw new Error('The benchmark did not exercise the expected projection.');
  if (run > 0)
    samples.push(
      Object.fromEntries(
        Object.entries(times).map(([metric, ms]) => [metric, Number(ms.toFixed(3))]),
      ),
    );
}
console.log(JSON.stringify({ notes: entities.length, samples }, null, 2));
