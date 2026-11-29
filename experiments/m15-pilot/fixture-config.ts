import { lstat, mkdir, open, readdir, rename } from 'node:fs/promises';
import { join } from 'node:path';
import {
  assertExactPath,
  atomicFixtureWrite,
  readUtf8,
  seedFixture,
  type FixtureSession,
} from '../m13b-pilot/fixture-store';
import { portableMarker, projectFile } from '../../src/infrastructure/portable-config/model';
import type { ConfigIO } from '../../src/infrastructure/portable-config/persistence';
import type { VaultSnapshot } from '../../src/infrastructure/data-model-v2/migration';

export const technicalPath = '.obsidian/plugins/thought-craft/data.json';

function isMissing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException).code === 'ENOENT';
}

export async function seedPortableFixture(root: string, snapshot: VaultSnapshot, createV2 = false) {
  const session = await seedFixture(root, snapshot, createV2);
  await fixtureIO(session).create(
    portableMarker,
    JSON.stringify({ kind: 'thoughtcraft-m15-fixture', id: session.id }),
  );
  return session;
}

export async function verifyPortableFixture(session: FixtureSession): Promise<void> {
  const text = await fixtureIO(session).read(portableMarker);
  if (text === null) throw new Error('Missing M15 fixture marker.');
  const marker = JSON.parse(text);
  if (marker.kind !== 'thoughtcraft-m15-fixture' || marker.id !== session.id) {
    throw new Error('Invalid M15 fixture marker.');
  }
}

export function fixtureIO(session: FixtureSession): ConfigIO {
  const absolute = (path: string) => {
    const segments = path.split('/');
    if (path.includes('\\') || segments.some((part) => !part || part === '.' || part === '..')) {
      throw new Error('Invalid fixture-relative path.');
    }
    return join(session.vault, path);
  };
  const read = async (path: string): Promise<string | null> => {
    try {
      const local = absolute(path);
      await assertExactPath(local);
      if (!(await lstat(local)).isFile()) throw new Error(`${path} is not a file.`);
      return await readUtf8(local);
    } catch (error) {
      if (isMissing(error)) return null;
      throw error;
    }
  };
  return {
    read,
    async create(path, text) {
      const local = absolute(path);
      let parent = session.vault;
      for (const segment of path.split('/').slice(0, -1)) {
        await assertExactPath(parent);
        parent = join(parent, segment);
        try {
          await mkdir(parent);
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
        }
        await assertExactPath(parent);
      }
      await assertExactPath(parent);
      const file = await open(local, 'wx', 0o600);
      try {
        await file.writeFile(text, 'utf8');
        await file.sync();
      } finally {
        await file.close();
      }
      const dir = await open(parent, 'r');
      try {
        await dir.sync();
      } finally {
        await dir.close();
      }
    },
    async replace(path, before, after) {
      await assertExactPath(absolute(path));
      await atomicFixtureWrite(absolute(path), after, before);
    },
    async move(from, to, expected) {
      if ((await read(from)) !== expected || (await read(to)) !== null) {
        throw new Error('Portable rollback paths changed.');
      }
      await rename(absolute(from), absolute(to));
    },
    async candidates() {
      const paths: string[] = [];
      async function visit(folder: string) {
        const directory = folder ? absolute(folder) : session.vault;
        await assertExactPath(directory);
        for (const entry of await readdir(directory, { withFileTypes: true })) {
          if (entry.name.startsWith('.')) continue;
          const path = folder ? folder + '/' + entry.name : entry.name;
          if (entry.isSymbolicLink())
            throw new Error('Symbolic links are outside the fixture pilot.');
          if (entry.isDirectory()) await visit(path);
          if (
            entry.name === projectFile &&
            entry.isFile() &&
            (await read(path))?.includes('"thoughtcraft-project"')
          ) {
            paths.push(path);
          }
        }
      }
      await visit('');
      return paths;
    },
  };
}
