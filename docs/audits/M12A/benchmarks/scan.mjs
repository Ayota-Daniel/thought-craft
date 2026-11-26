// Run from the repository root. Temporary vaults contain generated material only.
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import yaml from 'js-yaml';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      "export { EntityIndex } from './src/infrastructure/entity-index';",
      "export { ObsidianEntityRepository } from './src/infrastructure/obsidian-entity-repository';",
      "export { WorkspaceBoardStore } from './src/application/workspace-board-store';",
      "export { projectBoard } from './src/application/board-projection';",
      "export { TFile, TFolder } from 'obsidian';",
      "export { queryInbox, EMPTY_INBOX_FILTERS } from './src/application/inbox-query';",
    ].join('\n'),
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  plugins: [
    {
      name: 'fixture-vault',
      setup(builder) {
        builder.onResolve({ filter: /^obsidian$/ }, () => ({ path: 'host', namespace: 'fixture' }));
        builder.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({
          resolveDir: process.cwd(),
          contents: `
          import { load } from 'js-yaml';
          export const parseYaml = load;
          export class TFile {}
          export class TFolder {}
          export const normalizePath = path => path;
          export function getFrontMatterInfo(text) {
            const match = /^---\\n([\\s\\S]*?)\\n---\\n/.exec(text);
            return { exists: Boolean(match), frontmatter: match?.[1] };
          }
        `,
        }));
      },
    },
  ],
});
const moduleUrl = Buffer.from(bundle.outputFiles[0].text).toString('base64');
const {
  EntityIndex,
  ObsidianEntityRepository,
  WorkspaceBoardStore,
  queryInbox,
  EMPTY_INBOX_FILTERS,
  TFile,
  TFolder,
  projectBoard,
} = await import('data:text/javascript;base64,' + moduleUrl);
const body =
  'Après la réunion, reprendre les observations de terrain. Comparer les variantes et consigner les questions ouvertes.\n\n'.repeat(
    6,
  );
const date = '2026-10-30T12:00:00Z';

function uuid(number) {
  return '00000000-0000-4000-8000-' + String(number).padStart(12, '0');
}

function note(number, entities) {
  const target = (number % entities) + 1;
  return [
    '---',
    'bs_id: ' + uuid(number),
    'bs_workspace: default',
    'bs_status: inbox',
    'bs_type: idea',
    'bs_created: "' + date + '"',
    'bs_updated: "' + date + '"',
    'bs_relations:',
    '  - id: ' + uuid(number + entities),
    '    type: related-to',
    '    target_entity_id: ' + uuid(target),
    '    created_at: "' + date + '"',
    '---',
    '',
    body,
  ].join('\n');
}

async function sample(directory, files, entities) {
  let reads = 0;
  let notifications = 0;
  const vault = {
    getMarkdownFiles: () => [...files.values()],
    getAbstractFileByPath: (path) => files.get(path),
    async read(file) {
      reads++;
      return readFile(join(directory, file.path), 'utf8');
    },
  };
  const index = new EntityIndex();
  index.subscribe(() => {
    notifications++;
  });
  const repository = new ObsidianEntityRepository({ vault }, index);
  const start = performance.now();
  await repository.rebuild();
  const rebuildMs = performance.now() - start;
  assert.equal(index.getAll().length, entities);
  assert.equal(reads, files.size);
  assert.equal(notifications, entities + 1);
  const target = uuid(1);
  assert.equal(index.getIncomingRelations(target).length, 1);
  const incomingStart = performance.now();
  for (let repeat = 0; repeat < 100; repeat++) index.getIncomingRelations(target);
  const incomingMs = (performance.now() - incomingStart) / 100;
  const searchStart = performance.now();
  const results = queryInbox(
    index.getAll(),
    'default',
    'Note 1',
    EMPTY_INBOX_FILTERS,
    'newest',
    { nodes: {} },
    { label: () => 'Idea' },
  );
  const searchMs = performance.now() - searchStart;
  assert.ok(results.length);
  repository.dispose();
  return { rebuildMs, reads, notifications, incomingMs, searchMs };
}

