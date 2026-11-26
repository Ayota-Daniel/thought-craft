import { pinTestRuntime } from './test-runtime.mjs';
// M12B visual capture against a real, isolated Obsidian process (Linux).
//
// It seeds a disposable test vault with clearly fictional sample notes, opens
// each Thoughtcraft view in light and dark at two pane sizes, and saves
// screenshots. It also proves that browsing writes nothing: every vault file
// is hashed after the index is ready and again after all views were visited.
//
// Usage: node scripts/redesign-screenshots.mjs <output-folder> [plugin-folder]
// plugin-folder defaults to the repository root (main.js, manifest.json, styles.css).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(process.argv[2] ?? join(root, '.artifacts', 'm12b-screenshots'));
const pluginSource = resolve(process.argv[3] ?? root);
const run = resolve(root, '.artifacts', `m12b-shots-${Date.now()}`);
const vault = join(run, 'vault');
const profile = join(run, 'profile');
const pluginFolder = join(vault, '.obsidian', 'plugins', 'thought-craft');
const plugin = "app.plugins.plugins['thought-craft']";
const delay = (ms) => new Promise((done) => setTimeout(done, ms));

const SIZES = [
  { name: 'wide', width: 1440, height: 1000 },
  { name: 'narrow', width: 760, height: 900 },
];
const THEMES = ['light', 'dark'];

/* ---------- Sample notes (fictional, for this disposable vault only) ---------- */

const ids = {
  story: 'default',
  garden: 'garden',
  maya: '11111111-1111-4111-8111-111111111111',
  eli: '22222222-2222-4222-8222-222222222222',
  orchard: '33333333-3333-4333-8333-333333333333',
  station: '44444444-4444-4444-8444-444444444444',
  actOne: '55555555-5555-4555-8555-555555555555',
  actTwo: '66666666-6666-4666-8666-666666666666',
  mystery: '77777777-7777-4777-8777-777777777777',
  bond: '88888888-8888-4888-8888-888888888888',
  scene1: 'a1111111-1111-4111-8111-111111111111',
  scene2: 'a2222222-2222-4222-8222-222222222222',
  scene3: 'a3333333-3333-4333-8333-333333333333',
  scene4: 'a4444444-4444-4444-8444-444444444444',
  scene5: 'a5555555-5555-4555-8555-555555555555',
  loose: 'a6666666-6666-4666-8666-666666666666',
  idea1: 'b1111111-1111-4111-8111-111111111111',
  idea2: 'b2222222-2222-4222-8222-222222222222',
  idea3: 'b3333333-3333-4333-8333-333333333333',
  idea4: 'b4444444-4444-4444-8444-444444444444',
  idea5: 'b5555555-5555-4555-8555-555555555555',
};

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

let relationCounter = 0;
function relation(type, target) {
  relationCounter += 1;
  const suffix = String(relationCounter).padStart(12, '0');
  return [
    `  - id: c0000000-0000-4000-8000-${suffix}`,
    `    type: ${type}`,
    `    target_entity_id: ${target}`,
    `    created_at: '${daysAgo(3)}'`,
  ].join('\n');
}

function note({ id, type, workspace, created, story, relations = [], body = '' }) {
  const lines = [
    '---',
    `bs_id: ${id}`,
    `bs_type: ${type}`,
    `bs_workspace: ${workspace}`,
    `bs_status: ${type === 'idea' ? 'inbox' : 'exploring'}`,
    `bs_created: '${created}'`,
    `bs_updated: '${created}'`,
  ];
  if (story) {
    lines.push('bs_story:');
    if (story.section) lines.push(`  section_id: ${story.section}`);
    lines.push(`  order: ${story.order}`);
  }
  if (relations.length) {
    lines.push('bs_relations:', ...relations);
  }
  lines.push('---', '', body || 'Sample note for the M12B screenshots.', '');
  return lines.join('\n');
}

