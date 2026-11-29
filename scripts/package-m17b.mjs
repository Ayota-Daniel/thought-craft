/* SPDX-License-Identifier: MPL-2.0 */

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createCandidate } from './package-candidate.mjs';

const destination = resolve(process.argv[2] ?? '.artifacts/M17B');
await mkdir(destination, { recursive: true });
const hashes = [];
for (const [edition, enabled] of [
  ['test', '0'],
  ['pilot', '1'],
]) {
  execFileSync('npm', ['run', 'build'], {
    stdio: 'inherit',
    env: { ...process.env, THOUGHTCRAFT_M13B_PILOT: enabled, THOUGHTCRAFT_M15_PILOT: enabled },
  });
  const candidate = await createCandidate(process.cwd());
  const name = `Thoughtcraft-M17B-${edition}.zip`;
  const zip = join(destination, name);
  await copyFile(candidate.archive, zip);
  const digest = createHash('sha256')
    .update(await readFile(zip))
    .digest('hex');
  hashes.push(digest + '  ' + name);
}
if (hashes[0].split(' ')[0] === hashes[1].split(' ')[0])
  throw new Error('Standard and pilot archives must differ.');
await writeFile(join(destination, 'SHA256SUMS'), hashes.join('\n') + '\n');
console.log(destination);
