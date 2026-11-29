// Obsidian adapter for real files in generated fixtures. No Obsidian renderer.
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { TFile, TFolder, type App } from 'obsidian';
import {
  readMarkdown,
  renderMarkdown,
  type Fields,
} from '../../src/infrastructure/data-model-v2/markdown';
import { isMarkdownPath } from '../../src/infrastructure/data-model-v2/migration';
import { readUtf8 } from '../m13b-pilot/fixture-store';

export function createDiskHost(directory: string, paths: readonly string[]) {
  const files = new Map<string, TFile>();
  const folders = new Map<string, TFolder>();
  const unavailable = new Set<string>();
  const pending = new Set<Promise<string>>();
  const absolute = (path: string) => {
    if (!isMarkdownPath(path)) throw new Error('Expected a fixture note path.');
    return join(directory, path);
  };
  function register(path: string): TFile {
    const file = new (TFile as unknown as new (path: string) => TFile)(path);
    Object.assign(file, { basename: basename(path, '.md'), stat: { mtime: 0, size: 0 } });
    files.set(path, file);
    return file;
  }
  for (const path of paths) register(path);

  function read(file: TFile) {
    if (unavailable.has(file.path)) return Promise.reject(new Error('Injected unavailable file.'));
    const operation = readUtf8(absolute(file.path));
    pending.add(operation);
    void operation.then(
      () => pending.delete(operation),
      () => pending.delete(operation),
    );
    return operation;
  }
  async function process(file: TFile, modify: (text: string) => string) {
    const next = modify(await read(file));
    await writeFile(absolute(file.path), next);
    return next;
  }
  const app = {
    vault: {
      getMarkdownFiles: () => [...files.values()],
      getAbstractFileByPath: (path: string) => files.get(path) ?? folders.get(path),
      read,
      readBinary: async (file: TFile) => new TextEncoder().encode(await read(file)).buffer,
      process,
      async createFolder(path: string) {
        await mkdir(join(directory, path), { recursive: true });
        folders.set(path, new TFolder());
      },
      async create(path: string, content: string) {
        await writeFile(absolute(path), content, { flag: 'wx' });
        return register(path);
      },
    },
    fileManager: {
      processFrontMatter(file: TFile, mutate: (fields: Fields) => void) {
        return process(file, (text) => {
          const envelope = readMarkdown(text);
          mutate(envelope.fields);
          return renderMarkdown(envelope, envelope.fields);
        });
      },
      async renameFile(file: TFile, path: string) {
        await rename(absolute(file.path), absolute(path));
        files.delete(file.path);
        Object.assign(file, { path, basename: basename(path, '.md') });
        files.set(path, file);
      },
    },
    metadataCache: {
      fileToLinktext: (file: TFile) => file.path.replace(/\.md$/i, ''),
      getFirstLinkpathDest: (link: string) => files.get(link + '.md') ?? null,
    },
  } as unknown as App;
  return {
    app,
    files,
    register,
    unavailable,
    absolute,
    async settle() {
      while (pending.size) await Promise.all(pending);
    },
  };
}
