// Disk-backed adapters. No renderer, Obsidian profile, or user vault.
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { cpus, tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { execFileSync } from 'node:child_process';
import { TextEncoder } from 'node:util';
import { build } from 'esbuild';

const source = resolve(process.argv[2] ?? '.');
const repeats = Number(process.argv[3] ?? 5);
assert.ok(Number.isInteger(repeats) && repeats > 0);
assert.ok(globalThis.gc, 'Run with node --expose-gc.');
const bundle = await build({
  stdin: {
    resolveDir: source,
    contents: [
      "export { EntityIndex } from './src/infrastructure/entity-index';",
      "export { ObsidianEntityRepository } from './src/infrastructure/obsidian-entity-repository';",
      "export { readMarkdown, renderMarkdown } from './src/infrastructure/data-model-v2/markdown';",
      "export { EntityTypeRegistry } from './src/application/entity-type-registry';",
      "export { WorkspaceRegistry } from './src/application/workspace-registry';",
      "export { RelationTypeRegistry } from './src/application/relation-type-registry';",
      "export { projectBoard } from './src/application/board-projection';",
      "export { projectPlot } from './src/application/plot-query';",
      "export { projectPlotThreads } from './src/application/plot-threads';",
      "export { queryInbox, EMPTY_INBOX_FILTERS } from './src/application/inbox-query';",
      "export { TFile, TFolder } from 'obsidian';",
    ].join('\n'),
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  plugins: [
    {
      name: 'vault-host',
      setup(builder) {
        builder.onResolve({ filter: /^obsidian$/ }, () => ({ path: 'host', namespace: 'fixture' }));
        builder.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({
          resolveDir: source,
          contents: String.raw`
          import { load, CORE_SCHEMA } from 'js-yaml';
          export const parseYaml = (text) => load(text, { schema: CORE_SCHEMA });
          export const normalizePath = (path) => path;
          export class TFolder {}
          export class TFile {}
          export function getFrontMatterInfo(text) {
            const match = /^\uFEFF?---\r?\n([\s\S]*?)^---(?:\r?\n|$)/m.exec(text);
            return { exists: match?.index === 0, frontmatter: match?.[1] ?? '' };
          }`,
        }));
      },
    },
  ],
});
const base64 = Buffer.from(bundle.outputFiles[0].text).toString('base64');
const api = await import('data:text/javascript;base64,' + base64);
const date = '2026-10-30T12:00:00.000Z';
const body = 'Compare the observations and keep the open questions.\n\n'.repeat(12);
const regular = '---\ntags: [field-notes]\nreference: ordinary\n---\n' + body;
const id = (value) => '40000000-0000-4000-8000-' + String(value).padStart(12, '0');
const typesByPosition = ['story-section', 'plot-thread', 'idea', 'scene', 'idea'];
const registry = new api.EntityTypeRegistry();
const workspaces = new api.WorkspaceRegistry(
  [
    {
      id: 'default',
      label: 'Default',
      builtIn: true,
      retired: false,
      enabledExperiences: ['story'],
      enabledEntityTypeIds: ['idea', 'scene', 'story-section', 'plot-thread'],
      relationTypes: [],
    },
    {
      id: 'research',
      label: 'Research',
      builtIn: false,
      retired: false,
      enabledExperiences: [],
      enabledEntityTypeIds: ['idea'],
      relationTypes: [],
    },
  ],
  'default',
  ['idea', 'scene', 'story-section', 'plot-thread'],
);
const relationTypes = new api.RelationTypeRegistry(workspaces, registry);

function entityText(number, count, format) {
  const v2 = format === 'v2' || (format === 'mixed' && number % 2 === 0);
  const prefix = v2 ? 'tc' : 'bs';
  const type = typesByPosition[(number - 1) % typesByPosition.length];
  const research = type === 'idea' && number % 5 === 0;
  const rows = [
    '---',
    ...(v2 ? ['tc_data_version: 2'] : []),
    `${prefix}_id: ${id(number)}`,
    `${prefix}_type: ${type}`,
    `${prefix}_workspace: ${research ? 'research' : 'default'}`,
    `${prefix}_status: ${type === 'idea' ? 'inbox' : 'exploring'}`,
    `${prefix}_created: '${date}'`,
    `${prefix}_updated: '${date}'`,
    ...(v2
      ? [
          'tc_properties: { score: { label: Score, type: number, markdown_key: score } }',
          'score: 0',
        ]
      : ['bs_properties: { score: { label: Score, type: number, value: 0 } }']),
    `${prefix}_relations:`,
  ];
  for (let edge = 1; edge <= 3; edge++) {
    const target = edge === 3 ? count + number : ((number - 1 + edge) % count) + 1;
    rows.push(
      '  - id: ' + id(count * 3 + number * 3 + edge),
      '    type: related-to',
      '    target_entity_id: ' + id(target),
      `    created_at: '${date}'`,
    );
  }
  if (type === 'story-section') rows.push(`${prefix}_story: { order: ${number * 1000} }`);
  if (type === 'scene')
    rows.push(`${prefix}_story: { section_id: ${id(number - 3)}, order: ${number * 1000} }`);
  rows.push('---', '', body);
  return rows.join('\n');
}

async function seed(directory, count, format) {
  await mkdir(directory);
  const files = new Map();
  const entities = count / 5;
  for (let start = 0; start < count; start += 100) {
    const batch = Array.from({ length: Math.min(100, count - start) }, (_, i) => start + i);
    await Promise.all(
      batch.map(async (position) => {
        const path = 'Note-' + String(position).padStart(5, '0') + '.md';
        const text = position % 5 === 0 ? entityText(position / 5 + 1, entities, format) : regular;
        await writeFile(join(directory, path), text);
      }),
    );
    for (const position of batch) {
      const path = 'Note-' + String(position).padStart(5, '0') + '.md';
      files.set(path, fileFor(path));
    }
  }
  return { files, entities };
}

function fileFor(path) {
  return Object.assign(new api.TFile(), {
    path,
    extension: 'md',
    basename: basename(path, '.md'),
    parent: { path: dirname(path) },
  });
}

function host(directory, files) {
  const pending = new Set();
  let reads = 0;
  let writes = 0;
  const text = (file) => {
    reads++;
    const pendingRead = readFile(join(directory, file.path), 'utf8');
    pending.add(pendingRead);
    void pendingRead.then(
      () => pending.delete(pendingRead),
      () => pending.delete(pendingRead),
    );
    return pendingRead;
  };
  const vault = {
    getMarkdownFiles: () => [...files.values()].filter((entry) => entry instanceof api.TFile),
    getAbstractFileByPath: (path) => files.get(path),
    read: text,
    async readBinary(file) {
      return new TextEncoder().encode(await text(file)).buffer;
    },
    async process(file, change) {
      const output = change(await text(file));
      writes++;
      await writeFile(join(directory, file.path), output);
      return output;
    },
    async createFolder(path) {
      await mkdir(join(directory, path), { recursive: true });
      files.set(path, new api.TFolder());
    },
    async create(path, body) {
      await writeFile(join(directory, path), body, { flag: 'wx' });
      writes++;
      const file = fileFor(path);
      files.set(path, file);
      return file;
    },
    async trash(file) {
      await rm(join(directory, file.path));
      files.delete(file.path);
      writes++;
    },
  };
  async function relocate(file, path) {
    await rename(join(directory, file.path), join(directory, path));
    files.delete(file.path);
    Object.assign(file, fileFor(path));
    files.set(path, file);
    writes++;
  }
  const fileManager = {
    renameFile: relocate,
    async processFrontMatter(file, change) {
      await vault.process(file, (body) => {
        const note = api.readMarkdown(body);
        change(note.fields);
        return api.renderMarkdown(note, note.fields);
      });
    },
  };
  return {
    app: { vault, fileManager },
    relocate,
    reads: () => reads,
    writes: () => writes,
    async settle() {
      while (pending.size) await Promise.all(pending);
    },
  };
}

function repeated(count, call) {
  for (let i = 0; i < 10; i++) call(i);
  let result = 0;
  const start = performance.now();
  for (let i = 0; i < count; i++) result += call(i);
  assert.ok(result > 0);
  return (performance.now() - start) / count;
}

async function timed(call) {
  const start = performance.now();
  await call();
  return performance.now() - start;
}

async function sample(directory, fixture, repeat) {
  const files = new Map(fixture.files);
  const { entities } = fixture;
  const bridge = host(directory, files);
  const index = new api.EntityIndex();
  const repo = new api.ObsidianEntityRepository(
    bridge.app,
    index,
    () => ({ entitiesFolder: 'Created' }),
    registry,
    workspaces,
    relationTypes,
  );
  let notifications = 0;
  const stop = index.subscribe(() => notifications++);
  globalThis.gc();
  const heapBefore = process.memoryUsage().heapUsed;
  const rebuildMs = await timed(() => repo.rebuild());
  globalThis.gc();
  const heapAfter = process.memoryUsage().heapUsed;
  const rebuild = {
    ms: rebuildMs,
    reads: bridge.reads(),
    notifications,
    retainedBytes: heapAfter - heapBefore,
  };
  assert.equal(index.getAll().length, entities);
  assert.equal(rebuild.reads, fixture.files.size);
  const ids = Array.from({ length: entities }, (_, i) => id(i + 1));
  const paths = ids.map((entityId) => index.getById(entityId).filePath);
  const lookup = {
    idMs: repeated(50_000, (i) => Number(Boolean(index.getById(ids[i % entities])))),
    pathMs: repeated(50_000, (i) => Number(Boolean(index.getByPath(paths[i % entities])))),
    incomingMs: repeated(1200, (i) => index.getIncomingRelations(ids[i % entities]).length),
  };
  assert.equal(index.getIncomingRelations(id(1)).length, 2);
  const nodes = Object.fromEntries(ids.slice(0, 200).map((entityId, x) => [entityId, { x, y: 0 }]));
  const board = { workspaceId: 'default', nodes, groups: [], viewport: { x: 0, y: 0, zoom: 1 } };
  const legacyInboxColdMs = await timed(() => index.getInbox());
  const projections = {
    legacyInboxColdMs,
    inboxMs: repeated(
      24,
      () =>
        api.queryInbox(
          index.getAll(),
          'default',
          '',
          api.EMPTY_INBOX_FILTERS,
          'newest',
          board,
          registry,
        ).length,
    ),
    legacyInboxMs: repeated(24, () => index.getInbox().length),
    brainMs: repeated(30, () => api.projectBoard(board, index).entities.length),
    plotMs: repeated(24, () => api.projectPlot(index, 'default').sequence.length),
    threadsMs: repeated(12, () => api.projectPlotThreads(index, 'default').length),
  };
  const readsBefore = bridge.reads();
  const notificationsBefore = notifications;
  const createdId = id(1_000_000 + repeat);
  let entity;
  const writes = {
    createMs: await timed(async () => {
      entity = await repo.createEntity({
        id: createdId,
        type: 'idea',
        title: 'Transient ' + repeat,
        workspaceId: 'default',
        content: body,
        createdAt: date,
        relations: [],
      });
      await bridge.settle();
    }),
    propertyMs: await timed(() => repo.addProperty(createdId, { label: 'Weight', type: 'number' })),
    renameMs: await timed(() => repo.renameEntity(createdId, 'Renamed ' + repeat)),
    moveMs: await timed(async () => {
      const current = index.requireEntity(createdId);
      const file = files.get(current.filePath);
      await bridge.relocate(file, 'Moved ' + repeat + '.md');
      repo.renamePath(current.filePath, file.path);
      await bridge.settle();
    }),
    trashMs: await timed(() => repo.trashEntity(createdId)),
  };
  assert.ok(entity);
  assert.equal(index.getById(createdId), undefined);
  assert.equal(index.isConfirmedDeleted(createdId), true);
  assert.equal(index.getAll().length, entities);
  const native = index.getById(id(2));
  if (native.storage === 'v2') {
    const file = files.get(native.filePath);
    const original = await readFile(join(directory, file.path));
    writes.nativePropertyMs = await timed(() =>
      repo.updateProperty(native.id, native.properties[0], 42),
    );
    assert.equal(index.requireEntity(native.id).properties[0].value, 42);
    await writeFile(join(directory, file.path), original);
  }
  stop();
  repo.dispose();
  return {
    rebuild,
    lookup,
    projections,
    writes,
    writesReads: bridge.reads() - readsBefore,
    writesNotifications: notifications - notificationsBefore,
    diskWrites: bridge.writes(),
  };
}

const revision = execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], {
  encoding: 'utf8',
}).trim();
console.log(
  JSON.stringify({ revision, node: process.version, machine: cpus()[0]?.model, repeats }),
);
const temporary = await mkdtemp(join(tmpdir(), 'thoughtcraft-m14-'));
try {
  const cases = [
    [100, 'v1'],
    [100, 'v2'],
    [100, 'mixed'],
    [1000, 'mixed'],
    [5000, 'mixed'],
    [10000, 'mixed'],
    [25000, 'mixed'],
  ];
  for (const [count, format] of cases) {
    const directory = join(temporary, count + '-' + format);
    const fixture = await seed(directory, count, format);
    const samples = [];
    for (let i = 0; i < repeats; i++) samples.push(await sample(directory, fixture, i));
    console.log(JSON.stringify({ count, format, entities: fixture.entities, samples }));
    await rm(directory, { recursive: true });
  }
} finally {
  await rm(temporary, { recursive: true, force: true });
}
