// Run at the repo root with HAPPY_DOM_MODULE set to a happy-dom lib/index.js.
// This exercises real React controls and form handlers with an Obsidian adapter.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { clearTimeout } from 'node:timers';
import { build } from 'esbuild';

const { Window } = await import(pathToFileURL(process.env.HAPPY_DOM_MODULE));
const window = new Window();
globalThis.window = window;
globalThis.document = window.document;
const { document } = window;

const element = window.HTMLElement.prototype;
element.createEl = function (tag, options = {}) {
  const child = document.createElement(tag);
  if (options.cls) child.className = options.cls;
  if (options.text) child.textContent = options.text;
  if (options.type) child.type = options.type;
  for (const [key, value] of Object.entries(options.attr ?? {})) child.setAttribute(key, value);
  return this.appendChild(child);
};
element.createDiv = function (options) {
  return this.createEl('div', options);
};
element.setText = function (text) {
  this.textContent = text;
};
element.empty = function () {
  this.replaceChildren();
};
element.addClass = function (...classes) {
  this.classList.add(...classes);
};

await mkdir('.artifacts', { recursive: true });
const folder = await mkdtemp(join(process.cwd(), '.artifacts/m12d-probe-'));
try {
  const bundle = join(folder, 'views.cjs');
  await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: [
        "export { WorkspaceSwitcher } from './src/ui/workspaces/workspace-switcher';",
        "export { WorkspaceRegistry } from './src/application/workspace-registry';",
        "export { StoryCreateDialog } from './src/ui/story/story-create-dialog';",
        "export { createElement } from 'react';",
        "export { createRoot } from 'react-dom/client';",
        "export { flushSync } from 'react-dom';",
      ].join('\n'),
    },
    bundle: true,
    outfile: bundle,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'host-test-adapter',
        setup(builder) {
          builder.onResolve({ filter: /^obsidian$/ }, () => ({ path: 'host', namespace: 'mock' }));
          builder.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({
            contents: `
            export function setIcon() {}
            export class Modal {
              scope = { register() {}, unregister() {} };
              modalEl = document.createElement('div');
              titleEl = this.modalEl.createEl('h1');
              contentEl = this.modalEl.createDiv();
              open() { document.body.append(this.modalEl); this.onOpen(); }
              close() { this.onClose(); this.modalEl.remove(); }
            }
          `,
          }));
        },
      },
    ],
  });
  const {
    WorkspaceRegistry,
    WorkspaceSwitcher,
    StoryCreateDialog,
    createElement,
    createRoot,
    flushSync,
  } = (await import(pathToFileURL(bundle))).default;

  let saved = '';
  const workspaces = new WorkspaceRegistry(undefined, undefined, ['idea'], async (data) => {
    saved = JSON.stringify(data);
  });
  function mountSwitcher(registry) {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    flushSync(() =>
      root.render(createElement(WorkspaceSwitcher, { workspaces: registry, manage() {} })),
    );
    return { root, host };
  }
  const mounted = [mountSwitcher(workspaces), mountSwitcher(workspaces)];
  for (const name of ['First', 'Second']) {
    const start = performance.now();
    const visible = mounted.map(
      ({ host }) =>
        new Promise((resolve, reject) => {
          const observer = new window.MutationObserver(() => {
            const selector = host.querySelector('select');
            if (![...selector.options].some((option) => option.textContent === name)) return;
            observer.disconnect();
            clearTimeout(deadline);
            assert.equal(selector.value, 'default');
            resolve(performance.now());
          });
          const deadline = setTimeout(() => {
            observer.disconnect();
            reject(new Error(`Workspace ${name} was not rendered in a mounted selector.`));
          }, 1000);
          observer.observe(host, { childList: true, subtree: true });
        }),
    );
    await workspaces.create({ id: name, label: name });
    const committed = performance.now();
    const rendered = Math.max(...(await Promise.all(visible)));
    console.log(name + ' Workspace visible in both mounted selectors after commit', {
      saveAndNotifyMs: committed - start,
      commitToRenderMs: rendered - committed,
    });
  }
  const restored = JSON.parse(saved);
  const reloaded = new WorkspaceRegistry(restored.workspaces, restored.activeWorkspaceId, ['idea']);
  const afterRestart = mountSwitcher(reloaded);
  assert.deepEqual(
    [...afterRestart.host.querySelectorAll('option')].map((option) => option.textContent),
    ['Default', 'First', 'Second'],
  );
  for (const { root } of [...mounted, afterRestart]) flushSync(() => root.unmount());
  console.log('Both Workspaces remained available after deserializing the saved configuration.');

  for (const [type, label] of [
    ['location', 'Location'],
    ['character', 'Character'],
    ['scene', 'Scene'],
  ]) {
    const calls = [];
    let release;
    const waitsForWrite = new Promise((resolve) => {
      release = resolve;
    });
    const dialog = new StoryCreateDialog(
      {},
      type,
      label,
      'Default',
      async (input) => {
        calls.push(input);
        await waitsForWrite;
      },
      () => {},
    );
    dialog.open();
    const form = dialog.contentEl.querySelector('form');
    form.querySelector('input').value = 'One ' + label;
    form.querySelector('textarea').value = 'Keep initial notes.';
    form.requestSubmit();
    form.requestSubmit();
    assert.deepEqual(calls, [{ type, title: 'One ' + label, content: 'Keep initial notes.' }]);
    assert.equal(dialog.modalEl.isConnected, true);
    release();
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(dialog.modalEl.isConnected, false);
  }
  const failed = new StoryCreateDialog(
    {},
    'location',
    'Location',
    'Default',
    async () => {
      throw new Error('Simulated disk failure');
    },
    () => {},
  );
  failed.open();
  const form = failed.contentEl.querySelector('form');
  form.querySelector('input').value = 'Retain this Location';
  form.querySelector('textarea').value = 'Retain these notes.';
  form.querySelector('[type="submit"]').click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(failed.modalEl.isConnected, true);
  assert.equal(form.querySelector('[role="alert"]').textContent, 'Simulated disk failure');
  assert.equal(form.querySelector('input').value, 'Retain this Location');
  assert.equal(form.querySelector('textarea').value, 'Retain these notes.');
  assert.equal(form.querySelector('[type="submit"]').disabled, false);
  failed.close();
  console.log(
    'Story form submission passed for Location, Character and Scene. Duplicate submission was blocked, and an error after clicking Create preserved the draft.',
  );
} finally {
  await rm(folder, { recursive: true });
  await window.happyDOM.close();
}
