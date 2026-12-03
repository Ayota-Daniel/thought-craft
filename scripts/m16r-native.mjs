import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { copyFile, mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { performance } from 'node:perf_hooks';
import { dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { storyMatrix, portableMigration } from './m16r-matrix.mjs';
import { volume, boardGestures } from './m16r-performance.mjs';
import { legacyYamlWrite, noteInterop } from './m16r-interop.mjs';
import {
  exportFromFirstVault,
  importIntoSecondVault,
  templateAcceptance,
  unfocusedModalRecovery,
} from './m17r-native.mjs';
import { location, workspaces } from './m16r-priority.mjs';
import { assertIsolatedLaunch, runtimeVersion } from './obsidian-launch-guard.mjs';

const [run, phase = 'priority'] = process.argv.slice(2);
const runRemaining = ['all', 'remaining', 'resume'].includes(phase);
assert.match(run ?? '', /^run-[A-Za-z0-9]{6}$/);
assert.ok(
  [
    'templates',
    'modal-focus',
    'portability',
    'priority',
    'all',
    'matrix',
    'volume',
    'interop',
    'remaining',
    'resume',
    'location',
    'verify',
    'yaml-guard',
  ].includes(phase),
);
const root = await realpath('.');
const fixtureRoot = join(root, '.artifacts/m15-fixtures');
const prepared = JSON.parse(await readFile(join(root, '.artifacts/m16-recette', run, 'run.json')));
const evidence = join(root, '../evidence', run, 'native-' + Date.now());
const launcher = '/usr/bin/obsidian';
const runtime =
  process.env.M16R_OBSIDIAN_RUNTIME ??
  join(process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'), 'obsidian/obsidian-1.15.1.asar');
const flagsPath = join(
  process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'),
  'obsidian/user-flags.conf',
);
const flags = await readFile(flagsPath, 'utf8').catch((error) => {
  if (error.code === 'ENOENT') return '';
  throw error;
});
assert.doesNotMatch(
  flags
    .split('\n')
    .filter((line) => !line.startsWith('#'))
    .join('\n'),
  /--(?:no-sandbox|disable-setuid-sandbox|user-data-dir|remote-debugging(?:-[\w-]+)?)(?:[\s=]|$)/,
  'The launcher flags must leave the sandbox, profile and debugging settings to the runner.',
);
assert.match(runtime, /\/obsidian-\d+\.\d+\.\d+\.asar$/);
const runtimeName = runtime.split('/').at(-1);
// Read from the file name: starting the Obsidian binary would open the personal profile.
console.log('Obsidian runtime ' + runtimeVersion(runtime));
await mkdir(evidence, { recursive: true });

async function checkFixture(name) {
  const fixture = prepared[name];
  assert.match(fixture.id, /^fixture-[a-zA-Z0-9]{6}$/);
  const vault = join(fixtureRoot, fixture.id, 'vault');
  assert.equal(await realpath(vault), vault);
  assert.equal(fixture.vault, vault);
  const marker = JSON.parse(await readFile(join(vault, '.thoughtcraft-m15-fixture.json')));
  assert.equal(marker.id, fixture.id);
  assert.equal(marker.kind, 'thoughtcraft-m15-fixture');
  const file = join(vault, '.obsidian', 'community-plugins.json');
  assert.deepEqual(JSON.parse(await readFile(file)), ['thought-craft']);
  return vault;
}

async function getPort(profile, child, log) {
  for (let attempt = 0; attempt < 200; attempt++) {
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error('Obsidian exited before the window. See ' + log);
    }
    const address = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch((error) => {
      if (error.code === 'ENOENT') return '';
      throw error;
    });
    if (/^\d+\n\/devtools\/browser\//.test(address)) return address.split('\n')[0];
    await delay(100);
  }
  throw new Error('Obsidian did not open a private debugging port. See ' + log);
}

async function withVault(name, options, test) {
  const vault = await checkFixture(name);
  const folder = join(evidence, options.caseName ?? name + (options.restart ? '-restart' : ''));
  const profile = options.profile ?? join(folder, 'profile');
  const log = join(folder, 'process.log');
  const rendererLog = join(folder, 'renderer.log');
  await mkdir(profile, { recursive: true });
  await mkdir(dirname(log), { recursive: true });
  if (!options.restart) {
    await copyFile(runtime, join(profile, runtimeName));
    await writeFile(
      join(profile, 'obsidian.json'),
      JSON.stringify({ vaults: { m16r: { path: vault, open: true, ts: Date.now() } } }),
      { flag: 'wx' },
    );
  }
  await rm(join(profile, 'DevToolsActivePort'), { force: true });
  const output = [];
  const renderer = [];
  const args = [
    '--user-data-dir=' + profile,
    '--remote-debugging-address=127.0.0.1',
    '--remote-debugging-port=0',
  ];
  // Refuse to start unless the profile and the vault are proven to be disposable fixtures.
  await assertIsolatedLaunch({
    profile,
    vault,
    allowedRoots: [fixtureRoot, evidence],
    args,
    markerFile: '.thoughtcraft-m15-fixture.json',
  });
  const startedAt = performance.now();
  const child = spawn(launcher, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', (data) => output.push(String(data)));
  child.stderr.on('data', (data) => output.push(String(data)));
  let childError;
  child.on('error', (error) => {
    childError = error;
    output.push(String(error));
  });
  let browser;
  let page;
  try {
    const port = await getPort(profile, child, log);
    if (childError) throw childError;
    browser = await chromium.connectOverCDP('http://127.0.0.1:' + port, { timeout: 10000 });
    const context = browser.contexts()[0];
    for (let attempt = 0; attempt < 100 && !page; attempt++) {
      page = context.pages().find((item) => /^app:\/\/obsidian\.md\//.test(item.url()));
      if (!page) await delay(100);
    }
    assert.ok(page, 'No Obsidian vault renderer was found.');
    page.setDefaultTimeout(8000);
    page.on('pageerror', (error) => renderer.push(error.stack ?? String(error)));
    page.on('console', (entry) => {
      if (entry.type() === 'error' || entry.type() === 'warning') renderer.push(entry.text());
    });
    await page.waitForFunction(
      (path) => globalThis.app?.vault?.adapter?.getBasePath?.() === path,
      vault,
    );
    const trust = page.getByRole('button', { name: /Trust author and enable plugins/ });
    if (await trust.isVisible()) await trust.click();
    if (!(await page.evaluate(() => !!globalThis.app?.plugins?.plugins?.['thought-craft']))) {
      await Promise.race([
        trust.waitFor({ timeout: 12000 }).then(async () => {
          if (await trust.isVisible()) await trust.click();
        }),
        page.waitForFunction(() => !!globalThis.app?.plugins?.plugins?.['thought-craft']),
      ]);
    }
    await page.waitForFunction(
      () => {
        const app = globalThis.app;
        return (
          app?.workspace?.layoutReady && app.plugins.plugins['thought-craft']?.entityIndex.isReady()
        );
      },
      undefined,
      { timeout: 45000 },
    );
    await page.evaluate(() => globalThis.app.setting?.close?.());
    for (const other of context.pages()) {
      if (other !== page && (await other.title()).startsWith('Settings')) await other.close();
    }
    await page.bringToFront();
    await page.setViewportSize({ width: 1440, height: 1000 });
    const details = {
      name,
      title: await page.title(),
      startToReadyMs: Math.round(performance.now() - startedAt),
    };
    const result = await test(page, vault, folder, details);
    await page.screenshot({ path: join(folder, 'passed.png') });
    return { result, profile, ...details };
  } catch (error) {
    if (page)
      await page.screenshot({ path: join(folder, 'failed.png'), timeout: 2000 }).catch(() => {});
    throw error;
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGTERM');
      for (
        let wait = 0;
        wait < 30 && child.exitCode === null && child.signalCode === null;
        wait++
      ) {
        await delay(100);
      }
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    }
    await writeFile(log, output.join(''));
    await writeFile(rendererLog, renderer.join('\n'));
  }
}

const report = { start: new Date().toISOString(), phase, runtime: runtimeName, run, cases: {} };
async function record(name, fixture, action) {
  console.log('M16R:', name);
  try {
    report.cases[name] = { status: 'passed', ...(await action()) };
    console.log('OK:', name);
  } catch (error) {
    const message = String(error.stack ?? error);
    report.cases[name] = { status: 'failed', message };
    console.error(message);
    process.exitCode = 1;
  }
  const collection = spawnSync(
    process.execPath,
    ['scripts/m16-recette.mjs', 'collect', run, fixture],
    {
      encoding: 'utf8',
    },
  );
  await writeFile(join(evidence, name + '-files.txt'), collection.stdout + collection.stderr);
  if (collection.status !== 0) process.exitCode = 1;
  await writeFile(join(evidence, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}

let bootFailed = false;
if (['priority', 'all', 'resume', 'location'].includes(phase)) {
  await record('location', 'historical-v1', () =>
    withVault('historical-v1', { caseName: 'location' }, location),
  );
  bootFailed = report.cases.location.message?.includes('before the window');
  if (!bootFailed && ['priority', 'all'].includes(phase)) {
    await record('first-workspace', 'first-workspace', async () => {
      const initial = await withVault('first-workspace', {}, workspaces);
      const restarted = await withVault(
        'first-workspace',
        { profile: initial.profile, restart: true },
        async (page) => {
          const active = await page.evaluate(
            () => globalThis.app.plugins.plugins['thought-craft'].workspaces.getActive().label,
          );
          assert.equal(active, 'M16R Narrative Renamed');
          return { active };
        },
      );
      return { initial, restarted };
    });
  }
}
if (!bootFailed && (phase === 'matrix' || runRemaining)) {
  for (const name of ['historical-v1', 'historical-mixed', 'portable-v1', 'portable-mixed']) {
    await record(name, name, () => withVault(name, {}, storyMatrix));
    if (report.cases[name].message?.includes('before the window')) {
      bootFailed = true;
      break;
    }
  }
  if (!bootFailed)
    await record('portable-migration', 'portable-migration', () =>
      withVault('portable-migration', {}, portableMigration),
    );
}
if (phase === 'modal-focus') {
  await record('modal-focus', 'historical-v1', () =>
    withVault('historical-v1', {}, unfocusedModalRecovery),
  );
}
if (phase === 'portability') {
  await record('portability-export', 'historical-v1', () =>
    withVault('historical-v1', { caseName: 'portability-export' }, exportFromFirstVault),
  );
  const exported = report.cases['portability-export'].result?.downloaded;
  if (exported) {
    await record('portability-import', 'historical-mixed', () =>
      withVault(
        'historical-mixed',
        { caseName: 'portability-import' },
        importIntoSecondVault(exported),
      ),
    );
  }
}
if (phase === 'templates') {
  for (const name of ['historical-v1', 'historical-mixed', 'portable-v1', 'portable-mixed']) {
    await record('templates-' + name, name, () => withVault(name, {}, templateAcceptance));
    if (report.cases['templates-' + name].message?.includes('before the window')) break;
  }
}
if (phase === 'verify') {
  await record('historical-v1', 'historical-v1', () => withVault('historical-v1', {}, storyMatrix));
  await record('legacy-yaml-write', 'historical-v1', () =>
    withVault('historical-v1', { caseName: 'legacy-yaml-write' }, legacyYamlWrite),
  );
}
if (phase === 'yaml-guard') {
  await record('legacy-yaml-guard', 'historical-v1', () =>
    withVault('historical-v1', { caseName: 'legacy-yaml-guard' }, (page, vault, folder) =>
      legacyYamlWrite(page, vault, folder, true),
    ),
  );
}
if (!bootFailed && (phase === 'volume' || phase === 'verify' || runRemaining)) {
  await record('volume', 'volume', () => withVault('volume', {}, volume));
  if (!report.cases.volume.message?.includes('before the window')) {
    for (const name of ['historical-mixed', 'portable-mixed']) {
      await record(name + '-gestures', name, () =>
        withVault(name, { caseName: name + '-gestures' }, boardGestures),
      );
    }
  }
}
if (!bootFailed && (phase === 'interop' || runRemaining)) {
  await record('interop', 'interop', () => withVault('interop', {}, noteInterop));
}
console.log('Rapport:', join(evidence, 'report.json'));