const notes = [
  [
    'Ideas/A train that only runs at dawn.md',
    { id: ids.idea1, type: 'idea', workspace: ids.story, created: daysAgo(0) },
  ],
  [
    'Ideas/What if memories had a weight.md',
    {
      id: ids.idea2,
      type: 'idea',
      workspace: ids.story,
      created: daysAgo(0),
      relations: [relation('related-to', ids.maya)],
    },
  ],
  [
    'Ideas/The orchard remembers every visitor.md',
    { id: ids.idea3, type: 'idea', workspace: ids.story, created: daysAgo(1) },
  ],
  [
    'Ideas/Letters left on the platform.md',
    { id: ids.idea4, type: 'idea', workspace: ids.story, created: daysAgo(4) },
  ],
  [
    'Ideas/Compost tea for the tomatoes.md',
    { id: ids.idea5, type: 'idea', workspace: ids.garden, created: daysAgo(2) },
  ],
  [
    'Story/Maya.md',
    {
      id: ids.maya,
      type: 'character',
      workspace: ids.story,
      created: daysAgo(9),
      relations: [relation('related-to', ids.orchard)],
    },
  ],
  ['Story/Eli.md', { id: ids.eli, type: 'character', workspace: ids.story, created: daysAgo(8) }],
  [
    'Story/The Glass Orchard.md',
    { id: ids.orchard, type: 'location', workspace: ids.story, created: daysAgo(8) },
  ],
  [
    'Story/The night station.md',
    { id: ids.station, type: 'location', workspace: ids.story, created: daysAgo(7) },
  ],
  [
    'Story/Act I.md',
    {
      id: ids.actOne,
      type: 'story-section',
      workspace: ids.story,
      created: daysAgo(10),
      story: { order: 1000 },
    },
  ],
  [
    'Story/Act II.md',
    {
      id: ids.actTwo,
      type: 'story-section',
      workspace: ids.story,
      created: daysAgo(10),
      story: { order: 2000 },
    },
  ],
  [
    'Story/The missing ticket.md',
    { id: ids.mystery, type: 'plot-thread', workspace: ids.story, created: daysAgo(6) },
  ],
  [
    'Story/Maya and Eli.md',
    { id: ids.bond, type: 'plot-thread', workspace: ids.story, created: daysAgo(6) },
  ],
  [
    'Story/Arrival at dawn.md',
    {
      id: ids.scene1,
      type: 'scene',
      workspace: ids.story,
      created: daysAgo(5),
      story: { section: ids.actOne, order: 1000 },
      relations: [relation('related-to', ids.mystery), relation('related-to', ids.maya)],
    },
  ],
  [
    'Story/The forgotten platform.md',
    {
      id: ids.scene2,
      type: 'scene',
      workspace: ids.story,
      created: daysAgo(5),
      story: { section: ids.actOne, order: 2000 },
      relations: [relation('related-to', ids.bond)],
    },
  ],
  [
    'Story/A ticket in the snow.md',
    {
      id: ids.scene3,
      type: 'scene',
      workspace: ids.story,
      created: daysAgo(4),
      story: { section: ids.actOne, order: 3000 },
    },
  ],
  [
    'Story/Into the orchard.md',
    {
      id: ids.scene4,
      type: 'scene',
      workspace: ids.story,
      created: daysAgo(3),
      story: { section: ids.actTwo, order: 1000 },
      relations: [relation('related-to', ids.mystery), relation('related-to', ids.bond)],
    },
  ],
  [
    'Story/The confrontation.md',
    {
      id: ids.scene5,
      type: 'scene',
      workspace: ids.story,
      created: daysAgo(2),
      story: { section: ids.actTwo, order: 2000 },
      relations: [relation('related-to', ids.bond)],
    },
  ],
  [
    'Story/A dream of the conductor.md',
    {
      id: ids.loose,
      type: 'scene',
      workspace: ids.story,
      created: daysAgo(1),
      relations: [relation('related-to', ids.mystery)],
    },
  ],
];

const boards = [
  {
    workspaceId: ids.story,
    nodes: {
      [ids.idea1]: { x: 60, y: 60 },
      [ids.idea2]: { x: 340, y: 40 },
      [ids.maya]: { x: 640, y: 80 },
      [ids.orchard]: { x: 920, y: 200 },
      [ids.idea3]: { x: 380, y: 280 },
      [ids.scene1]: { x: 80, y: 320 },
    },
    groups: [],
    viewport: { x: 40, y: 40, zoom: 0.9 },
  },
];

