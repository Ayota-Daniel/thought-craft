// Renderer simulation. The stub models a host keymap consuming an unhandled Enter.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { build } from 'esbuild';

const happyDom = process.env.HAPPY_DOM_MODULE;
if (!happyDom) throw new Error('Set HAPPY_DOM_MODULE to the prepared Happy DOM module.');
const { Window } = await import(pathToFileURL(happyDom));
const window = new Window();
globalThis.window = window;
globalThis.document = window.document;
globalThis.HTMLInputElement = window.HTMLInputElement;
const { document } = window;
const element = window.HTMLElement.prototype;
element.createEl = function (tag, options = {}) {
  const child = document.createElement(tag);
  if (options.cls) child.className = options.cls;
  if (options.text) child.textContent = options.text;
  if (options.type) child.type = options.type;
  if (options.value) child.value = options.value;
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
const folder = await mkdtemp(join(process.cwd(), '.artifacts/m16-probe-'));
try {
  const bundle = join(folder, 'views.cjs');
  await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: [
        "export { WorkspaceSwitcher } from './src/ui/workspaces/workspace-switcher';",
        "export { WorkspaceRegistry } from './src/application/workspace-registry';",
        "export { EntityTypeRegistry } from './src/application/entity-type-registry';",
        "export { StoryCreateDialog } from './src/ui/story/story-create-dialog';",
        "export { PlotDialog } from './src/ui/plot/plot-dialog';",
        "export { CreateFromModal } from './src/ui/focus/create-from-modal';",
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
        name: 'test-host',
        setup(builder) {
          builder.onResolve({ filter: /^obsidian$/ }, () => ({
            path: 'host',
            namespace: 'fixture',
          }));
          builder.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({
            contents: `
            export function setIcon() {}
            export class Modal {
              modalEl = document.createElement('div');
              titleEl = this.modalEl.createEl('h1');
              contentEl = this.modalEl.createDiv();
              bindings = new Set();
              scope = {
                register: (modifiers, key, run) => {
                  const binding = { modifiers, key, run };
                  this.bindings.add(binding);
                  return binding;
                },
                unregister: (binding) => this.bindings.delete(binding),
              };
              open() { document.body.append(this.modalEl); this.onOpen(); }
              close() { this.onClose(); this.modalEl.remove(); }
              hostKey(event) {
                for (const binding of this.bindings) {
                  if (binding.key === event.key && binding.run(event) === false) return;
                }
                if (event.key === 'Escape' ||
                    (event.key === 'Enter' && event.target.type === 'text' &&
                     !event.isComposing && !event.shiftKey && !event.ctrlKey)) this.close();
              }
            }`,
          }));
        },
      },
    ],
  });
  const api = (await import(pathToFileURL(bundle))).default;
  const baseline = process.argv.includes('--baseline');
  function key(modal, target, name = 'Enter', tweaks = {}) {
    modal.hostKey({
      target,
      key: name,
      repeat: false,
      isComposing: false,
      preventDefault() {},
      ...tweaks,
    });
  }

  const calls = [];
  let release;
  const inFlight = new Promise((resolve) => {
    release = resolve;
  });
  const location = new api.StoryCreateDialog(
    {},
    'location',
    'Location',
    'Default',
    async (draft) => {
      calls.push(draft);
      await inFlight;
    },
    () => {},
  );
  location.open();
  const title = location.contentEl.querySelector('input');
  const notes = location.contentEl.querySelector('textarea');
  title.value = 'The orchard';
  notes.value = 'Keep my initial text.';
  key(location, title);
  if (baseline) {
    assert.deepEqual(calls, []);
    assert.equal(location.modalEl.isConnected, false);
    console.log('Modeled host collision: Location closes without calling create.');
  } else {
    key(location, title, 'Enter', { repeat: true });
    assert.deepEqual(calls, [
      { type: 'location', title: 'The orchard', content: 'Keep my initial text.' },
    ]);
    assert.equal(location.modalEl.isConnected, true);
    release();
    await nextTurn();
    assert.equal(location.modalEl.isConnected, false);
    assert.equal(location.bindings.size, 0);
  }

  if (!baseline) {
    const failed = new api.StoryCreateDialog(
      {},
      'location',
      'Location',
      'Default',
      async () => {
        throw new Error('A stale Workspace cannot write.');
      },
      () => {},
    );
    failed.open();
    const field = failed.contentEl.querySelector('input');
    key(failed, field);
    assert.equal(failed.contentEl.querySelector('[role=alert]').textContent, '');
    field.value = 'Preserve the draft';
    key(failed, field, 'Enter', { isComposing: true });
    key(failed, failed.contentEl.querySelector('textarea'));
    key(failed, field, 'Enter', { shiftKey: true });
    assert.equal(failed.contentEl.querySelector('[role=alert]').textContent, '');
    key(failed, field);
    await nextTurn();
    assert.equal(
      failed.contentEl.querySelector('[role=alert]').textContent,
      'A stale Workspace cannot write.',
    );
    assert.equal(field.value, 'Preserve the draft');
    key(failed, field, 'Escape');
    assert.equal(failed.modalEl.isConnected, false);

    const plot = new api.PlotDialog(
      {},
      'Rename section',
      'Before',
      async (value) => {
        assert.equal(value, 'After');
      },
      () => {},
    );
    plot.open();
    const rename = plot.contentEl.querySelector('input');
    rename.value = 'After';
    key(plot, rename);
    await nextTurn();
    assert.equal(plot.modalEl.isConnected, false);

    const types = new api.EntityTypeRegistry();
    const workspaces = new api.WorkspaceRegistry(undefined, undefined, ['idea']);
    const from = new api.CreateFromModal(
      {},
      { type: 'idea', workspaceId: 'default', title: 'Derived' },
      types,
      workspaces,
      async (draft) => assert.equal(draft.title, 'Derived'),
      () => {},
    );
    from.open();
    key(from, from.contentEl.querySelector('input'));
    await nextTurn();
    assert.equal(from.modalEl.isConnected, false);
    console.log(
      'Scope routing: Location, Plot rename and Create From. Draft, validation, IME, multiline and Escape retained.',
    );
  }

  let saved;
  const registry = new api.WorkspaceRegistry(undefined, undefined, ['idea'], async (next) => {
    saved = next;
  });
  const staleOptions = registry.getSelectable();
  await registry.create({ id: 'first', label: 'First Workspace' });
  let mounting = true;
  // Model the single interval between render and its first subscription.
  const raced = {
    getActive: registry.getActive,
    getSelectable: () => (mounting ? staleOptions : registry.getSelectable()),
    getRevision: () => (mounting ? 0 : registry.getRevision()),
    setActive: (id) => registry.setActive(id),
    subscribe: (listener) => {
      mounting = false;
      return registry.subscribe(listener);
    },
  };
  function mount(workspaces) {
    const host = document.createElement('div');
    document.body.append(host);
    const root = api.createRoot(host);
    api.flushSync(() =>
      root.render(api.createElement(api.WorkspaceSwitcher, { workspaces, manage() {} })),
    );
    return { root, host };
  }
  const first = mount(raced);
  const second = mount(registry);
  await nextTurn();
  const optionLabels = (panel) =>
    [...panel.host.querySelectorAll('option')].map((option) => option.textContent);
  if (baseline) {
    assert.deepEqual(optionLabels(first), ['Default']);
    console.log(
      'Selector mounting gap reproduced: first committed Workspace absent until a later update.',
    );
  } else {
    assert.deepEqual(optionLabels(first), ['Default', 'First Workspace']);
    assert.deepEqual(optionLabels(second), ['Default', 'First Workspace']);
    await registry.update('first', { label: 'Renamed Workspace' });
    await registry.setActive('first');
    await nextTurn();
    for (const panel of [first, second]) {
      assert.deepEqual(optionLabels(panel), ['Default', 'Renamed Workspace']);
      assert.equal(panel.host.querySelector('select').value, 'first');
    }
    const restarted = new api.WorkspaceRegistry(saved.workspaces, saved.activeWorkspaceId, [
      'idea',
    ]);
    assert.equal(restarted.getActive().label, 'Renamed Workspace');
    console.log('Two mounted selectors agree after creation, rename, switching and reloading.');
  }
  for (const panel of [first, second]) api.flushSync(() => panel.root.unmount());
} finally {
  await rm(folder, { recursive: true });
  await window.happyDOM.close();
}
