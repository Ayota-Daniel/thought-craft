/* SPDX-License-Identifier: MPL-2.0 */

/*
 * The native recipe must never start Obsidian on the owner's profile or vault (M17C incident).
 * HOME and XDG_CONFIG_HOME point to temporary folders, so no real configuration is read.
 */

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { assertIsolatedLaunch, runtimeVersion } from '../scripts/obsidian-launch-guard.mjs';

const marker = '.thoughtcraft-m15-fixture.json';
let home: string;
let saved: { HOME?: string; XDG_CONFIG_HOME?: string };

beforeEach(async () => {
  saved = { HOME: process.env.HOME, XDG_CONFIG_HOME: process.env.XDG_CONFIG_HOME };
  home = await mkdtemp(join(tmpdir(), 'thoughtcraft-guard-'));
  process.env.HOME = home;
  process.env.XDG_CONFIG_HOME = join(home, '.config');
});

afterEach(async () => {
  process.env.HOME = saved.HOME;
  process.env.XDG_CONFIG_HOME = saved.XDG_CONFIG_HOME;
  await rm(home, { recursive: true, force: true });
});

async function fixture(name = 'recipe') {
  const root = join(home, name);
  const vault = join(root, 'fixtures/vault');
  const profile = join(root, 'evidence/profile');
  await mkdir(vault, { recursive: true });
  await mkdir(profile, { recursive: true });
  await writeFile(join(vault, marker), '{}');
  const args = ['--user-data-dir=' + profile, '--remote-debugging-port=0'];
  return { root, vault, profile, args };
}

describe('Obsidian launch guard', () => {
  it('accepts a marked fixture with a private profile', async () => {
    const { root, vault, profile, args } = await fixture();
    await expect(
      assertIsolatedLaunch({ profile, vault, allowedRoots: [root], args, markerFile: marker }),
    ).resolves.toBeUndefined();
  });

  it('refuses the personal Obsidian profile', async () => {
    const { root, vault } = await fixture();
    const personal = join(home, '.config/obsidian');
    await mkdir(personal, { recursive: true });
    await expect(
      assertIsolatedLaunch({
        profile: personal,
        vault,
        allowedRoots: [root, home],
        args: ['--user-data-dir=' + personal],
        markerFile: marker,
      }),
    ).rejects.toThrow(/personal Obsidian profile/);
  });

  it('refuses a vault without the fixture marker', async () => {
    const { root, vault, profile, args } = await fixture();
    await rm(join(vault, marker));
    await expect(
      assertIsolatedLaunch({ profile, vault, allowedRoots: [root], args, markerFile: marker }),
    ).rejects.toThrow(/fixture marker/);
  });

  it('refuses a vault inside a Syncthing folder', async () => {
    const { root, vault, profile, args } = await fixture();
    await mkdir(join(home, '.config/syncthing'), { recursive: true });
    await writeFile(
      join(home, '.config/syncthing/config.xml'),
      `<configuration><folder id="a" label="Notes" path="${root}"></folder></configuration>`,
    );
    await expect(
      assertIsolatedLaunch({ profile, vault, allowedRoots: [root], args, markerFile: marker }),
    ).rejects.toThrow(/synchronised/);
  });

  it('refuses weakened Electron protections and a missing profile flag', async () => {
    const { root, vault, profile, args } = await fixture();
    await expect(
      assertIsolatedLaunch({
        profile,
        vault,
        allowedRoots: [root],
        args: [...args, '--no-sandbox'],
        markerFile: marker,
      }),
    ).rejects.toThrow(/Electron protections/);
    await expect(
      assertIsolatedLaunch({ profile, vault, allowedRoots: [root], args: [], markerFile: marker }),
    ).rejects.toThrow(/profile flag/);
  });

  it('reads the runtime version from the file name, without starting Obsidian', () => {
    expect(runtimeVersion('/home/user/.config/obsidian/obsidian-1.15.1.asar')).toBe('1.15.1');
    expect(() => runtimeVersion('/usr/bin/obsidian')).toThrow();
  });
});
