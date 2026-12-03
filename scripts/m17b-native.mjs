/* SPDX-License-Identifier: MPL-2.0 */

import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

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

export async function templateAcceptance(page, vault) {
  const label = 'M17B Game Design';
  const existing = await noteBytes(vault);
  await page.evaluate(async () => {
    const app = globalThis.app;
    const inbox = app.workspace.getLeaf('tab');
    await inbox.setViewState({ type: 'thought-craft-inbox', active: true });
    const board = app.workspace.getLeaf('split', 'vertical');
    await board.setViewState({ type: 'thought-craft-brainstorm', active: true });
    app.commands.executeCommandById('thought-craft:manage-templates');
  });
  await page.getByLabel('Choose template').selectOption('game-design');
  await page.getByLabel('Workspace name').fill(label);
  await page.getByRole('button', { name: 'Preview Workspace', exact: true }).click();
  const preview = page.getByRole('region', { name: 'Installation preview' });
  await preview.waitFor();
  await preview.getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.equal(
    await page.evaluate(
      (label) =>
        globalThis.app.plugins.plugins['thought-craft'].workspaces
          .getAll()
          .some((workspace) => workspace.label === label),
      label,
    ),
    false,
  );
  await page.getByRole('button', { name: 'Preview Workspace', exact: true }).click();
  await preview.getByRole('button', { name: 'Create Workspace', exact: true }).click();
  await page.waitForFunction(
    (label) =>
      globalThis.app.plugins.plugins['thought-craft'].workspaces
        .getAll()
        .some((workspace) => workspace.label === label),
    label,
  );
  assert.deepEqual(await noteBytes(vault), existing);
  await page.keyboard.press('Escape');
  for (const panel of ['.tc-inbox:visible', '.tc-brainstorm:visible']) {
    await page
      .locator(panel)
      .getByRole('combobox', { name: 'Active workspace' })
      .getByRole('option', { name: label, exact: true })
      .waitFor({ state: 'attached' });
  }

  const workspace = await page.evaluate(async (label) => {
    const app = globalThis.app;
    const plugin = app.plugins.plugins['thought-craft'];
    const item = plugin.workspaces.getAll().find((workspace) => workspace.label === label);
    await plugin.workspaces.setActive(item.id);
    app.commands.executeCommandById('thought-craft:open-collections');
    return item;
  }, label);
  const overview = page.getByRole('region', { name: 'Collections overview' });
  await overview.getByRole('button', { name: /^Items/ }).click();
  const collection = page.getByRole('region', { name: 'Items', exact: true });
  await collection.getByRole('button', { name: '+ Item', exact: true }).click();
  await page.getByLabel('Title', { exact: true }).fill('M17B Test Item');
  await page.getByLabel('Title', { exact: true }).press('Enter');
  // Anchor the name: the card's action menu is labelled "Actions for M17B Test Item".
  const card = collection.getByRole('button', { name: /^M17B Test Item/ });
  await card.waitFor();
  await collection.getByRole('searchbox').fill('no matching results');
  await collection.getByRole('button', { name: 'Clear search' }).click();
  await card.click();

  const after = await noteBytes(vault);
  assert.equal(after.size, existing.size + 1);
  for (const [path, bytes] of existing) assert.deepEqual(after.get(path), bytes);
  const created = [...after].find(([path]) => !existing.has(path));
  assert.ok(created);
  assert.match(String(created[1]), new RegExp('bs_workspace: ' + workspace.id));
  assert.match(String(created[1]), /bs_type: item/);

  const shared = await sharedTypeAcceptance(page, label);
  assert.deepEqual(await noteBytes(vault), after);
  return {
    workspace: workspace.id,
    collections: workspace.collections,
    created: created[0],
    unchangedNotes: existing.size,
    shared,
  };
}

function itemLabel(page) {
  return page.evaluate(() =>
    globalThis.app.plugins.plugins['thought-craft'].registry.label('item'),
  );
}

/** M17C P1-2: an edit of a type reused by two Workspaces is announced and needs approval. */
async function sharedTypeAcceptance(page, firstLabel) {
  const secondLabel = 'M17C Shared Game';
  await page.keyboard.press('Escape');
  await page.evaluate(() =>
    globalThis.app.commands.executeCommandById('thought-craft:manage-templates'),
  );
  await page.getByLabel('Choose template').selectOption('game-design');
  await page.getByLabel('Workspace name').fill(secondLabel);
  const resolvers = page.getByLabel('Resolve type');
  const conflicts = await resolvers.count();
  assert.ok(conflicts > 0, 'The second installation must ask how to resolve existing types.');
  for (let index = 0; index < conflicts; index++) {
    await resolvers.nth(index).selectOption('reuse');
  }
  await page.getByRole('button', { name: 'Preview Workspace', exact: true }).click();
  const preview = page.getByRole('region', { name: 'Installation preview' });
  await preview
    .getByText('shared with ' + firstLabel, { exact: false })
    .first()
    .waitFor();
  await preview.getByRole('note').waitFor();
  await preview.getByRole('button', { name: 'Create Workspace', exact: true }).click();
  await page.waitForFunction(
    (label) =>
      globalThis.app.plugins.plugins['thought-craft'].workspaces
        .getAll()
        .some((workspace) => workspace.label === label),
    secondLabel,
  );
  await page.keyboard.press('Escape');

  await page.evaluate(() =>
    globalThis.app.plugins.plugins['thought-craft'].openTypeManager('item'),
  );
  const usage = page.getByRole('note').filter({ hasText: 'Shared definition' });
  await usage.waitFor();
  const usageText = await usage.innerText();
  assert.match(usageText, /2 Workspaces/);

  const before = await itemLabel(page);
  await page.getByLabel('Display name').fill('M17C Loot');
  await page.getByRole('button', { name: 'Save type', exact: true }).click();
  const confirmation = page.getByRole('alertdialog', { name: 'Confirm shared change' });
  await confirmation.waitFor();
  assert.equal(await itemLabel(page), before, 'Nothing is saved before approval.');
  await confirmation.getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.equal(await itemLabel(page), before, 'Cancel leaves the definition unchanged.');

  await page.getByRole('button', { name: 'Save type', exact: true }).click();
  await confirmation.getByRole('button', { name: 'Apply to 2 Workspaces', exact: true }).click();
  await page.waitForFunction(
    () => globalThis.app.plugins.plugins['thought-craft'].registry.label('item') === 'M17C Loot',
  );
  await page.keyboard.press('Escape');
  return { usage: usageText, labelBefore: before, labelAfter: await itemLabel(page) };
}
