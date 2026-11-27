import type { Vault } from 'obsidian';
import { isRecord } from '../../shared/record';
import type { V2Pilot } from './obsidian-keys';
import type { VaultSnapshot } from './migration';
import { decodeUtf8 } from './markdown';

declare const __THOUGHTCRAFT_V2_PILOT__: boolean;
const marker = '.thoughtcraft-m13b-fixture.json';

export async function readFixtureMode(vault: Vault): Promise<V2Pilot | undefined> {
  if (!__THOUGHTCRAFT_V2_PILOT__) return undefined;
  if (!(await vault.adapter.exists(marker))) return undefined;
  const data: unknown = JSON.parse(await vault.adapter.read(marker));
  if (
    !isRecord(data) ||
    data.kind !== 'thoughtcraft-m13b-fixture' ||
    !isRecord(data.propertyTypes)
  ) {
    throw new Error('Invalid M13B fixture marker.');
  }
  const types: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const [key, value] of Object.entries(data.propertyTypes)) {
    if (typeof value !== 'string') throw new Error('Invalid fixture property catalogue.');
    types[key] = value;
  }
  return { createV2: data.createV2 === true, propertyTypes: types };
}

export async function readVaultPreview(
  vault: Vault,
  pluginId: string,
  pilot?: V2Pilot,
  pluginDirectory?: string,
): Promise<VaultSnapshot> {
  const configPath = `${pluginDirectory ?? `${vault.configDir}/plugins/${pluginId}`}/data.json`;
  const configuration = async () =>
    (await vault.adapter.exists(configPath))
      ? decodeUtf8(await vault.adapter.readBinary(configPath))
      : null;
  const configBefore = await configuration();
  const files = vault.getMarkdownFiles().map((file) => ({ file, path: file.path, ...file.stat }));
  const notes: VaultSnapshot['notes'][number][] = [];
  for (const { file, path, mtime, size } of files) {
    try {
      const text = decodeUtf8(await vault.readBinary(file));
      const same =
        file.path === path &&
        vault.getAbstractFileByPath(path) === file &&
        file.stat.mtime === mtime &&
        file.stat.size === size;
      notes.push({ path, text: same ? text : null });
    } catch {
      notes.push({ path, text: null });
    }
  }
  const paths = vault.getMarkdownFiles();
  const complete =
    paths.length === files.length &&
    files.every(
      ({ file, path, mtime, size }) =>
        vault.getAbstractFileByPath(path) === file &&
        file.stat.mtime === mtime &&
        file.stat.size === size,
    ) &&
    configBefore === (await configuration());
  return { notes, configuration: configBefore, complete, propertyTypes: pilot?.propertyTypes };
}
