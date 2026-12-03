/* SPDX-License-Identifier: MPL-2.0 */

/*
 * Builds the standard and pilot test archives of a milestone, then restores a standard build.
 *
 *   node scripts/package-editions.mjs <milestone> [destination]
 *   node scripts/package-editions.mjs M17R .artifacts/M17R
 *
 * The pilot is built first and the standard edition last, so the main.js left in the
 * working tree is always standard. Each archive's compiled edition marker is checked.
 */

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readBuildEdition } from './build-edition.mjs';
import { createCandidate } from './package-candidate.mjs';

const EDITIONS = [
  { edition: 'pilot', pilots: '1', expectPilot: true },
  { edition: 'test', pilots: '0', expectPilot: false },
];

function build(pilots) {
  execFileSync('npm', ['run', 'build'], {
    stdio: 'inherit',
    env: { ...process.env, THOUGHTCRAFT_M13B_PILOT: pilots, THOUGHTCRAFT_M15_PILOT: pilots },
  });
}

function zipMain(zip) {
  return execFileSync('unzip', ['-p', zip, 'thought-craft/main.js'], {
    encoding: 'utf8',
    maxBuffer: 20 * 1024 ** 2,
  });
}

function checkEdition(text, expectPilot, label) {
  const edition = readBuildEdition(text);
  const consistent = edition.v2Pilot === expectPilot && edition.portablePilot === expectPilot;
  if (!consistent) {
    throw new Error(`${label} has an unexpected edition: ${JSON.stringify(edition)}.`);
  }
}

export async function packageEditions(milestone, destinationArg) {
  if (!/^M\d+[A-Z]?$/.test(milestone)) throw new Error('Use a milestone name such as M17R.');
  const destination = resolve(destinationArg ?? `.artifacts/${milestone}`);
  await mkdir(destination, { recursive: true });
  const hashes = [];
  for (const { edition, pilots, expectPilot } of EDITIONS) {
    build(pilots);
    const candidate = await createCandidate(process.cwd());
    const name = `Thoughtcraft-${milestone}-${edition}.zip`;
    const zip = join(destination, name);
    await copyFile(candidate.archive, zip);
    checkEdition(zipMain(zip), expectPilot, name);
    const digest = createHash('sha256')
      .update(await readFile(zip))
      .digest('hex');
    hashes.push(digest + '  ' + name);
  }
  if (hashes[0].split(' ')[0] === hashes[1].split(' ')[0]) {
    throw new Error('Standard and pilot archives must differ.');
  }
  // The standard edition was built last; prove the working tree is not left with a pilot.
  checkEdition(await readFile('main.js', 'utf8'), false, 'Working tree main.js');
  await writeFile(join(destination, 'SHA256SUMS'), hashes.join('\n') + '\n');
  return destination;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [milestone, destination] = process.argv.slice(2);
  console.log(await packageEditions(milestone, destination));
}