const workspaces = [
  {
    id: ids.story,
    label: 'The Last Train',
    builtIn: true,
    retired: false,
    enabledExperiences: ['story'],
    enabledEntityTypeIds: [
      'idea',
      'scene',
      'character',
      'location',
      'plot-thread',
      'story-section',
    ],
    relationTypes: [],
  },
  {
    id: ids.garden,
    label: 'Garden notebook',
    builtIn: false,
    retired: false,
    enabledExperiences: [],
    enabledEntityTypeIds: ['idea', 'project'],
    relationTypes: [],
  },
];

/* ---------- Vault and Obsidian process ---------- */

async function prepareVault() {
  await mkdir(pluginFolder, { recursive: true });
  await mkdir(profile, { recursive: true });
  for (const file of ['main.js', 'manifest.json', 'styles.css']) {
    await copyFile(join(pluginSource, file), join(pluginFolder, file));
  }
  await writeFile(
    join(vault, '.obsidian', 'community-plugins.json'),
    JSON.stringify(['thought-craft']),
  );
  await writeFile(
    join(vault, '.obsidian', 'core-plugins.json'),
    JSON.stringify(['file-explorer', 'switcher', 'command-palette']),
  );
  // No accent override: the default Obsidian accent (violet) is the redesign reference.
  await writeFile(
    join(vault, '.obsidian', 'appearance.json'),
    JSON.stringify({ theme: 'moonstone' }),
  );
  await writeFile(
    join(profile, 'obsidian.json'),
    JSON.stringify({ vaults: { m12b: { path: vault, ts: Date.now(), open: true } } }),
  );
  for (const [path, data] of notes) {
    await mkdir(join(vault, path, '..'), { recursive: true });
    await writeFile(join(vault, path), note(data));
  }
  await writeFile(
    join(pluginFolder, 'data.json'),
    JSON.stringify({
      configVersion: 8,
      entitiesFolder: 'Ideas',
      activeWorkspaceId: ids.story,
      boards,
      workspaces,
    }),
  );
}

async function launch() {
  await pinTestRuntime(profile);
  const server = createServer();
  await new Promise((done, fail) => {
    server.on('error', fail);
    server.listen(0, '127.0.0.1', done);
  });
  const port = server.address().port;
  await new Promise((done) => server.close(done));
  const child = spawn(
    process.env.OBSIDIAN_ELECTRON || '/usr/bin/electron43',
    [
      process.env.OBSIDIAN_APP || '/usr/lib/obsidian/app.asar',
      `--user-data-dir=${profile}`,
      '--no-sandbox',
      '--ozone-platform=x11',
      '--disable-gpu',
      '--remote-debugging-address=127.0.0.1',
      `--remote-debugging-port=${port}`,
    ],
    { stdio: 'ignore' },
  );
  let endpoint;
  for (let attempt = 0; attempt < 100 && !endpoint?.webSocketDebuggerUrl; attempt++) {
    try {
      endpoint = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
    } catch {
      await delay(200);
    }
  }
  assert.ok(endpoint?.webSocketDebuggerUrl, 'Obsidian debugging endpoint did not start.');
  const browser = await chromium.connectOverCDP(endpoint.webSocketDebuggerUrl);
  let page;
  for (let attempt = 0; attempt < 50 && !page; attempt++) {
    page = browser
      .contexts()
      .flatMap((context) => context.pages())
      .find((candidate) => !candidate.url().includes('devtools'));
    if (!page) await delay(200);
  }
  assert.ok(page, 'No Obsidian window found.');
  page.setDefaultTimeout(10000);
  await acceptTestVault(browser, page);
  return { child, browser, page };
}

