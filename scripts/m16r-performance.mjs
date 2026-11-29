import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';

const sceneId = 'dd88b164-14cd-4963-93aa-5069e6166e20';

function nextPaint(page) {
  return page.evaluate(
    () =>
      new Promise((done) =>
        globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(done)),
      ),
  );
}

async function measure(page, action) {
  const start = performance.now();
  await action();
  await nextPaint(page);
  return Math.round(performance.now() - start);
}

export async function volume(page, _vault, folder) {
  const results = {};
  async function checkpoint(values) {
    Object.assign(results, values);
    await writeFile(
      join(folder, 'volume-checkpoints.json'),
      JSON.stringify(results, null, 2) + '\n',
    );
  }
  const counts = await page.evaluate(() => {
    const app = globalThis.app;
    const entities = app.plugins.plugins['thought-craft'].entityIndex.getAll();
    return {
      notes: app.vault.getMarkdownFiles().length,
      scenes: entities.filter((entity) => entity.type === 'scene').length,
      threads: entities.filter((entity) => entity.type === 'plot-thread').length,
    };
  });
  assert.deepEqual(counts, { notes: 25000, scenes: 500, threads: 100 });

  await checkpoint({ counts });
  const rebuildMs = [];
  for (let run = 0; run < 3; run++) {
    rebuildMs.push(
      await page.evaluate(async () => {
        const started = globalThis.performance.now();
        await globalThis.app.plugins.plugins['thought-craft'].repository.rebuild();
        return Math.round(globalThis.performance.now() - started);
      }),
    );
  }
  await checkpoint({ rebuildMs });
  const plot = page.locator('.tc-story:visible').getByRole('region', { name: 'Plot Board' });
  const threads = plot.locator('.tc-plot-threads');
  const openPlotMs = await measure(page, async () => {
    await page.evaluate(() => globalThis.app.plugins.plugins['thought-craft'].showStory('plot'));
    await plot.getByRole('heading', { name: 'Plot', exact: true }).waitFor();
  });
  const openThreadsMs = await measure(page, async () => {
    if (!(await threads.evaluate((element) => element.open)))
      await threads.locator('summary').click();
    await threads.getByRole('checkbox', { name: 'Select thread Thread 2', exact: true }).waitFor();
  });
  await checkpoint({ openPlotMs, openThreadsMs });
  const search = plot.getByRole('searchbox', { name: 'Search Plot scenes' });
  const searchesMs = [];
  const filtersMs = [];
  for (let run = 0; run < 3; run++) {
    searchesMs.push(
      await measure(page, async () => {
        await search.fill('Scene 499');
        await plot.locator('.tc-plot-title').getByText('Scene 499', { exact: true }).waitFor();
      }),
    );
    await checkpoint({ searchesMs });
    await search.fill('');
    filtersMs.push(
      await measure(page, async () => {
        await threads
          .getByRole('checkbox', { name: 'Select thread Thread 2', exact: true })
          .check();
        await threads.getByRole('combobox', { name: 'Thread view mode' }).selectOption('filter');
        await threads
          .getByRole('region', { name: 'Progression of Thread 2', exact: true })
          .waitFor();
      }),
    );
    await checkpoint({ filtersMs });
    await threads.getByRole('button', { name: 'Show full Plot', exact: true }).click();
    await threads.getByRole('combobox', { name: 'Thread view mode' }).selectOption('highlight');
  }
  return { counts, rebuildMs, openPlotMs, openThreadsMs, searchesMs, filtersMs };
}

async function watchWrites(file) {
  const child = spawn(
    'inotifywait',
    ['-m', '-e', 'close_write,moved_to', '--format', '%e|%f', dirname(file)],
    { env: { ...process.env, LC_ALL: 'C' }, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  const events = [];
  let incomplete = '';
  child.stdout.on('data', (data) => {
    const lines = (incomplete + data).split('\n');
    incomplete = lines.pop();
    for (const row of lines) {
      const [type, name] = row.split('|');
      if (name === basename(file)) events.push(type);
    }
  });
  const ready = new Promise((resolveReady, rejectReady) => {
    let diagnostics = '';
    child.once('error', rejectReady);
    child.once('exit', (code) => rejectReady(new Error('inotifywait stopped: ' + code)));
    child.stderr.on('data', (data) => {
      diagnostics += data;
      if (diagnostics.includes('Watches established')) resolveReady();
    });
  });
  try {
    await Promise.race([
      ready,
      delay(3000).then(() => {
        throw new Error('No inotify watch.');
      }),
    ]);
    return { events, close: () => child.kill('SIGTERM') };
  } catch (error) {
    child.kill('SIGTERM');
    throw error;
  }
}

export async function boardGestures(page, vault, folder, details) {
  const config = join(
    vault,
    details.name.startsWith('portable-')
      ? 'Thoughtcraft/project.json'
      : '.obsidian/plugins/thought-craft/data.json',
  );
  const originalScene = await readFile(join(vault, 'A promise at the orchard.md'), 'utf8');
  await page.evaluate(() => globalThis.app.plugins.plugins['thought-craft'].showBrainstorm());
  const board = page.locator('.tc-brainstorm:visible');
  const card = board.locator(`[data-entity-id="${sceneId}"] h3`);
  await card.waitFor();
  await board.getByRole('button', { name: 'Fit', exact: true }).click();
  await nextPaint(page);
  await delay(450);
  const watcher = await watchWrites(config);
  const steps = [];
  async function gesture(name, action) {
    const before = await readFile(config, 'utf8');
    const start = watcher.events.length;
    await action();
    for (let attempt = 0; attempt < 30 && before === (await readFile(config, 'utf8')); attempt++) {
      await delay(100);
    }
    await delay(450);
    const after = await readFile(config, 'utf8');
    assert.notEqual(after, before, 'The gesture should persist changed configuration.');
    const observed = watcher.events.slice(start);
    assert.ok(observed.length, 'The changed file should produce an inotify event.');
    steps.push({ name, observedEvents: observed });
  }
  try {
    for (let repetition = 0; repetition < 3; repetition++) {
      await gesture('card drag', async () => {
        const point = await card.boundingBox();
        assert.ok(point);
        const x = point.x + point.width / 2;
        const y = point.y + point.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + (repetition % 2 === 0 ? 45 : -45), y + 5, { steps: 15 });
        await page.mouse.up();
      });
      await gesture('zoom', async () =>
        board
          .getByRole('button', {
            name: repetition === 1 ? 'Zoom out' : 'Zoom in',
            exact: true,
          })
          .click(),
      );
    }
  } finally {
    watcher.close();
    await writeFile(join(folder, 'brainstorm-events.json'), JSON.stringify(steps, null, 2));
  }
  assert.equal(await readFile(join(vault, 'A promise at the orchard.md'), 'utf8'), originalScene);
  return { gestures: steps, sceneUnchanged: true };
}
