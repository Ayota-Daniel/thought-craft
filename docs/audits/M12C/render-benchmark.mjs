// Run from the checkout being measured with HAPPY_DOM_MODULE pointing at an
// existing happy-dom/lib/index.js. No runtime dependency of the plugin.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import { setImmediate as nextTurn } from 'node:timers/promises';

const { Window } = await import(pathToFileURL(process.env.HAPPY_DOM_MODULE));
const window = new Window();
for (const key of [
  'window',
  'document',
  'HTMLElement',
  'Element',
  'Node',
  'MutationObserver',
  'ResizeObserver',
]) {
  globalThis[key] = key === 'window' ? window : window[key];
}
const dir = await mkdtemp(join(process.cwd(), '.artifacts/render-'));
const bundle = join(dir, 'views.cjs');
await build({
  stdin: {
    contents: [
      "export { Inbox } from './src/ui/inbox/inbox';",
      "export { PlotBoard } from './src/ui/plot/plot-board';",
      "export { EntityIndex } from './src/infrastructure/entity-index';",
      "export { createElement } from 'react';",
      "export { createRoot } from 'react-dom/client';",
      "export { flushSync } from 'react-dom';",
    ].join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true,
  outfile: bundle,
  platform: 'node',
  format: 'cjs',
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [
    {
      name: 'isolated-host',
      setup(builder) {
        builder.onResolve({ filter: /^obsidian$/ }, () => ({
          path: 'obsidian',
          namespace: 'stub',
        }));
        builder.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          contents: 'export class Menu {} export class Modal {} export function setIcon() {}',
        }));
      },
    },
  ],
});
const { Inbox, PlotBoard, EntityIndex, createElement, createRoot, flushSync } = (
  await import(pathToFileURL(bundle))
).default;
const noop = () => {};
const workspace = { id: 'default', label: 'Default', enabledExperiences: ['story'] };
const services = {
  workspaces: {
    getActive: () => workspace,
    getRevision: () => 0,
    getSelectable: () => [workspace],
    getAvailableEntityTypes: () => [{ id: 'idea' }],
    subscribe: () => noop,
  },
  types: { label: (id) => id, subscribe: () => noop },
  boards: { getBoard: () => ({ nodes: {} }), subscribe: () => noop },
  guide: noop,
  capture: noop,
  manageWorkspaces: noop,
  showStory: noop,
  showBrainstorm: noop,
};
const date = '2026-11-25T10:00:00Z';
function entity(n) {
  return {
    id: 'entity-' + n,
    filePath: n + '.md',
    type: n <= 500 ? 'scene' : 'plot-thread',
    workspaceId: 'default',
    title: 'Scale ' + n,
    createdAt: date,
    updatedAt: date,
    status: 'exploring',
    relations: [],
    relationIssues: [],
    properties: [],
    propertyIssues: [],
  };
}
async function trial(view) {
  const index = new EntityIndex();
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  for (const n of [1, 2, 3, 501, 502]) index.upsert(entity(n));
  const render = () =>
    root.render(
      createElement(view === 'Inbox' ? Inbox : PlotBoard, {
        ...services,
        index,
        workspaceId: 'default',
        commands: {},
        writer: {},
        service: {},
      }),
    );
  flushSync(render);
  let events = 0;
  const stop = index.subscribe(() => {
    events++;
  });
  const start = performance.now();
  for (let n = 4; n <= 600; n++) {
    if (n === 501 || n === 502) continue;
    await nextTurn();
    flushSync(() => {
      index.upsert(entity(n));
      if (view === 'Plot') render();
    });
  }
  const ms = performance.now() - start;
  const selector = view === 'Inbox' ? '.tc-inbox-item' : '.tc-plot-scene';
  const rows = host.querySelectorAll(selector).length;
  if (rows === 0 || events !== 595) throw new Error('Fixture did not render expected updates.');
  stop();
  flushSync(() => root.unmount());
  host.remove();
  return { view, events, rows, ms };
}
async function checkInteractions() {
  const stylesheet = document.createElement('style');
  stylesheet.textContent = await readFile('styles.css', 'utf8');
  document.head.append(stylesheet);
  const modal = document.createElement('div');
  modal.className = 'modal tc-thirdparty';
  document.body.append(modal);
  const radius = () => window.getComputedStyle(modal).getPropertyValue('--tc-radius-l');
  assert.equal(radius(), '');
  modal.className = 'modal thoughtcraft-modal tc-type-manager';
  assert.equal(radius(), '14px');
  modal.remove();
  stylesheet.remove();
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const index = new EntityIndex();
  const first = entity(1);
  index.upsert(first);
  let opened;
  const open = (id) => {
    opened = id;
  };
  flushSync(() => root.render(createElement(Inbox, { ...services, index, open })));
  const checkbox = () => host.querySelector('[data-entity-id="entity-1"] input');
  flushSync(() => checkbox().click());
  assert.equal(checkbox().checked, true);
  flushSync(() => index.upsert(entity(2)));
  flushSync(() => index.upsert({ ...first, title: 'Changed externally' }));
  assert.equal(checkbox().checked, true);
  assert.match(host.querySelector('[data-entity-id="entity-1"]').textContent, /Changed externally/);
  host.querySelector('[data-entity-id="entity-1"] .tc-inbox-row').click();
  assert.equal(opened, first.id);
  flushSync(() => index.removePath(first.filePath));
  assert.equal(checkbox(), null);
  for (let n = 501; n <= 507; n++) index.upsert(entity(n));
  const related = { id: 'edge', type: 'related-to', targetEntityId: 'entity-507' };
  index.upsert({ ...first, relations: [related] });
  const before = JSON.stringify(index.getAll());
  flushSync(() =>
    root.render(
      createElement(PlotBoard, {
        index,
        workspaceId: 'default',
        service: {},
        writer: {},
        commands: {},
      }),
    ),
  );
  for (const input of host.querySelectorAll('.tc-thread-list input[type="checkbox"]')) {
    flushSync(() => input.click());
  }
  assert.equal(host.querySelectorAll('.tc-loom-legend li').length, 6);
  assert.match(host.querySelector('.tc-loom-legend-more').textContent, /1 more thread/);
  const select = host.querySelector('[aria-label="Thread view mode"]');
  flushSync(() => {
    select.value = 'filter';
    select.dispatchEvent(new window.Event('change', { bubbles: true }));
  });
  const rows = host.querySelectorAll('.tc-plot-scene');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].dataset.entityId, first.id);
  assert.equal(rows[0].querySelectorAll('.tc-loom-knot').length, 0);
  assert.equal(JSON.stringify(index.getAll()), before);
  flushSync(() => root.unmount());
  host.remove();
  console.log(
    'Inbox selection, external rename, open and deletion passed. Seven-thread filter, six columns, no false knot and index integrity passed.',
  );
}
try {
  if (process.argv.includes('--check')) await checkInteractions();
  else
    for (let n = 0; n < Number(process.env.RENDER_TRIALS || 5); n++) {
      for (const view of ['Inbox', 'Plot']) console.log(JSON.stringify(await trial(view)));
    }
} finally {
  await rm(dir, { recursive: true });
  await window.happyDOM.close();
}
