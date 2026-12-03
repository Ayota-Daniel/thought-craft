/* SPDX-License-Identifier: MPL-2.0 */

/*
 * Checks run before any automated Obsidian launch.
 *
 * During M17C an `obsidian --version` call started Obsidian with the owner's personal
 * profile, because the launcher has no version flag. The recipe runners therefore refuse
 * to start unless the profile and the vault are both proven to be disposable fixtures.
 */

import { readFile, realpath } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, join, relative, resolve, sep } from 'node:path';

/** Flags that would weaken Electron's normal protections or hide the profile choice. */
const FORBIDDEN_FLAGS = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security'];

export function personalProfileDirectory() {
  const config = process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config');
  return resolve(config, 'obsidian');
}

/**
 * Reads the runtime version from the retained ASAR file name.
 * Never start the Obsidian binary to learn its version: it would open the personal profile.
 */
export function runtimeVersion(runtimePath) {
  const match = /^obsidian-(\d+\.\d+\.\d+)\.asar$/.exec(basename(runtimePath));
  if (!match) throw new Error(`Cannot read the Obsidian version from ${runtimePath}.`);
  return match[1];
}

function isInside(child, parent) {
  const path = relative(parent, child);
  return path === '' || (!path.startsWith('..') && !path.startsWith(sep) && path !== '..');
}

/** Folder paths shared by Syncthing, read from its local configuration when present. */
export async function syncedFolders() {
  const candidates = [
    join(homedir(), '.local/state/syncthing/config.xml'),
    join(process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'), 'syncthing/config.xml'),
  ];
  const folders = new Set();
  for (const file of candidates) {
    const text = await readFile(file, 'utf8').catch(() => '');
    for (const match of text.matchAll(/<folder\b[^>]*\bpath="([^"]+)"/g)) {
      const path = match[1].replace(/^~(?=\/|$)/, homedir());
      folders.add(resolve(path));
    }
  }
  return [...folders];
}

/**
 * Refuses a launch unless the profile is a fresh private directory under an allowed root
 * and the vault is a marked fixture outside every synchronised folder.
 */
export async function assertIsolatedLaunch({ profile, vault, allowedRoots, args, markerFile }) {
  const roots = await Promise.all(allowedRoots.map((root) => realpath(root)));
  const realProfile = await realpath(profile);
  const realVault = await realpath(vault);
  const personal = personalProfileDirectory();

  if (isInside(realProfile, personal) || isInside(personal, realProfile)) {
    throw new Error('Refusing to launch: the profile overlaps the personal Obsidian profile.');
  }
  if (!roots.some((root) => isInside(realProfile, root))) {
    throw new Error(`Refusing to launch: profile ${realProfile} is outside the recipe folders.`);
  }
  if (!roots.some((root) => isInside(realVault, root))) {
    throw new Error(`Refusing to launch: vault ${realVault} is outside the recipe folders.`);
  }
  await readFile(join(realVault, markerFile), 'utf8').catch(() => {
    throw new Error(`Refusing to launch: ${realVault} has no fixture marker ${markerFile}.`);
  });
  for (const folder of await syncedFolders()) {
    if (isInside(realVault, folder) || isInside(realProfile, folder)) {
      throw new Error(`Refusing to launch: ${folder} is synchronised.`);
    }
  }

  const profileFlag = `--user-data-dir=${profile}`;
  if (!args.includes(profileFlag)) {
    throw new Error('Refusing to launch: the private profile flag is missing.');
  }
  const forbidden = args.find((arg) => FORBIDDEN_FLAGS.some((flag) => arg.startsWith(flag)));
  if (forbidden) {
    throw new Error(`Refusing to launch: ${forbidden} weakens Electron protections.`);
  }
}