// Measure commands through the real repository with a disk-backed test host.
async function measureCommands(directory) {
  const paths = new Map();
  const pendingReads = new Set();
  const vault = {
    getAbstractFileByPath: (path) => paths.get(path),
    read(file) {
      const pending = readFile(join(directory, file.path), 'utf8');
      pendingReads.add(pending);
      pending.then(() => pendingReads.delete(pending));
      return pending;
    },
    async createFolder(path) {
      await mkdir(join(directory, path));
      paths.set(path, new TFolder());
    },
    async create(path, content) {
      await writeFile(join(directory, path), content, { flag: 'wx' });
      const file = Object.assign(new TFile(), {
        path,
        basename: path.split('/').pop().slice(0, -3),
        extension: 'md',
      });
      paths.set(path, file);
      return file;
    },
  };
  const fileManager = {
    async processFrontMatter(file, change) {
      const path = join(directory, file.path);
      const text = await readFile(path, 'utf8');
      const end = text.indexOf('\n---\n', 3);
      assert.ok(end >= 3);
      const fields = yaml.load(text.slice(4, end)) || {};
      change(fields);
      await writeFile(path, '---\n' + yaml.dump(fields) + '---\n' + text.slice(end + 5));
    },
  };
  const index = new EntityIndex();
  const registry = { get: () => ({ folderName: 'Ideas' }) };
  const workspaces = { validateCreation() {}, get: () => ({ retired: false }) };
  const repository = new ObsidianEntityRepository(
    { vault, fileManager },
    index,
    () => ({ entitiesFolder: 'Ideas' }),
    registry,
    workspaces,
    {},
  );
  const boardFile = join(directory, 'board.json');
  const boards = new WorkspaceBoardStore([], workspaces, index, async (boards) => {
    await writeFile(boardFile, JSON.stringify(boards));
  });
  const samples = [];
  for (let n = 1; n <= 30; n++) {
    const start = performance.now();
    const entity = await repository.createEntity({
      id: uuid(n),
      title: 'Sample ' + n,
      createdAt: date,
      type: 'idea',
      workspaceId: 'default',
      content: body,
      relations: [],
    });
    await Promise.all([...pendingReads]);
    const created = performance.now();
    await repository.addProperty(entity.id, { label: 'Score', type: 'number' });
    const modified = performance.now();
    assert.equal(index.getById(entity.id).properties.length, 1);
    await boards.addEntity('default', entity.id, { x: 0, y: 0 });
    const placed = performance.now();
    await boards.moveEntity('default', entity.id, { x: 80, y: 40 });
    const moved = performance.now();
    const board = projectBoard(boards.getBoard('default'), index);
    const projected = performance.now();
    assert.equal(board.entities.length, n);
    samples.push({
      n,
      createMs: created - start,
      modifyMs: modified - created,
      moveMs: moved - placed,
      boardProjectionMs: projected - moved,
    });
  }
  console.log(JSON.stringify(samples));
}

if (process.argv.includes('--commands')) {
  const directory = await mkdtemp(join(tmpdir(), 'thoughtcraft-audit-commands-'));
  try {
    await measureCommands(directory);
  } finally {
    await rm(directory, { recursive: true });
  }
  process.exit(0);
}

async function probeRecovery() {
  const index = new EntityIndex();
  const firstId = uuid(1);
  const original = {
    workspaceId: 'default',
    nodes: { [firstId]: { x: 123, y: 456 } },
    groups: [],
    viewport: { x: 0, y: 0, zoom: 1 },
  };
  const persisted = [];
  const boards = new WorkspaceBoardStore([original], {}, index, async (value) => {
    persisted.push(value);
  });
  let cleanup;
  index.subscribe(() => {
    cleanup = boards.cleanupDeletedEntities();
  });
  const file = { path: 'Existing.md', extension: 'md' };
  let unavailable = true;
  const vault = {
    getMarkdownFiles: () => [file],
    getAbstractFileByPath: () => file,
    async read() {
      if (unavailable) {
        const failure = new Error('M12A injected temporary read failure');
        failure.stack = failure.message;
        throw failure;
      }
      return note(1, 2);
    },
  };
  const repository = new ObsidianEntityRepository({ vault }, index);
  await repository.rebuild();
  await cleanup;
  assert.equal(persisted.length, 1);
  assert.deepEqual(persisted[0][0].nodes, {});
  unavailable = false;
  await repository.syncFile(file);
  await cleanup;
  assert.ok(index.getById(firstId));
  assert.deepEqual(boards.getBoard('default').nodes, {});
  console.log('Read recovered; original Markdown available; saved board lost its (123,456) node.');
  index.upsert({ ...index.getById(firstId), filePath: 'Duplicate.md' });
  assert.equal(index.getAll().length, 1);
  assert.equal(index.getById(firstId).filePath, 'Duplicate.md');
  console.log('Two paths sharing one UUID resolve only to the most recent upsert.');
}

if (process.argv.includes('--recovery')) {
  await probeRecovery();
  process.exit(0);
}

const cases = [
  [100, 100],
  [1000, 100],
  [1000, 20],
  [5000, 20],
  [10000, 10],
  [25000, 10],
];
const parent = await mkdtemp(join(tmpdir(), 'thoughtcraft-audit-vaults-'));
try {
  for (const [count, percent] of cases) {
    const directory = join(parent, count + '-' + percent);
    await mkdir(directory);
    const files = new Map();
    const entities = (count * percent) / 100;
    for (let position = 0; position < count; position++) {
      const path = 'Note ' + (position + 1) + '.md';
      const isEntity = position % (100 / percent) === 0;
      const number = (position * percent) / 100 + 1;
      await writeFile(join(directory, path), isEntity ? note(number, entities) : body);
      files.set(path, { path, extension: 'md' });
    }
    const samples = [];
    for (let repeat = 0; repeat < 5; repeat++)
      samples.push(await sample(directory, files, entities));
    console.log(JSON.stringify({ count, percent, samples }));
  }
} finally {
  await rm(parent, { recursive: true });
}
