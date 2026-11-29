import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const scenePath = 'A promise at the orchard.md';
const sceneId = 'dd88b164-14cd-4963-93aa-5069e6166e20';

export async function storyMatrix(page, vault, _, details) {
  const portable = details.name.startsWith('portable-');
  const mixed = details.name.endsWith('-mixed');
  const before = await readFile(join(vault, scenePath), 'utf8');
  assert.equal(/^tc_data_version: 2$/m.test(before), mixed);
  const dataPath = join(vault, '.obsidian/plugins/thought-craft/data.json');
  const technical = JSON.parse(await readFile(dataPath));
  assert.equal(technical.configVersion, portable ? 9 : 8);

  const story = page.locator('.tc-story:visible');
  await page.evaluate(() => globalThis.app.plugins.plugins['thought-craft'].showStory('overview'));
  const navigation = story.getByRole('navigation', { name: 'Story sections' });
  await navigation.getByRole('button', { name: 'Locations', exact: true }).waitFor();
  const switcher = story.getByRole('combobox', { name: 'Active workspace' });
  await switcher.selectOption('research');
  await page.waitForFunction(
    () => globalThis.app.plugins.plugins['thought-craft'].workspaces.getActive().id === 'research',
  );
  assert.deepEqual(
    await page.evaluate(
      () =>
        globalThis.app.plugins.plugins['thought-craft'].workspaces.getActive().enabledExperiences,
    ),
    [],
  );
  await page.evaluate(() =>
    globalThis.app.plugins.plugins['thought-craft'].workspaces.setActive('default'),
  );

  const plot = story.getByRole('region', { name: 'Plot Board' });
  await page.evaluate(() => globalThis.app.plugins.plugins['thought-craft'].showStory('plot'));
  await plot.getByRole('heading', { name: 'Plot', exact: true }).waitFor();
  const scene = plot.locator(`.tc-plot-scene[data-entity-id="${sceneId}"]`);
  const search = plot.getByRole('searchbox', { name: 'Search Plot scenes', exact: true });
  await search.fill('A promise at the orchard');
  await scene.waitFor();
  await search.fill('M16R No Matching Scene');
  await scene.waitFor({ state: 'hidden' });
  await search.fill('');
  await scene.waitFor();
  const threads = plot.locator('.tc-plot-threads');
  if (!(await threads.evaluate((element) => element.open)))
    await threads.locator('summary').click();
  await threads
    .getByRole('checkbox', { name: 'Select thread The stolen memory', exact: true })
    .check();
  await threads.getByRole('combobox', { name: 'Thread view mode' }).selectOption('filter');
  await threads
    .getByRole('region', { name: 'Progression of The stolen memory', exact: true })
    .waitFor();
  await threads.getByRole('button', { name: 'Show full Plot', exact: true }).click();

  const protections = await page.evaluate(
    async ({ path, id }) => {
      const app = globalThis.app;
      const plugin = app.plugins.plugins['thought-craft'];
      const boardBefore = plugin.boards.getBoard('default');
      const file = app.vault.getAbstractFileByPath(path);
      const read = app.vault.read;
      app.vault.read = (target) =>
        target === file
          ? Promise.reject(new Error('Injected M16R fixture read failure'))
          : read.call(app.vault, target);
      let missing;
      let boardDuringFailure;
      try {
        await plugin.repository.syncFile(file);
        missing = plugin.entityIndex.getById(id) === undefined;
        boardDuringFailure = plugin.boards.getBoard('default');
      } finally {
        app.vault.read = read;
        await plugin.repository.syncFile(file);
      }

      const duplicate = await app.vault.create(
        'M16R Duplicate Scene.md',
        await app.vault.read(file),
      );
      let conflict;
      let refused;
      let duplicateUnchanged;
      try {
        await plugin.repository.syncFile(duplicate);
        conflict = plugin.entityIndex.describeConflicts().join('\n');
        try {
          await plugin.repository.renameEntity(id, 'M16R Forbidden Rename');
        } catch (error) {
          refused = error.message;
        }
        duplicateUnchanged = (await app.vault.read(file)) === (await app.vault.read(duplicate));
      } finally {
        await app.vault.trash(duplicate, false);
        await plugin.repository.syncFile(file);
      }
      return {
        missing,
        boardBefore,
        boardDuringFailure,
        conflict,
        refused,
        duplicateUnchanged,
        recovered: plugin.entityIndex.getById(id)?.filePath,
        boardAfter: plugin.boards.getBoard('default'),
      };
    },
    { path: scenePath, id: sceneId },
  );
  assert.equal(protections.missing, true);
  assert.ok(protections.boardBefore.nodes[sceneId]);
  assert.deepEqual(protections.boardDuringFailure, protections.boardBefore);
  assert.match(protections.conflict, /M16R Duplicate Scene\.md/);
  assert.match(protections.refused, /duplicate|UUID|claims|conflict|ambiguous/i);
  assert.equal(protections.duplicateUnchanged, true);
  assert.equal(protections.recovered, scenePath);
  assert.deepEqual(protections.boardAfter, protections.boardBefore);
  assert.equal(await readFile(join(vault, scenePath), 'utf8'), before);
  let externalChange;
  if (portable) {
    const project = join(vault, 'Thoughtcraft/project.json');
    const prior = await readFile(project, 'utf8');
    const external = prior + '\n';
    await writeFile(project, external);
    try {
      externalChange = await page.evaluate(async () => {
        try {
          await globalThis.app.plugins.plugins['thought-craft'].boards.setViewport('default', {
            x: 73,
            y: 49,
            zoom: 1.1,
          });
        } catch (error) {
          return error.message;
        }
      });
      assert.match(externalChange, /configuration changed|reload before editing/i);
      assert.equal(await readFile(project, 'utf8'), external);
    } finally {
      await writeFile(project, prior);
    }
  }
  return { portable, mixed, search: 'passed', threads: 'passed', protections, externalChange };
}

