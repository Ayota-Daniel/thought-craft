import { FileSystemAdapter, TFile, type Vault } from 'obsidian';
import { decodeUtf8 } from '../data-model-v2/markdown';
import { portableMarker, projectFile } from './model';
import type { ConfigIO } from './persistence';

declare const __THOUGHTCRAFT_PORTABLE_PILOT__: boolean;

export async function allowPortablePilot(vault: Vault): Promise<boolean> {
  if (!__THOUGHTCRAFT_PORTABLE_PILOT__ || !(vault.adapter instanceof FileSystemAdapter))
    return false;
  if (!(await vault.adapter.exists(portableMarker))) return false;
  const marker = JSON.parse(await vault.adapter.read(portableMarker));
  const base = vault.adapter.getBasePath().replace(/\\/g, '/').replace(/\/$/, '');
  return (
    marker.kind === 'thoughtcraft-m15-fixture' &&
    /^fixture-[A-Za-z0-9]{6}$/.test(marker.id) &&
    base.endsWith(`/.artifacts/m15-fixtures/${marker.id}/vault`)
  );
}

export function obsidianConfigurationIO(vault: Vault, technicalPath: string): ConfigIO {
  const read = async (path: string) => {
    const stat = await vault.adapter.stat(path);
    if (stat === null) return null;
    if (stat.type !== 'file') throw new Error(`${path} is not a file.`);
    return decodeUtf8(await vault.adapter.readBinary(path));
  };
  return {
    read,
    async create(path, text) {
      const parts = path.split('/').slice(0, -1);
      let prefix = '';
      for (const part of parts) {
        prefix = prefix ? prefix + '/' + part : part;
        const stat = await vault.adapter.stat(prefix);
        if (stat === null) await vault.adapter.mkdir(prefix);
        else if (stat.type !== 'folder') throw new Error(`${prefix} is not a folder.`);
      }
      if ((await read(path)) !== null) throw new Error(`${path} already exists.`);
      if (path === technicalPath) {
        // The host does not expose exclusive creation for hidden configuration files.
        await vault.adapter.write(path, text);
      } else {
        await vault.create(path, text);
      }
    },
    async replace(path, before, after) {
      await vault.adapter.process(path, (current) => {
        if (current !== before) throw new Error(`${path} changed before commit.`);
        return after;
      });
    },
    async move(from, to, expected) {
      const file = vault.getAbstractFileByPath(from);
      if (
        !(file instanceof TFile) ||
        (await read(from)) !== expected ||
        (await read(to)) !== null
      ) {
        throw new Error('Portable rollback paths changed.');
      }
      await vault.rename(file, to);
    },
    async candidates() {
      const candidates: string[] = [];
      for (const file of vault.getFiles()) {
        if (!file.path.endsWith('/' + projectFile)) continue;
        const text = await read(file.path);
        if (text?.includes('"thoughtcraft-project"')) candidates.push(file.path);
      }
      return candidates;
    },
  };
}