/** Same first-run handling as the smoke tests: trust the disposable vault and close Settings. */
async function acceptTestVault(browser, page) {
  await page.waitForFunction(
    () =>
      window.app?.plugins?.plugins?.['thought-craft'] ||
      document.body.innerText.includes('Trust author and enable plugins'),
    null,
    { timeout: 30_000 },
  );
  const trust = page.getByText('Trust author and enable plugins', { exact: true });
  if (await trust.isVisible()) await trust.click();
  await page.waitForFunction(
    () => window.app?.workspace?.layoutReady && window.app?.plugins?.plugins?.['thought-craft'],
    null,
    { timeout: 30_000 },
  );
  await page.evaluate('app.setting?.close?.(); true');
  for (const other of browser.contexts().flatMap((context) => context.pages())) {
    if (other !== page && (await other.title()).startsWith('Settings')) await other.close();
  }
  await page.bringToFront();
}

/** Hashes every Markdown note and the plugin's data.json. */
async function vaultFingerprint() {
  const result = {};
  async function walk(folder) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory() && entry.name !== '.obsidian') await walk(path);
      if (entry.isFile() && entry.name.endsWith('.md')) {
        result[relative(vault, path)] = createHash('sha256')
          .update(await readFile(path))
          .digest('hex');
      }
    }
  }
  await walk(vault);
  const data = join(pluginFolder, 'data.json');
  result['data.json'] = createHash('sha256')
    .update(await readFile(data))
    .digest('hex');
  return result;
}

/* ---------- Views ---------- */

const views = [
  { name: 'inbox', open: `${plugin}.showInbox()` },
  { name: 'brainstorm', open: `${plugin}.showBrainstorm()` },
  { name: 'story-overview', open: `${plugin}.showStory('overview')` },
  { name: 'story-plot', open: `${plugin}.showStory('plot')`, threads: true },
  {
    name: 'story-plot-sequence',
    open: `${plugin}.showStory('plot')`,
    threads: true,
    scrollTo: '.tc-plot-narrative',
  },
  { name: 'story-characters', open: `${plugin}.showStory('character')` },
  { name: 'card', open: `${plugin}.openEntityFocus('${ids.maya}')` },
];

async function main() {
  await mkdir(output, { recursive: true });
  await prepareVault();
  const { child, browser, page } = await launch();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.waitForFunction(() =>
      window.app?.plugins?.plugins?.['thought-craft']?.entityIndex?.isReady(),
    );
    await delay(1500);
    const before = await vaultFingerprint();

    for (const size of SIZES) {
      await page.setViewportSize({ width: size.width, height: size.height });
      for (const view of views) {
        await page.evaluate(view.open);
        await delay(900);
        if (view.threads) await selectPlotThreads(page);
        if (view.scrollTo) {
          await page.locator(`${view.scrollTo}:visible`).first().scrollIntoViewIfNeeded();
          await page.evaluate(
            (selector) =>
              [...document.querySelectorAll(selector)]
                .find((element) => element.offsetParent !== null)
                ?.scrollIntoView({ block: 'start' }),
            view.scrollTo,
          );
        }
        for (const theme of THEMES) {
          await page.evaluate(
            `document.body.removeClass('theme-light','theme-dark');document.body.addClass('theme-${theme}');true`,
          );
          await delay(300);
          await page.screenshot({ path: join(output, `${view.name}-${size.name}-${theme}.png`) });
        }
      }
    }

    const after = await vaultFingerprint();
    assert.deepEqual(after, before, 'Browsing the views changed a vault file.');
    assert.deepEqual(errors, [], `Page errors: ${errors.join('\n')}`);
    await writeFile(
      join(output, 'browse-no-write.json'),
      JSON.stringify(
        { files: Object.keys(before).length, unchanged: true, pageErrors: errors },
        null,
        2,
      ),
    );
    console.log(`Saved screenshots to ${output}; ${Object.keys(before).length} files unchanged.`);
  } finally {
    await browser.close().catch(() => undefined);
    child.kill('SIGTERM');
  }
}

/** Expands Plot Threads and selects both sample threads, if the panel exists. */
async function selectPlotThreads(page) {
  const panel = page.locator('.tc-plot-threads:visible');
  if (!(await panel.count())) return;
  await panel.locator('summary').click();
  for (const title of ['The missing ticket', 'Maya and Eli']) {
    const box = panel.getByRole('checkbox', { name: `Select thread ${title}`, exact: true });
    if ((await box.count()) && !(await box.isChecked())) await box.check();
  }
  await panel.locator('summary').click();
  await delay(300);
}

await main();
