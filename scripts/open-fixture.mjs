/* SPDX-License-Identifier: MPL-2.0 */

/*
 * Opens one prepared recipe fixture in Obsidian for a manual check, with a private profile.
 *
 *   node scripts/open-fixture.mjs <run-ID> <case>
 *   node scripts/open-fixture.mjs run-AbC123 historical-v1
 *
 * The personal Obsidian profile and vaults are never used. Close the window when done.
 */

import { copyFile, mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { assertIsolatedLaunch, runtimeVersion } from './obsidian-launch-guard.mjs';

const [run, caseName] = process.argv.slice(2);
if (!/^run-[A-Za-z0-9]{6}$/.test(run ?? '') || !caseName) {
  throw new Error('Usage: node scripts/open-fixture.mjs <run-ID> <case>');
}

const root = await realpath('.');
const prepared = JSON.parse(await readFile(join(root, '.artifacts/m16-recette', run, 'run.json')));
const fixture = prepared[caseName];
if (!fixture) throw new Error(`Unknown case ${caseName}. See .artifacts/m16-recette/${run}/run.json`);

const runtime = join(
  process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'),
  'obsidian/obsidian-1.15.1.asar',
);
const profile = join(root, '.artifacts/manual-profiles', run + '-' + caseName);
await mkdir(profile, { recursive: true });
await copyFile(runtime, join(profile, 'obsidian-1.15.1.asar'));
await writeFile(
  join(profile, 'obsidian.json'),
  JSON.stringify({ vaults: { manual: { path: fixture.vault, open: true, ts: Date.now() } } }),
);

const args = ['--user-data-dir=' + profile];
await assertIsolatedLaunch({
  profile,
  vault: fixture.vault,
  allowedRoots: [join(root, '.artifacts')],
  args,
  markerFile: '.thoughtcraft-m15-fixture.json',
});

const child = spawn('/usr/bin/obsidian', args, { detached: true, stdio: 'ignore' });
child.unref();
console.log(`Obsidian ${runtimeVersion(runtime)} opened ${fixture.vault}`);
console.log(`Private profile: ${profile}. Process ${child.pid}. Close the window when done.`);
