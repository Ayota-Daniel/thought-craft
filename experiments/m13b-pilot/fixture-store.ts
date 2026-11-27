import { createHash, randomUUID } from 'node:crypto';
import {
  lstat,
  mkdir,
  mkdtemp,
  open,
  readFile,
  readdir,
  realpath,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import {
  isMarkdownPath,
  type VaultSnapshot,
} from '../../src/infrastructure/data-model-v2/migration';

const markerName = '.thoughtcraft-m13b-fixture.json';
const configName = '.obsidian/plugins/thought-craft/data.json';

export interface FixtureSession {
  id: string;
  directory: string;
  vault: string;
  control: string;
  propertyTypes: Readonly<Record<string, string>>;
}

export function sha256(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}

export async function readUtf8(path: string): Promise<string> {
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await readFile(path));
}

async function readOptional(path: string): Promise<string | null> {
  try {
    return await readUtf8(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

export async function assertExactPath(path: string): Promise<void> {
  if ((await realpath(path)) !== path)
    throw new Error('Symbolic links are outside the fixture pilot.');
}

export async function seedFixture(
  root: string,
  snapshot: VaultSnapshot,
  createV2 = false,
): Promise<FixtureSession> {
  if (
    !snapshot.complete ||
    snapshot.notes.some(({ path, text }) => !isMarkdownPath(path) || text === null)
  ) {
    throw new Error('A complete, readable fixture with safe paths is required.');
  }
  await mkdir(root, { recursive: true });
  const directory = await mkdtemp(join(await realpath(root), 'fixture-'));
  const id = basename(directory);
  const vault = join(directory, 'vault');
  const control = join(directory, 'control');
  await mkdir(control);
  await mkdir(vault);
  const propertyTypes = snapshot.propertyTypes ?? {};
  await writeFile(
    join(vault, markerName),
    JSON.stringify({
      kind: 'thoughtcraft-m13b-fixture',
      id,
      createV2,
      propertyTypes,
    }),
    { flag: 'wx' },
  );
  for (const { path, text } of snapshot.notes) {
    if (path.startsWith('.obsidian/')) throw new Error('Internal configuration cannot be a note.');
    const destination = join(vault, path);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, text!, { flag: 'wx' });
  }
  if (snapshot.configuration !== null) {
    const config = join(vault, configName);
    await mkdir(dirname(config), { recursive: true });
    await writeFile(config, snapshot.configuration, { flag: 'wx' });
  }
  return { id, directory, vault, control, propertyTypes };
}

export async function openFixture(root: string, id: string): Promise<FixtureSession> {
  if (!/^fixture-[A-Za-z0-9]{6}$/.test(id))
    throw new Error('Pass a generated fixture ID, without a path.');
  const parent = await realpath(root);
  const directory = join(parent, id);
  const vault = join(directory, 'vault');
  const control = join(directory, 'control');
  for (const path of [directory, vault, control, join(vault, markerName)])
    await assertExactPath(path);
  const marker = JSON.parse(await readUtf8(join(vault, markerName)));
  if (
    marker.kind !== 'thoughtcraft-m13b-fixture' ||
    marker.id !== id ||
    !marker.propertyTypes ||
    typeof marker.propertyTypes !== 'object'
  ) {
    throw new Error('Directory is not a generated Thoughtcraft fixture.');
  }
  return { id, directory, vault, control, propertyTypes: marker.propertyTypes };
}

export async function readFixture(session: FixtureSession): Promise<VaultSnapshot> {
  const notes: { path: string; text: string | null }[] = [];
  async function visit(directory: string, prefix: string): Promise<void> {
    await assertExactPath(directory);
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      if (!prefix && entry.name === '.obsidian') continue;
      const path = prefix + entry.name;
      const absolute = join(directory, entry.name);
      if (entry.isSymbolicLink()) throw new Error(`Symbolic link in fixture: ${path}.`);
      if (entry.isDirectory()) await visit(absolute, path + '/');
      if (entry.isFile() && isMarkdownPath(path)) {
        let text: string | null;
        try {
          await assertExactPath(absolute);
          text = await readUtf8(absolute);
        } catch {
          text = null;
        }
        notes.push({ path, text });
      }
    }
  }
  await visit(session.vault, '');
  notes.sort((first, second) => first.path.localeCompare(second.path));
  const configuration = join(session.vault, configName);
  try {
    await assertExactPath(configuration);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  const checked = await openFixture(dirname(session.directory), session.id);
  return {
    notes,
    configuration: await readOptional(configuration),
    complete: true,
    propertyTypes: checked.propertyTypes,
  };
}

export async function atomicFixtureWrite(
  path: string,
  content: string,
  expected: string | null,
): Promise<void> {
  await assertExactPath(dirname(path));
  const pending = join(dirname(path), `.m13b-${randomUUID()}.tmp`);
  try {
    const mode = expected === null ? 0o600 : (await lstat(path)).mode & 0o777;
    const file = await open(pending, 'wx', mode);
    try {
      await file.writeFile(content, 'utf8');
      await file.sync();
    } finally {
      await file.close();
    }
    if (expected !== null) await assertExactPath(path);
    if ((await readOptional(path)) !== expected)
      throw new Error(`File changed before write: ${basename(path)}.`);
    await rename(pending, path);
    const directory = await open(dirname(path), 'r');
    try {
      await directory.sync();
    } finally {
      await directory.close();
    }
  } finally {
    await rm(pending, { force: true });
  }
}

export async function lockFixture<T>(session: FixtureSession, work: () => Promise<T>): Promise<T> {
  const path = join(session.control, 'lock');
  const lock = await open(path, 'wx');
  try {
    await lock.writeFile(String(process.pid));
    return await work();
  } finally {
    await lock.close();
    await rm(path);
  }
}

export async function recoverFixtureLock(session: FixtureSession): Promise<void> {
  const path = join(session.control, 'lock');
  const recovery = join(session.control, 'recover-lock');
  const guard = await open(recovery, 'wx');
  try {
    await assertExactPath(path);
    const content = await readUtf8(path);
    const pid = Number(content);
    if (!/^[1-9]\d*$/.test(content) || !Number.isSafeInteger(pid) || pid > 2_147_483_647) {
      throw new Error('The fixture lock has no valid owner PID.');
    }
    try {
      process.kill(pid, 0);
      throw new Error('The fixture lock owner is still alive.');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw error;
    }
    await rename(path, join(session.control, `interrupted-${randomUUID()}.lock`));
  } finally {
    await guard.close();
    await rm(recovery);
  }
}