export async function portableMigration(page, vault) {
  const config = join(vault, '.obsidian/plugins/thought-craft/data.json');
  const original = await readFile(config, 'utf8');
  const note = await readFile(join(vault, scenePath), 'utf8');
  const project = join(vault, 'Thoughtcraft/project.json');
  const runCommand = async (operation) => {
    await page.evaluate(
      (id) =>
        globalThis.app.commands.executeCommandById('thought-craft:portable-configuration-' + id),
      operation,
    );
    const modal = page.locator('.modal-container:visible').filter({
      has: page.getByText('Thoughtcraft portable configuration', { exact: true }),
    });
    await modal.getByRole('button', { name: 'Review plan' }).click();
    const confirm = modal.getByRole('button', { name: 'Confirm', exact: true });
    await modal.locator('button:enabled').filter({ hasText: 'Confirm' }).waitFor();
    return { modal, confirm };
  };
  assert.equal(JSON.parse(original).configVersion, 8);
  const migration = await runCommand('migrate');
  await migration.modal
    .getByRole('status')
    .filter({ hasText: /Digest/ })
    .waitFor();
  assert.equal(await readFile(config, 'utf8'), original);
  await assert.rejects(readFile(project), { code: 'ENOENT' });
  await page.evaluate(() => {
    const vault = globalThis.app.vault;
    globalThis.m16rOriginalCreate = vault.create;
    vault.create = (path, ...args) =>
      path === 'Thoughtcraft/project.json'
        ? Promise.reject(new Error('Injected M16R failure after journal'))
        : globalThis.m16rOriginalCreate.call(vault, path, ...args);
  });
  try {
    await migration.confirm.click();
    await migration.modal
      .getByRole('status')
      .filter({ hasText: /Injected M16R/ })
      .waitFor();
    assert.equal(await readFile(config, 'utf8'), original);
    await assert.rejects(readFile(project), { code: 'ENOENT' });
  } finally {
    await page.evaluate(() => {
      globalThis.app.vault.create = globalThis.m16rOriginalCreate;
      delete globalThis.m16rOriginalCreate;
    });
  }
  const journalPath = join(vault, 'Thoughtcraft/m15-migration.json');
  const journal = await readFile(journalPath, 'utf8');
  assert.equal(JSON.parse(journal).original, original);
  await migration.modal.getByRole('button', { name: 'Review plan' }).click();
  await migration.confirm.click();
  await migration.modal
    .getByRole('status')
    .filter({ hasText: /Verified/ })
    .waitFor();
  assert.equal(JSON.parse(await readFile(config)).configVersion, 9);
  const activeProject = await readFile(project, 'utf8');
  assert.equal(await readFile(journalPath, 'utf8'), journal);
  assert.equal(await readFile(join(vault, scenePath), 'utf8'), note);
  await page.keyboard.press('Escape');
  await migration.modal.waitFor({ state: 'hidden' });

  const restoration = await runCommand('restore');
  await restoration.confirm.click();
  await restoration.modal
    .getByRole('status')
    .filter({ hasText: /Verified/ })
    .waitFor();
  assert.equal(await readFile(config, 'utf8'), original);
  assert.equal(await readFile(join(vault, scenePath), 'utf8'), note);
  await assert.rejects(readFile(project), { code: 'ENOENT' });
  return {
    preview: 'no writes',
    interruption: 'journal retained and exact plan resumed',
    projectBytes: Buffer.byteLength(activeProject),
    configRestored: true,
    sceneUnchanged: true,
  };
}
