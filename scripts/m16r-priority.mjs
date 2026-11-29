import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

function noteCount(page) {
  return page.evaluate(() => globalThis.app.vault.getMarkdownFiles().length);
}

async function exactLocation(page, vault, title, initialCount, body) {
  const entries = await page.evaluate((target) => {
    const plugin = globalThis.app.plugins.plugins['thought-craft'];
    return plugin.entityIndex.getAll().filter((entity) => entity.title === target);
  }, title);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].type, 'location');
  assert.equal(await noteCount(page), initialCount + 1);
  const stored = await readFile(join(vault, entries[0].filePath), 'utf8');
  assert.match(stored, /^bs_type: location$/m);
  assert.ok(stored.replaceAll('\r\n', '\n').includes(body));
  return entries[0];
}

export async function location(page, vault, folder) {
  const showLocations = async () => {
    await page.evaluate(() =>
      globalThis.app.plugins.plugins['thought-craft'].showStory('location'),
    );
    await page
      .locator('.tc-story:visible')
      .getByRole('button', { name: '+ Location', exact: true })
      .waitFor();
  };
  const dialog = page.locator('.tc-story-create-modal');
  const openings = [];
  const open = async () => {
    await showLocations();
    const button = page
      .locator('.tc-story:visible .tc-story-collection-header')
      .getByRole('button', { name: '+ Location', exact: true });
    const observe = () =>
      page.evaluate(() => {
        const app = globalThis.app;
        const plugin = app.plugins.plugins['thought-craft'];
        const current = plugin.storyDialog;
        return {
          windowFocused: document.hasFocus(),
          activeWorkspace: plugin.workspaces.getActive().id,
          storyDialogPresent: Boolean(current),
          storyDialogOpen: current?.modalEl?.isConnected ?? false,
          modals: [...document.querySelectorAll('.modal-title')].map((node) => node.textContent),
          notices: [...document.querySelectorAll('.notice')].map((node) => node.textContent),
          events: globalThis.m16rLocationEvents,
        };
      });
    const log = join(folder, 'location-openings.json');
    const attempt = { sequence: openings.length + 1 };
    openings.push(attempt);
    await button.evaluate((node) => {
      globalThis.m16rLocationEvents = [];
      node.addEventListener(
        'click',
        (event) => {
          globalThis.m16rLocationEvents.push({ type: event.type, trusted: event.isTrusted });
        },
        { once: true },
      );
    });
    try {
      await button.click();
      try {
        await dialog.waitFor({ timeout: 2500 });
        attempt.openedWith = 'click';
      } catch (error) {
        attempt.afterClick = await observe();
        attempt.clickError = error.message;
        if (attempt.afterClick.storyDialogPresent || attempt.afterClick.modals.length) throw error;
        await button.press('Space');
        await dialog.waitFor({ timeout: 2500 });
        attempt.openedWith = 'Space';
      }
    } finally {
      attempt.lastState = await observe();
      await writeFile(log, JSON.stringify(openings, null, 2) + '\n');
    }
  };
  const title = dialog.getByRole('textbox', { name: 'Title', exact: true });
  const notes = dialog.getByRole('textbox', { name: 'Initial notes (optional)', exact: true });
  const initial = await noteCount(page);
  await open();
  await title.press('Enter');
  assert.equal(await title.evaluate((field) => field.validity.valueMissing), true);
  assert.equal(await noteCount(page), initial);
  await title.fill('M16R Cancel this location');
  await title.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await noteCount(page), initial);

  await open();
  await title.fill('M16R Location Enter');
  await notes.fill('First line');
  await notes.press('End');
  await notes.press('Enter');
  await page.keyboard.type('Second line');
  assert.equal(await notes.inputValue(), 'First line\nSecond line');
  assert.equal(await noteCount(page), initial);
  await title.focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await dialog.waitFor({ state: 'hidden' });
  const enter = await exactLocation(
    page,
    vault,
    'M16R Location Enter',
    initial,
    'First line\nSecond line',
  );
  await showLocations();
  await page
    .locator('.tc-story:visible')
    .getByRole('button', { name: /^M16R Location Enter/ })
    .waitFor();

  await open();
  await title.fill('M16R Location Button');
  await notes.fill('Created by button.');
  await dialog.getByRole('button', { name: 'Create', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  const button = await exactLocation(
    page,
    vault,
    'M16R Location Button',
    initial + 1,
    'Created by button.',
  );
  await page.screenshot({ path: join(folder, 'location-card.png') });
  await page
    .locator('.tc-focus:visible')
    .getByRole('button', { name: 'Create from…', exact: true })
    .click();
  const create = page.locator('.tc-create-from-modal');
  await create.getByRole('combobox', { name: 'Entity type' }).selectOption('location');
  const related = create.getByRole('textbox', { name: 'Title', exact: true });
  await related.fill('M16R Related Location');
  await create
    .getByRole('textbox', { name: 'Initial content (optional)' })
    .fill('From a location.');
  await related.press('Enter');
  await create.waitFor({ state: 'hidden' });
  const from = await exactLocation(
    page,
    vault,
    'M16R Related Location',
    initial + 2,
    'From a location.',
  );
  assert.ok(from.relations.some((relation) => relation.targetEntityId === button.id));

  await page.evaluate(() => globalThis.app.plugins.plugins['thought-craft'].showStory('plot'));
  const plot = page
    .getByRole('region', { name: 'Plot Board', exact: true })
    .filter({ visible: true });
  const sectionActions = plot.getByRole('button', { name: /^Section actions for/ }).first();
  await sectionActions.focus();
  await page.keyboard.press('Enter');
  await page.locator('.menu:visible').getByText('Rename', { exact: true }).click();
  const rename = page.locator('.tc-plot-dialog');
  const name = rename.getByRole('textbox', { name: 'Name', exact: true });
  const previousTitle = await name.inputValue();
  await name.fill('M16R Renamed Section');
  await name.press('Enter');
  await rename.waitFor({ state: 'hidden' });
  await plot.getByText('M16R Renamed Section', { exact: true }).waitFor();
  assert.equal(await noteCount(page), initial + 3);
  return {
    enter: enter.filePath,
    button: button.filePath,
    createFrom: from.filePath,
    previousTitle,
    emptyTitle: 'passed',
    escape: 'passed',
    heldEnter: 'passed',
    multiline: 'passed',
    modalOpenings: openings.map(({ openedWith }) => openedWith),
  };
}

async function assertSelectors(page, label) {
  const values = await page.evaluate((expected) => {
    return ['.tc-inbox', '.tc-brainstorm'].map((selector) => {
      const select = document.querySelector(selector + ' select[aria-label="Active workspace"]');
      return [...select.options].some((option) => option.text === expected);
    });
  }, label);
  assert.deepEqual(values, [true, true], 'Both mounted selectors must contain ' + label);
}

export async function workspaces(page, vault, folder) {
  await page.evaluate(async () => {
    const app = globalThis.app;
    const inbox = app.workspace.getLeaf('tab');
    await inbox.setViewState({ type: 'thought-craft-inbox', active: true });
    const board = app.workspace.getLeaf('split', 'vertical');
    await board.setViewState({ type: 'thought-craft-brainstorm', active: true });
  });
  const inbox = page
    .locator('.tc-inbox:visible')
    .getByRole('combobox', { name: 'Active workspace' });
  const board = page
    .locator('.tc-brainstorm:visible')
    .getByRole('combobox', { name: 'Active workspace' });
  await inbox.waitFor();
  await board.waitFor();
  const found = await page.evaluate(
    () => globalThis.app.plugins.plugins['thought-craft'].workspaces.getAll().length,
  );
  assert.equal(found, 1);
  const modal = page.locator('.tc-workspace-manager');
  const input = modal.getByRole('textbox', { name: 'Name', exact: true });
  await page
    .locator('.tc-inbox:visible')
    .getByRole('button', { name: 'Manage workspaces' })
    .click();
  for (const [label, story] of [
    ['M16R Research', false],
    ['M16R Narrative', true],
  ]) {
    await modal.getByRole('button', { name: '+ Create workspace', exact: true }).click();
    await input.fill(label);
    if (story) await modal.getByRole('checkbox', { name: 'Story', exact: true }).check();
    await modal.getByRole('button', { name: 'Create workspace', exact: true }).click();
    await modal.getByRole('heading', { name: label, exact: true }).waitFor();
    await assertSelectors(page, label);
  }
  await input.fill('M16R Narrative Renamed');
  await modal.getByRole('button', { name: 'Save workspace', exact: true }).click();
  await modal.getByRole('heading', { name: 'M16R Narrative Renamed', exact: true }).waitFor();
  await assertSelectors(page, 'M16R Narrative Renamed');
  await page.keyboard.press('Escape');
  await modal.waitFor({ state: 'hidden' });
  for (const [label, experience] of [
    ['M16R Research', []],
    ['M16R Narrative Renamed', ['story']],
  ]) {
    const id = await inbox.getByRole('option', { name: label, exact: true }).getAttribute('value');
    await inbox.selectOption(id);
    await page.waitForFunction((value) => {
      const select = document.querySelector('.tc-brainstorm select[aria-label="Active workspace"]');
      return select?.value === value;
    }, id);
    assert.equal(await board.inputValue(), id);
    const enabled = await page.evaluate(
      () =>
        globalThis.app.plugins.plugins['thought-craft'].workspaces.getActive().enabledExperiences,
    );
    assert.deepEqual(enabled, experience);
  }
  await page.screenshot({ path: join(folder, 'both-workspace-selectors.png') });
  const data = JSON.parse(await readFile(join(vault, '.obsidian/plugins/thought-craft/data.json')));
  assert.equal(data.activeWorkspaceId, await board.inputValue());
  return { activeWorkspaceId: data.activeWorkspaceId, selectors: 2, created: 2 };
}
