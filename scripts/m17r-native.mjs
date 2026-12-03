/* SPDX-License-Identifier: MPL-2.0 */

/*
 * M17R native template scenarios, driven by scripts/m16r-native.mjs on isolated fixtures.
 * Setup steps that are not under test (custom properties, a relation, a board position)
 * use the plugin API; every template action under test goes through the interface.
 */

import assert from 'node:assert/strict';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const TEMPLATE_PHASE_LABEL = 'M17R';

async function noteBytes(vault, directory = '') {
  const notes = new Map();
  for (const entry of await readdir(join(vault, directory), { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      for (const [name, bytes] of await noteBytes(vault, path)) notes.set(name, bytes);
    } else if (entry.name.endsWith('.md')) {
      notes.set(path, await readFile(join(vault, path)));
    }
  }
  return notes;
}

function plugin(page, read) {
  return page.evaluate(read);
}

function workspaceByLabel(page, label) {
  return page.evaluate(
    (label) =>
      globalThis.app.plugins.plugins['thought-craft'].workspaces
        .getAll()
        .find((workspace) => workspace.label === label) ?? null,
    label,
  );
}

/**
 * Obsidian 1.15 does not attach a modal while its window is unfocused (M17R, P2-2).
 * A window the compositor never focuses is a host condition, reported as such.
 */
export async function requireWindowFocus(page) {
  await page.bringToFront();
  const focused = await page
    .waitForFunction(() => document.body.classList.contains('is-focused'), undefined, {
      timeout: 10000,
    })
    .then(
      () => true,
      () => false,
    );
  if (!focused) {
    throw new Error(
      'HOST: the Obsidian window is not focused by the compositor, so Obsidian shows no modal.',
    );
  }
}

async function openTemplateManager(page) {
  await requireWindowFocus(page);
  await page.evaluate(() =>
    globalThis.app.commands.executeCommandById('thought-craft:manage-templates'),
  );
  await page.getByLabel('Choose template').waitFor();
}

async function closeModals(page) {
  for (let attempt = 0; attempt < 3; attempt++) {
    if ((await page.locator('.modal-container').count()) === 0) return;
    await page.keyboard.press('Escape');
    await delay(100);
  }
}

/** Previews then creates a Workspace from the selected template. Returns its definition. */
async function installSelected(page, label, resolve = {}) {
  await page.getByLabel('Workspace name').fill(label);
  for (const [typeLabel, mode] of Object.entries(resolve)) {
    await page.getByLabel('Resolve ' + typeLabel, { exact: true }).selectOption(mode);
  }
  await page.getByRole('button', { name: 'Preview Workspace', exact: true }).click();
  const preview = page.getByRole('region', { name: 'Installation preview' });
  await preview.waitFor();
  const previewText = await preview.innerText();
  await preview.getByRole('button', { name: 'Create Workspace', exact: true }).click();
  await page.getByRole('region', { name: 'Workspace created' }).waitFor();
  const workspace = await workspaceByLabel(page, label);
  assert.ok(workspace, 'The created Workspace must be in the registry.');
  return { workspace, previewText };
}

async function installTemplate(page, templateId, label, resolve) {
  await openTemplateManager(page);
  await page.getByLabel('Choose template').selectOption(templateId);
  return installSelected(page, label, resolve);
}

const worldbuilding = {
  kind: 'thoughtcraft-template',
  formatVersion: 1,
  id: 'worldbuilding-m17r',
  version: 1,
  name: 'Worldbuilding (M17R fixture)',
  description: 'A sixth template that exists only as a JSON file.',
  types: [
    { id: 'idea', useBuiltin: true },
    {
      id: 'region',
      label: 'Region',
      folderName: 'World/Regions',
      properties: [
        {
          key: 'climate',
          label: 'Climate',
          type: 'select',
          retired: false,
          options: ['Arid', 'Temperate', 'Polar'],
        },
      ],
    },
    { id: 'faction', label: 'Faction', folderName: 'World/Factions', properties: [] },
  ],
  relations: [
    {
      id: 'controls',
      label: 'Controls',
      retired: false,
      sourceEntityTypeIds: ['faction'],
      targetEntityTypeIds: ['region'],
    },
  ],
  collections: [
    { id: 'regions', typeId: 'region', label: 'Regions' },
    { id: 'factions', typeId: 'faction', label: 'Factions' },
  ],
  capabilities: [],
};

/**
 * M17R P2-2 regression: a modal Obsidian does not show must not block the command.
 * The window may hold real focus here, so Obsidian's own Modal.open is replaced by a no-op
 * for one call, which reproduces what Obsidian does while its window is unfocused.
 */
export async function unfocusedModalRecovery(page) {
  await requireWindowFocus(page);
  return page.evaluate(async () => {
    const app = globalThis.app;
    const thoughtcraft = app.plugins.plugins['thought-craft'];
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const state = () => ({
      shown: Boolean(document.querySelector('.tc-template-manager')),
      remembered: thoughtcraft.templateManager !== undefined,
      notice: [...document.querySelectorAll('.notice')].some((notice) =>
        notice.textContent.includes('Bring Obsidian to the front'),
      ),
    });

    // Reach Obsidian's Modal.prototype through a modal the plugin really shows.
    thoughtcraft.openTypeManager('idea');
    await wait(200);
    const modalPrototype = Object.getPrototypeOf(Object.getPrototypeOf(thoughtcraft.typeManager));
    thoughtcraft.typeManager.close();
    await wait(200);

    const realOpen = modalPrototype.open;
    modalPrototype.open = function () {};
    let unshown;
    try {
      app.commands.executeCommandById('thought-craft:manage-templates');
      await wait(300);
      unshown = state();
    } finally {
      modalPrototype.open = realOpen;
    }
    app.commands.executeCommandById('thought-craft:manage-templates');
    await wait(500);
    const retried = state();
    if (unshown.shown) throw new Error('The no-op open still showed a modal.');
    if (unshown.remembered || !unshown.notice || !retried.shown) {
      throw new Error(
        'An unshown template manager blocked the command: ' + JSON.stringify({ unshown, retried }),
      );
    }
    return { method: 'Modal.prototype.open replaced for one call', unshown, retried };
  });
}

/**
 * The template recipe for one storage and note-format mode.
 * Covers the five official templates, a sixth one imported from JSON, cancel, reuse,
 * variants, a stale preview, Open Workspace, collections, a shared-type approval and
 * catalogue removal. No existing note may change.
 */
export async function templateAcceptance(page, vault, folder) {
  const existing = await noteBytes(vault);
  const steps = {};
  await page.evaluate(async () => {
    const app = globalThis.app;
    // Keep removed catalogue files inside the fixture instead of the system trash.
    app.vault.setConfig('trashOption', 'local');
    const inbox = app.workspace.getLeaf('tab');
    await inbox.setViewState({ type: 'thought-craft-inbox', active: true });
    const board = app.workspace.getLeaf('split', 'vertical');
    await board.setViewState({ type: 'thought-craft-brainstorm', active: true });
  });

  // Cancel writes nothing.
  await openTemplateManager(page);
  await page.getByLabel('Choose template').selectOption('game-design');
  await page.getByLabel('Workspace name').fill('M17R Cancelled');
  await page.getByRole('button', { name: 'Preview Workspace', exact: true }).click();
  const cancelled = page.getByRole('region', { name: 'Installation preview' });
  await cancelled.getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.equal(await workspaceByLabel(page, 'M17R Cancelled'), null);
  const advanced = page.locator('details.tc-advanced-options');
  steps.advancedClosedByDefault = (await advanced.getAttribute('open')) === null;
  assert.ok(steps.advancedClosedByDefault, 'Advanced options must start folded.');
  await closeModals(page);

  // The five official templates.
  const official = [
    ['free-thinking', 'M17R Free Thinking'],
    ['game-design', 'M17R Game Design'],
    ['scientific-research', 'M17R Research'],
    ['project-design', 'M17R Project'],
    ['story', 'M17R Story'],
  ];
  steps.official = {};
  for (const [id, label] of official) {
    const { workspace } = await installTemplate(page, id, label);
    steps.official[id] = {
      workspace: workspace.id,
      types: workspace.enabledEntityTypeIds,
      collections: (workspace.collections ?? []).map((collection) => collection.label),
      capabilities: workspace.enabledExperiences,
    };
    await closeModals(page);
  }
  assert.deepEqual(steps.official.story.capabilities, ['story']);

  // Open Workspace: selects it and shows Collections, synchronised with Inbox and Brainstorm.
  await installTemplate(page, 'game-design', 'M17R Opened', {
    Mechanic: 'reuse',
    Item: 'reuse',
    Skill: 'reuse',
    Quest: 'reuse',
  });
  await page.getByRole('button', { name: 'Open Workspace', exact: true }).click();
  await page.getByRole('region', { name: 'Collections overview' }).waitFor();
  const opened = await workspaceByLabel(page, 'M17R Opened');
  steps.openWorkspace = await page.evaluate(
    (id) => ({
      active: globalThis.app.plugins.plugins['thought-craft'].workspaces.getActive().id === id,
      modalClosed: document.querySelectorAll('.tc-template-manager').length === 0,
    }),
    opened.id,
  );
  assert.deepEqual(steps.openWorkspace, { active: true, modalClosed: true });
  // Inbox and Brainstorm stay mounted, possibly in a background tab; both follow the selection.
  steps.panelsFollowSelection = await page
    .waitForFunction(
      (id) => {
        const selects = [...document.querySelectorAll('.tc-inbox, .tc-brainstorm')].map((panel) =>
          panel.querySelector('select[aria-label="Active workspace"]'),
        );
        return selects.length >= 2 && selects.every((select) => select?.value === id);
      },
      opened.id,
      { timeout: 8000 },
    )
    .then(() => true);

  // Collections: create a note with Enter, search and open it.
  const overview = page.getByRole('region', { name: 'Collections overview' });
  await overview.getByRole('button', { name: /^Items/ }).click();
  const items = page.getByRole('region', { name: 'Items', exact: true });
  await items.getByRole('button', { name: '+ Item', exact: true }).click();
  await page.getByLabel('Title', { exact: true }).fill('M17R Test Item');
  await page.getByLabel('Title', { exact: true }).press('Enter');
  const card = items.getByRole('button', { name: /^M17R Test Item/ });
  await card.waitFor();
  await items.getByRole('searchbox').fill('no matching results');
  await items.getByRole('button', { name: 'Clear search' }).click();
  await card.click();

  // Stale preview: a type edit between preview and creation blocks the creation.
  await openTemplateManager(page);
  await page.getByLabel('Choose template').selectOption('scientific-research');
  await page.getByLabel('Workspace name').fill('M17R Stale');
  for (const typeLabel of [
    'Research Question',
    'Hypothesis',
    'Experiment',
    'Result',
    'Reference',
  ]) {
    await page.getByLabel('Resolve ' + typeLabel, { exact: true }).selectOption('reuse');
  }
  await page.getByRole('button', { name: 'Preview Workspace', exact: true }).click();
  const stalePreview = page.getByRole('region', { name: 'Installation preview' });
  await stalePreview.waitFor();
  await plugin(page, () =>
    globalThis.app.plugins.plugins['thought-craft'].registry.updateType('result', {
      label: 'Outcome',
    }),
  );
  await stalePreview.getByRole('button', { name: 'Create Workspace', exact: true }).click();
  const staleError = page.getByRole('alert').filter({ hasText: 'Configuration changed' });
  await staleError.waitFor();
  steps.stalePreviewBlocked = (await workspaceByLabel(page, 'M17R Stale')) === null;
  assert.ok(steps.stalePreviewBlocked);
  await closeModals(page);

  // Independent variant with a distinct default name.
  await openTemplateManager(page);
  await page.getByLabel('Choose template').selectOption('scientific-research');
  await page.getByLabel('Resolve Hypothesis', { exact: true }).selectOption('create');
  steps.variantName = await page.getByLabel('Variant name').inputValue();
  assert.equal(steps.variantName, 'Hypothesis — Scientific Research');
  const { workspace: variantWorkspace } = await installSelected(page, 'M17R Variant', {
    'Research Question': 'reuse',
    Experiment: 'reuse',
    Result: 'reuse',
    Reference: 'reuse',
  });
  assert.ok(variantWorkspace.enabledEntityTypeIds.includes('scientific-research-hypothesis'));
  assert.ok(!variantWorkspace.enabledEntityTypeIds.includes('hypothesis'));
  await closeModals(page);

  // Shared type: the Item definition is used by two Workspaces.
  steps.sharedType = await sharedTypeApproval(page);

  // A sixth template, imported from a JSON file through the file input (no OS dialog).
  const sixth = join(folder, 'template-worldbuilding-m17r.json');
  await writeFile(sixth, JSON.stringify(worldbuilding, null, 2) + '\n');
  await openTemplateManager(page);
  await page.getByLabel('Import template JSON').setInputFiles(sixth);
  const importPreview = page.getByRole('region', { name: 'Catalogue preview' });
  await importPreview.getByRole('button', { name: 'Confirm catalogue change' }).click();
  await page
    .getByLabel('Choose template')
    .locator('option', { hasText: 'Worldbuilding (M17R fixture) · Community' })
    .waitFor({ state: 'attached' });
  await page.getByLabel('Choose template').selectOption('worldbuilding-m17r');
  const { workspace: world } = await installSelected(page, 'M17R World');
  steps.sixthTemplate = {
    collections: (world.collections ?? []).map((collection) => collection.label),
    relations: world.relationTypes.map((relation) => relation.id),
  };
  assert.deepEqual(steps.sixthTemplate.collections, ['Regions', 'Factions']);

  // Remove the imported template from the catalogue: only its file goes to the trash.
  const catalogueFile = 'Thoughtcraft/templates/community/template-worldbuilding-m17r.json';
  await page.getByRole('button', { name: 'Remove from catalogue…' }).click();
  const removal = page.getByRole('alertdialog', { name: 'Confirm template removal' });
  steps.removalFocus = await page.evaluate(() => document.activeElement?.textContent);
  await removal.getByRole('button', { name: 'Move to trash' }).click();
  await page.waitForFunction(
    (path) => globalThis.app.vault.getAbstractFileByPath(path) === null,
    catalogueFile,
  );
  steps.removal = await page.evaluate(async (label) => {
    const app = globalThis.app;
    const thoughtcraft = app.plugins.plugins['thought-craft'];
    return {
      workspaceKept: thoughtcraft.workspaces.getAll().some((w) => w.label === label),
      inVaultTrash: await app.vault.adapter.exists('.trash/template-worldbuilding-m17r.json'),
    };
  }, 'M17R World');
  assert.equal(steps.removalFocus, 'Cancel');
  assert.deepEqual(steps.removal, { workspaceKept: true, inVaultTrash: true });
  await closeModals(page);

  // Only the one created note may differ from the fixture.
  const after = await noteBytes(vault);
  for (const [path, bytes] of existing) assert.deepEqual(after.get(path), bytes, path);
  const added = [...after.keys()].filter((path) => !existing.has(path));
  assert.equal(added.length, 1);
  const created = String(after.get(added[0]));
  assert.match(created, new RegExp('bs_workspace: ' + opened.id));
  assert.match(created, /bs_type: item/);
  return { steps, created: added[0], unchangedNotes: existing.size };
}

async function itemLabel(page) {
  return page.evaluate(() =>
    globalThis.app.plugins.plugins['thought-craft'].registry.label('item'),
  );
}

/** M17C P1-2: an edit of a type reused by two Workspaces is announced and needs approval. */
async function sharedTypeApproval(page) {
  await requireWindowFocus(page);
  await page.evaluate(() =>
    globalThis.app.plugins.plugins['thought-craft'].openTypeManager('item'),
  );
  const usage = page.getByRole('note').filter({ hasText: 'Shared definition' });
  await usage.waitFor();
  const usageText = await usage.innerText();
  assert.match(usageText, /active Workspaces/);

  const before = await itemLabel(page);
  await page.getByLabel('Display name').fill('M17R Loot');
  await page.getByLabel('Display name').press('Enter');
  const confirmation = page.getByRole('alertdialog', { name: 'Confirm shared change' });
  await confirmation.waitFor();
  const focused = await page.evaluate(() => document.activeElement?.textContent);
  // Enter on the initially focused button must cancel, not apply.
  await page.keyboard.press('Enter');
  await confirmation.waitFor({ state: 'detached' });
  assert.equal(await itemLabel(page), before, 'Enter must not approve a shared change.');

  await page.getByRole('button', { name: 'Save type', exact: true }).click();
  await confirmation.getByRole('button', { name: /^Apply to \d+ Workspaces$/ }).click();
  await page.waitForFunction(
    () => globalThis.app.plugins.plugins['thought-craft'].registry.label('item') === 'M17R Loot',
  );
  await closeModals(page);
  return { usage: usageText, focused, labelBefore: before, labelAfter: await itemLabel(page) };
}

/** Saves a customised Workspace as a template in vault A and downloads its JSON. */
export async function exportFromFirstVault(page, vault, folder) {
  const existing = await noteBytes(vault);
  const label = TEMPLATE_PHASE_LABEL + ' Portable Game';
  const { workspace } = await installTemplate(page, 'game-design', label);
  await closeModals(page);

  // Customisation set up through the plugin API: a property, a relation and a native change.
  const setup = await page.evaluate(async (workspaceId) => {
    const thoughtcraft = globalThis.app.plugins.plugins['thought-craft'];
    await thoughtcraft.registry.addProperty('item', {
      key: 'weight',
      label: 'Weight',
      type: 'number',
      retired: false,
    });
    await thoughtcraft.registry.addProperty('idea', {
      key: 'mood',
      label: 'Mood',
      type: 'text',
      retired: false,
    });
    await thoughtcraft.workspaces.addRelationType(workspaceId, {
      id: 'crafted-from',
      label: 'Crafted from',
      sourceEntityTypeIds: ['item'],
      targetEntityTypeIds: ['item'],
    });
    await thoughtcraft.workspaces.setActive(workspaceId);
    return true;
  }, workspace.id);
  assert.ok(setup);

  // Notes and a Brainstorm position exist in the Workspace but must not be exported.
  await page.evaluate(() =>
    globalThis.app.commands.executeCommandById('thought-craft:open-collections'),
  );
  const overview = page.getByRole('region', { name: 'Collections overview' });
  await overview.getByRole('button', { name: /^Items/ }).click();
  const items = page.getByRole('region', { name: 'Items', exact: true });
  await items.getByRole('button', { name: '+ Item', exact: true }).click();
  await page.getByLabel('Title', { exact: true }).fill('Private Sword Notes');
  await page.getByLabel('Title', { exact: true }).press('Enter');
  await items.getByRole('button', { name: /^Private Sword Notes/ }).waitFor();
  const noteId = await page.evaluate(async (workspaceId) => {
    const thoughtcraft = globalThis.app.plugins.plugins['thought-craft'];
    const entity = thoughtcraft.entityIndex
      .getAll()
      .find((candidate) => candidate.title === 'Private Sword Notes');
    await thoughtcraft.boards.addEntity(workspaceId, entity.id, { x: 4321, y: 8765 });
    return entity.id;
  }, workspace.id);

  // Save as template through the interface.
  await requireWindowFocus(page);
  await page.evaluate(() =>
    globalThis.app.commands.executeCommandById('thought-craft:manage-templates'),
  );
  await page.getByPlaceholder('New template name').fill('Portable Game');
  await page.getByPlaceholder('New template name').press('Enter');
  const draft = page.getByRole('region', { name: 'Catalogue preview' });
  const warning = await draft.getByRole('note').innerText();
  assert.match(warning, /Idea \(names and properties\) are not included/);
  assert.doesNotMatch(warning, /any vault/);
  await draft.getByRole('button', { name: 'Confirm catalogue change' }).click();

  // Download through Export JSON into this case's evidence folder, without a save dialog.
  const browserSession = await page.context().browser().newBrowserCDPSession();
  await browserSession.send('Browser.setDownloadBehavior', {
    behavior: 'allow',
    downloadPath: folder,
    eventsEnabled: true,
  });
  await page.getByLabel('Choose template').selectOption('portable-game');
  await page.getByRole('button', { name: 'Export JSON', exact: true }).click();
  const downloaded = join(folder, 'template-portable-game.json');
  let text = null;
  for (let attempt = 0; attempt < 50 && text === null; attempt++) {
    text = await readFile(downloaded, 'utf8').catch(() => null);
    if (text === null) await delay(200);
  }
  assert.ok(text, 'Export JSON produced no file in the evidence folder.');
  await closeModals(page);

  const json = JSON.parse(text);
  const leaks = [
    noteId,
    'Private Sword Notes',
    '4321',
    '8765',
    workspace.id,
    vault,
    'bs_',
    'tc_id',
  ];
  const found = leaks.filter((value) => text.includes(value));
  assert.deepEqual(found, [], 'The exported template contains personal or technical data.');
  assert.deepEqual(
    json.types.find((type) => type.id === 'idea'),
    { id: 'idea', useBuiltin: true },
  );

  const after = await noteBytes(vault);
  for (const [path, bytes] of existing) assert.deepEqual(after.get(path), bytes, path);
  return {
    downloaded,
    bytes: Buffer.byteLength(text),
    types: json.types.map((type) => ('useBuiltin' in type ? type.id + ' (built-in)' : type.id)),
    relations: json.relations.map((relation) => relation.id),
    collections: json.collections.map((collection) => collection.label),
    checkedAbsent: leaks.length,
  };
}

/** Imports the downloaded JSON into vault B, whose capture folder differs, and installs it. */
export function importIntoSecondVault(templateFile) {
  return async (page, vault) => {
    const existing = await noteBytes(vault);
    const destination = await page.evaluate(async () => {
      const thoughtcraft = globalThis.app.plugins.plugins['thought-craft'];
      await thoughtcraft.updateSettings({
        ...thoughtcraft.settings,
        entitiesFolder: 'Notes/Inbox',
      });
      return {
        ideaFolder: thoughtcraft.registry.get('idea').folderName,
        ideaProperties: thoughtcraft.registry.get('idea').properties.length,
      };
    });
    assert.equal(destination.ideaFolder, 'Inbox');

    await openTemplateManager(page);
    await page.getByLabel('Import template JSON').setInputFiles(templateFile);
    const draft = page.getByRole('region', { name: 'Catalogue preview' });
    await draft.getByRole('button', { name: 'Confirm catalogue change' }).click();
    await page.getByLabel('Choose template').selectOption('portable-game');
    const { workspace } = await installSelected(page, 'Imported Portable Game');
    await closeModals(page);

    const structure = await page.evaluate((id) => {
      const thoughtcraft = globalThis.app.plugins.plugins['thought-craft'];
      const installed = thoughtcraft.workspaces.get(id);
      return {
        types: installed.enabledEntityTypeIds,
        relations: installed.relationTypes.map((relation) => relation.id),
        collections: (installed.collections ?? []).map((collection) => collection.label),
        itemProperties: thoughtcraft.registry.get('item').properties.map((p) => p.key),
        ideaFolder: thoughtcraft.registry.get('idea').folderName,
        ideaProperties: thoughtcraft.registry.get('idea').properties.map((p) => p.key),
      };
    }, workspace.id);
    assert.ok(structure.relations.includes('crafted-from'));
    assert.ok(structure.itemProperties.includes('weight'));
    assert.equal(structure.ideaFolder, 'Inbox');
    assert.deepEqual(structure.ideaProperties, []);

    const after = await noteBytes(vault);
    for (const [path, bytes] of existing) assert.deepEqual(after.get(path), bytes, path);
    assert.equal(after.size, existing.size);
    return { destination, structure };
  };
}
