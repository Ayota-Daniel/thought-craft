/* SPDX-License-Identifier: MPL-2.0 */

/*
 * P2-7: packaging builds a pilot edition. Reproduce "package, then ordinary dev install"
 * and check the pilot flags compiled into the installed main.js, not the archive names.
 */

import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readBuildEdition } from '../scripts/build-edition.mjs';

function unzipMain(zip: string): string {
  return execFileSync('unzip', ['-p', zip, 'thought-craft/main.js'], {
    encoding: 'utf8',
    maxBuffer: 20 * 1024 ** 2,
  });
}

describe('packaging then a standard development install', () => {
  it('installs a standard build and keeps the pilot archive explicitly pilot', async () => {
    const root = await mkdtemp(join(tmpdir(), 'thoughtcraft-m17r-build-'));
    try {
      const archives = join(root, 'archives');
      const vault = join(root, 'vault');
      execFileSync('mkdir', ['-p', vault]);
      execFileSync('node', ['scripts/package-editions.mjs', 'M17R', archives], {
        stdio: 'ignore',
      });
      execFileSync('node', ['scripts/install-dev.mjs', vault], { stdio: 'ignore' });

      const installed = await readFile(
        join(vault, '.obsidian/plugins/thought-craft/main.js'),
        'utf8',
      );
      expect(readBuildEdition(installed)).toEqual({
        v2Pilot: false,
        portablePilot: false,
        pilot: false,
      });
      expect(readBuildEdition(unzipMain(join(archives, 'Thoughtcraft-M17R-test.zip'))).pilot).toBe(
        false,
      );
      const pilot = readBuildEdition(unzipMain(join(archives, 'Thoughtcraft-M17R-pilot.zip')));
      expect(pilot).toEqual({ v2Pilot: true, portablePilot: true, pilot: true });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 240_000);
});
