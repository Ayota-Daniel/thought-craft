import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { TFile, TFolder, type App } from 'obsidian';
import type { VaultSnapshot } from '../src/infrastructure/data-model-v2/migration';
import { planMigration as planNoteMigration } from '../src/infrastructure/data-model-v2/migration';
import { captureIdea } from '../src/application/capture-idea';
import {
  readMarkdown,
  renderMarkdown,
  type Fields,
} from '../src/infrastructure/data-model-v2/markdown';
import { EntityIndex } from '../src/infrastructure/entity-index';
import { ObsidianEntityRepository } from '../src/infrastructure/obsidian-entity-repository';
import { EntityTypeRegistry } from '../src/application/entity-type-registry';
import { WorkspaceRegistry } from '../src/application/workspace-registry';
import { RelationTypeRegistry } from '../src/application/relation-type-registry';
import { WorkspaceBoardStore } from '../src/application/workspace-board-store';
import { projectBoard } from '../src/application/board-projection';
import { queryInbox, EMPTY_INBOX_FILTERS } from '../src/application/inbox-query';
import { projectPlot } from '../src/application/plot-query';
import { projectPlotThreads } from '../src/application/plot-threads';
import { resolveSchemaField } from '../src/domain/property-schema';
import { settingsFromData } from '../src/settings/settings';
import {
  ConfigurationStore,
  loadConfiguration,
  type ConfigIO,
} from '../src/infrastructure/portable-config/persistence';
import {
  applyPortableMigration,
  inspectPortableSelection,
  planPortableMigration,
  readMigrationJournal,
  restorePortableMigration,
  selectPortableProject,
} from '../src/infrastructure/portable-config/migration';
import {
  archivedProjectPath,
  configText,
  defaultProjectPath,
  journalPath,
  readProject,
  readTechnical,
} from '../src/infrastructure/portable-config/model';
import { readFixture, readUtf8, sha256 } from '../experiments/m13b-pilot/fixture-store';
import {
  fixtureIO,
  seedPortableFixture,
  technicalPath,
} from '../experiments/m15-pilot/fixture-config';
import { CREATED_AT, OTHER_ID, RELATION_ID, SOURCE_ID, TARGET_ID } from './entity-fixtures';

const sectionId = '45102962-25d4-45d5-9943-449810d6d4ae';
const dormantId = '731704a7-73e2-4346-800c-473cb59a6dd5';
const board = {
  workspaceId: 'default',
  memo: { untouched: true },
  nodes: {
    [SOURCE_ID]: { x: 40, y: 50, note: 'do not drop' },
    [dormantId]: { x: 400, y: 200 },
  },
  groups: [
    {
      id: 'group-00000000-0000-4000-8000-000000000010',
      label: 'Stage',
      x: 0,
      y: 0,
      width: 800,
      height: 600,
      entityIds: [SOURCE_ID, dormantId],
      custom: 17,
    },
  ],
  viewport: { x: 10, y: 3, zoom: 0.75, monitor: 'old' },
};
const schema = {
  key: 'rank',
  label: 'Importance',
  type: 'rating',
  max: 5,
  defaultValue: 2,
  retired: false,
  markdownKey: 'scene_rank',
  customRule: true,
} as const;
const workspaces = [
  {
    id: 'default',
    label: 'Story project',
    builtIn: true,
    retired: false,
    enabledExperiences: ['story'],
    enabledEntityTypeIds: ['idea', 'scene', 'plot-thread', 'story-section', 'research'],
    relationTypes: [
      {
        id: 'echoes',
        label: 'Echoes',
        retired: false,
        sourceEntityTypeIds: ['scene'],
        targetEntityTypeIds: ['scene'],
      },
    ],
  },
  {
    id: 'research',
    label: 'Research',
    builtIn: false,
    retired: false,
    enabledExperiences: [],
    enabledEntityTypeIds: ['idea', 'research'],
    relationTypes: [],
  },
];
const config = {
  configVersion: 8,
  activeWorkspaceId: 'research',
  entitiesFolder: 'Project/Idea bin',
  defaultWorkspace: 'research',
  foreign_settings: { exact: ['preserve', 0, false] },
  boards: [board],
  workspaces,
  entityTypes: [
    {
      id: 'scene',
      label: 'Scene',
      folderName: 'Scenes',
      builtIn: true,
      retired: false,
      properties: [schema],
    },
    {
      id: 'research',
      label: 'Research',
      folderName: 'Research',
      builtIn: false,
      retired: false,
      properties: [],
    },
  ],
};
const legacy = configText(config);
const temporary: string[] = [];
afterEach(async () => {
  for (const root of temporary.splice(0)) await rm(root, { recursive: true, force: true });
});
async function root() {
  const result = await mkdtemp(join(tmpdir(), 'thoughtcraft-m15-test-'));
  temporary.push(result);
  return result;
}
function note(path: string, id: string, type: string, v2: boolean, extra: string[] = []) {
  const pre = v2 ? 'tc' : 'bs';
  return {
    path,
    text: [
      '---',
      ...(v2 ? ['tc_data_version: 2'] : []),
      `${pre}_id: ${id}`,
      `${pre}_type: ${type}`,
      `${pre}_workspace: default`,
      `${pre}_status: ${type === 'idea' ? 'inbox' : 'exploring'}`,
      `${pre}_created: '${CREATED_AT}'`,
      `${pre}_updated: '${CREATED_AT}'`,
      ...extra,
      '---',
      'Body with [[Native links]] and trailing spaces.  ',
      '',
    ].join('\n'),
  };
}
const notes = [
  note('Scene.md', SOURCE_ID, 'scene', true, [
    `tc_story: { section_id: ${sectionId}, order: 2500 }`,
    'tc_schema_keys: { rank: scene_rank }',
    'scene_rank: 4',
    `tc_relations: [{ id: ${RELATION_ID}, target_entity_id: ${TARGET_ID}, type: related-to, created_at: '${CREATED_AT}' }]`,
  ]),
  note('Thread.md', TARGET_ID, 'plot-thread', false),
  note('Section.md', sectionId, 'story-section', false, ['bs_story: { order: 1000 }']),
  note('Idea.md', OTHER_ID, 'idea', false),
];
const snap = (configuration: string | null, rows = notes): VaultSnapshot => ({
  notes: rows,
  configuration,
  complete: true,
  propertyTypes: { scene_rank: 'number' },
});
async function fixture(configuration: string | null = legacy, rows = notes) {
  const session = await seedPortableFixture(await root(), snap(configuration, rows));
  const io = fixtureIO(session);
  return { session, io };
}
async function activate(io: ConfigIO) {
  const plan = await planPortableMigration(io, technicalPath);
  await applyPortableMigration(io, technicalPath, plan, plan.sha256);
  return plan;
}

describe('portable configuration with real fixture files', () => {
  it.each(['config-v3', 'config-v7', 'm11', 'm7-upgrade'])(
    'supports %s without modifying the legacy source while planning',
    async (name) => {
      const text = await readFile(`tests/fixtures/m13a/${name}/data.json`, 'utf8');
      const { io } = await fixture(text, []);
      const loaded = await loadConfiguration(io, technicalPath, true);
      expect(loaded.pointer).toBeUndefined();
      expect(await io.read(technicalPath)).toBe(text);
      const plan = await planPortableMigration(io, technicalPath);
      expect(await io.read(defaultProjectPath)).toBeNull();
      expect(await io.read(journalPath)).toBeNull();
      expect(await io.read(technicalPath)).toBe(text);
      await applyPortableMigration(io, technicalPath, plan, plan.sha256);
      const project = readProject((await io.read(defaultProjectPath))!);
      const raw = JSON.parse(text);
      expect(project.creative).toMatchObject({ entitiesFolder: raw.entitiesFolder });
      if (raw.boards) expect(project.creative.boards).toEqual(raw.boards);
      if (raw.user_setting)
        expect(readTechnical(await io.read(technicalPath)).fields.user_setting).toEqual(
          raw.user_setting,
        );
      if (raw.user_unknown)
        expect(readTechnical(await io.read(technicalPath)).fields.user_unknown).toEqual(
          raw.user_unknown,
        );
      expect(await io.read(technicalPath)).toBe(plan.activation);
    },
  );

  it('creates a blank portable project explicitly without creating notes or enabling Story', async () => {
    const { io, session } = await fixture(null, []);
    const before = await loadConfiguration(io, technicalPath, true);
    expect(before.technical).toBeNull();
    const plan = await activate(io);
    expect(readProject(plan.project).creative).toMatchObject({
      boards: [],
      workspaces: [expect.objectContaining({ id: 'default', enabledExperiences: [] })],
    });
    expect((await readFixture(session)).notes).toEqual([]);
    await expect(loadConfiguration(io, technicalPath, false)).rejects.toThrow(/isolated M15 pilot/);
  });

  it('serializes creative and technical writes and preserves unknown and dormant fields', async () => {
    const { io } = await fixture();
    await activate(io);
    const loaded = await loadConfiguration(io, technicalPath, true);
    const current = new ConfigurationStore(io, technicalPath, loaded);
    const registry = new EntityTypeRegistry(loaded.data.entityTypes, async (entityTypes) => {
      await current.save({ entityTypes });
    });
    const ids = registry.getActive().map(({ id }) => id);
    const workspaceRegistry = new WorkspaceRegistry(
      loaded.data.workspaces,
      'default',
      ids,
      async ({ workspaces }) => {
        await current.save({ workspaces });
      },
    );
    const index = new EntityIndex();
    const boards = new WorkspaceBoardStore(
      loaded.data.boards,
      workspaceRegistry,
      index,
      async (boards) => {
        await current.save({ boards });
      },
    );
    await Promise.all([
      registry.updateProperty('scene', 'rank', { markdownKey: 'new_rank' }),
      workspaceRegistry.update('research', { label: 'Research revised' }),
      boards.setViewport('default', { x: 15, y: 22, zoom: 1 }),
      current.save({ activeWorkspaceId: 'default' }),
    ]);
    const next = await loadConfiguration(io, technicalPath, true);
    expect(next.data).toMatchObject({
      activeWorkspaceId: 'default',
      foreign_settings: config.foreign_settings,
      entityTypes: expect.arrayContaining([
        expect.objectContaining({
          id: 'scene',
          properties: [expect.objectContaining({ markdownKey: 'new_rank', customRule: true })],
        }),
      ]),
      workspaces: expect.arrayContaining([
        expect.objectContaining({ id: 'research', label: 'Research revised' }),
      ]),
      boards: [{ ...board, viewport: { x: 15, y: 22, zoom: 1, monitor: 'old' } }],
    });
    expect(JSON.parse(next.technical!)).not.toHaveProperty('boards');
    expect(next.project?.creative).not.toHaveProperty('activeWorkspaceId');
  });

  it('blocks stale sessions and holds the last projected state on a failed save', async () => {
    const { io, session } = await fixture();
    await activate(io);
    const state = await loadConfiguration(io, technicalPath, true);
    const stale = new ConfigurationStore(io, technicalPath, state);
    const latest = new ConfigurationStore(io, technicalPath, state);
    await latest.save({ activeWorkspaceId: 'default' });
    await expect(stale.save({ boards: [] })).rejects.toThrow(/changed or is unavailable/);
    expect(readProject((await io.read(defaultProjectPath))!).creative.boards).toEqual([board]);
    const before = (await loadConfiguration(io, technicalPath, true)).projectText!;
    await rm(join(session.vault, defaultProjectPath));
    await expect(latest.assertNoteWritesAllowed()).rejects.toThrow(/unavailable/);
    await expect(loadConfiguration(io, technicalPath, true)).rejects.toThrow(/unavailable/);
    await io.create(defaultProjectPath, before);
    const fault = new ConfigurationStore(
      {
        ...io,
        replace: async () => {
          throw new Error('I/O');
        },
      },
      technicalPath,
      await loadConfiguration(io, technicalPath, true),
    );
    const boards = new WorkspaceBoardStore(
      [board],
      new WorkspaceRegistry(workspaces, 'default', []),
      new EntityIndex(),
      async (boards) => {
        await fault.save({ boards });
      },
    );
    await expect(boards.setViewport('default', { x: 15, y: 20, zoom: 1 })).rejects.toThrow('I/O');
    expect(boards.getBoard('default').viewport).toMatchObject({ x: 10, y: 3, zoom: 0.75 });
    expect(await io.read(defaultProjectPath)).toBe(before);
  });

  it('refuses invalid files, versions, duplicate keys, a conflicting pointer or foreign destination', async () => {
    for (const content of [
      '{"boards":[],"boards":[]}',
      '{"configVersion":10}',
      '{"portableProject":null}',
      '{',
    ]) {
      const { io } = await fixture(content);
      await expect(loadConfiguration(io, technicalPath, true)).rejects.toThrow();
      expect(await io.read(technicalPath)).toBe(content);
    }
    const { io, session } = await fixture();
    await io.create(defaultProjectPath, '{"data":"foreign"}');
    await expect(planPortableMigration(io, technicalPath)).rejects.toThrow(/already exists/);
    expect(await io.read(defaultProjectPath)).toBe('{"data":"foreign"}');
    await rm(join(session.vault, defaultProjectPath));
    const plan = await activate(io);
    await io.replace(
      defaultProjectPath,
      plan.project,
      plan.project.replace('"version": 1', '"version": 2'),
    );
    await expect(loadConfiguration(io, technicalPath, true)).rejects.toThrow(/Unsupported/);
    expect(await io.read(technicalPath)).toBe(plan.activation);
  });

  it('leaves foreign files alone in an existing folder and refuses a folder collision', async () => {
    const { io } = await fixture();
    await io.create('Thoughtcraft', 'Foreign file at the folder path');
    await expect(planPortableMigration(io, technicalPath)).rejects.toThrow();
    expect(await io.read('Thoughtcraft')).toBe('Foreign file at the folder path');

    const existing = await fixture();
    await existing.io.create('Thoughtcraft/Readme.md', 'Existing vault content');
    await activate(existing.io);
    expect(await existing.io.read('Thoughtcraft/Readme.md')).toBe('Existing vault content');
  });

  it('requires explicit attachment, distinguishes multiple copies and relocates a missing path by project identity', async () => {
    const origin = await fixture();
    const plan = await activate(origin.io);
    const { io, session } = await fixture(null, []);
    const moved = 'Archive/Project/project.json';
    await io.create(defaultProjectPath, plan.project);
    await io.create(moved, plan.project);
    await expect(loadConfiguration(io, technicalPath, true)).rejects.toThrow(/explicit/);
    await expect(inspectPortableSelection(io, technicalPath, defaultProjectPath)).rejects.toThrow(
      /More than one/,
    );
    await rm(join(session.vault, moved));
    const selection = await inspectPortableSelection(io, technicalPath, defaultProjectPath);
    await selectPortableProject(io, technicalPath, selection);
    const technicalText = (await io.read(technicalPath))!;
    const technical = JSON.parse(technicalText);
    technical.portableProject.user_extension = 'keep after relocation';
    await io.replace(technicalPath, technicalText, configText(technical));
    await rename(join(session.vault, defaultProjectPath), join(session.vault, moved));
    await expect(loadConfiguration(io, technicalPath, true)).rejects.toThrow(/unavailable/);
    const originalPointer = (await io.read(technicalPath))!;
    await rm(join(session.vault, technicalPath));
    await expect(loadConfiguration(io, technicalPath, false)).rejects.toThrow(/explicit/);
    await io.create(technicalPath, originalPointer);
    const relocation = await inspectPortableSelection(io, technicalPath, moved);
    await selectPortableProject(io, technicalPath, relocation);
    expect(JSON.parse((await io.read(technicalPath))!).portableProject.user_extension).toBe(
      'keep after relocation',
    );
    expect((await loadConfiguration(io, technicalPath, true)).pointer).toEqual({
      id: selection.project.id,
      path: moved,
    });
  });
});

describe('migration interruption and rollback', () => {
  it.each([
    'before backup',
    'after backup',
    'during creation',
    'after creation',
    'failed read-back',
    'before activation',
    'after activation',
  ])('preserves evidence when interrupted %s', async (stage) => {
    const { io } = await fixture();
    const plan = await planPortableMigration(io, technicalPath);
    let failure = stage;
    const broken: ConfigIO = {
      ...io,
      async create(path, text) {
        if (path === journalPath && failure === 'before backup') throw new Error('interrupted');
        if (path === defaultProjectPath && failure === 'during creation') {
          await io.create(path, text.slice(0, 15));
          throw new Error('interrupted');
        }
        await io.create(path, text);
        if (
          (path === journalPath && failure === 'after backup') ||
          (path === defaultProjectPath && failure === 'after creation')
        )
          throw new Error('interrupted');
      },
      async read(path) {
        const value = await io.read(path);
        if (path === defaultProjectPath && value !== null && failure === 'failed read-back') {
          failure = '';
          return 'different';
        }
        return value;
      },
      async replace(path, previous, next) {
        if (failure === 'before activation') throw new Error('interrupted');
        await io.replace(path, previous, next);
        if (failure === 'after activation') throw new Error('interrupted');
      },
    };
    await expect(
      applyPortableMigration(broken, technicalPath, plan, plan.sha256),
    ).rejects.toThrow();
    expect(await io.read(technicalPath)).toBe(
      stage === 'after activation' ? plan.activation : legacy,
    );
    if (stage === 'during creation') {
      const partial = await io.read(defaultProjectPath);
      await expect(applyPortableMigration(io, technicalPath, plan, plan.sha256)).rejects.toThrow(
        /changed/,
      );
      expect(await io.read(defaultProjectPath)).toBe(partial);
      return;
    }
    await applyPortableMigration(io, technicalPath, plan, plan.sha256);
    await applyPortableMigration(io, technicalPath, plan, plan.sha256);
    expect(await io.read(defaultProjectPath)).toBe(plan.project);
    expect((await loadConfiguration(io, technicalPath, true)).data.boards).toEqual([board]);
  });

  it('keeps the original backup and blocks writes after a partially persisted activation', async () => {
    const { io, session } = await fixture();
    const plan = await planPortableMigration(io, technicalPath);
    const broken: ConfigIO = {
      ...io,
      async replace(path) {
        await writeFile(join(session.vault, path), '{"portableProject":');
        throw new Error('activation interrupted');
      },
    };
    await expect(applyPortableMigration(broken, technicalPath, plan, plan.sha256)).rejects.toThrow(
      /interrupted/,
    );
    await expect(loadConfiguration(io, technicalPath, true)).rejects.toThrow(/invalid/);
    await expect(applyPortableMigration(io, technicalPath, plan, plan.sha256)).rejects.toThrow(
      /changed/,
    );
    expect((await readMigrationJournal((await io.read(journalPath))!)).original).toBe(legacy);
    expect(await io.read(defaultProjectPath)).toBe(plan.project);
    expect(await io.read(technicalPath)).toBe('{"portableProject":');
  });

  it('verifies original bytes and restores only when the active configuration is unchanged', async () => {
    const original = '\uFEFF' + legacy.replace(/\n/g, '\r\n');
    const { io, session } = await fixture(original);
    const plan = await activate(io);
    const journal = (await io.read(journalPath))!;
    await io.replace(journalPath, journal, journal.replace(plan.sha256, '0'.repeat(64)));
    await expect(restorePortableMigration(io, technicalPath, plan.sha256)).rejects.toThrow(
      /differs/,
    );
    await writeFile(join(session.vault, journalPath), journal);
    await restorePortableMigration(io, technicalPath, plan.sha256);
    await restorePortableMigration(io, technicalPath, plan.sha256);
    expect(await io.read(defaultProjectPath)).toBeNull();
    expect(await io.read(archivedProjectPath)).toBe(plan.project);
    expect(sha256((await io.read(technicalPath))!)).toBe(sha256(original));
    expect((await loadConfiguration(io, technicalPath, true)).pointer).toBeUndefined();
  });

  it('blocks stale plans and in-place rollback after editing, and restores original config in a separate copy', async () => {
    const { io, session } = await fixture();
    const plan = await planPortableMigration(io, technicalPath);
    await io.replace(technicalPath, legacy, legacy + '\n');
    await expect(applyPortableMigration(io, technicalPath, plan, plan.sha256)).rejects.toThrow(
      /changed/,
    );
    expect(await io.read(journalPath)).toBeNull();
    await io.replace(technicalPath, legacy + '\n', legacy);
    await applyPortableMigration(io, technicalPath, plan, plan.sha256);
    const external = plan.project.replace('Story project', 'New story project');
    await io.replace(defaultProjectPath, plan.project, external);
    await expect(restorePortableMigration(io, technicalPath, plan.sha256)).rejects.toThrow(
      /separate copy/,
    );
    const backup = await readMigrationJournal((await io.read(journalPath))!);
    const copy = await fixture(backup.original);
    expect(await readFixture(copy.session)).toMatchObject({
      configuration: legacy,
      notes: expect.arrayContaining(notes),
    });
    expect(await io.read(defaultProjectPath)).toBe(external);
    expect((await readFixture(session)).notes).toEqual((await readFixture(copy.session)).notes);
    const m13bPlan = planNoteMigration(await readFixture(session));
    expect(m13bPlan.blockers.join(' ')).toMatch(/configuration version/i);
  });
});

describe('transferring a project with and without notes', () => {
  it.each([true, false])(
    'opens from a copy with notes = %s and no original technical data',
    async (full) => {
      const original = await fixture();
      const plan = await activate(original.io);
      const dest = await fixture(null, full ? notes : []);
      await dest.io.create(defaultProjectPath, plan.project);
      expect(await dest.io.read(technicalPath)).toBeNull();
      const selection = await inspectPortableSelection(dest.io, technicalPath, defaultProjectPath);
      await selectPortableProject(dest.io, technicalPath, selection);
      const loaded = await loadConfiguration(dest.io, technicalPath, true);
      const { data } = loaded;
      const configurationStore = new ConfigurationStore(dest.io, technicalPath, loaded);
      const types = new EntityTypeRegistry(data.entityTypes);
      const registry = new WorkspaceRegistry(
        data.workspaces,
        data.activeWorkspaceId,
        types.getActive().map(({ id }) => id),
      );
      const relations = new RelationTypeRegistry(registry, types);
      const index = new EntityIndex();
      const boardStore = new WorkspaceBoardStore(data.boards, registry, index);
      const files = new Map(
        (full ? notes : []).map(({ path }) => [
          path,
          new (TFile as unknown as new (path: string) => TFile)(path),
        ]),
      );
      const folders = new Map<string, TFolder>();
      const read = (file: TFile) => readUtf8(join(dest.session.vault, file.path));
      const process = async (file: TFile, change: (contents: string) => string) => {
        const next = change(await read(file));
        await writeFile(join(dest.session.vault, file.path), next);
        return next;
      };
      const app = {
        vault: {
          getMarkdownFiles: () => [...files.values()],
          getAbstractFileByPath: (path: string) => files.get(path) ?? folders.get(path),
          read,
          readBinary: async (file: TFile) => new TextEncoder().encode(await read(file)).buffer,
          process,
          async createFolder(path: string) {
            await mkdir(join(dest.session.vault, path), { recursive: true });
            folders.set(path, new TFolder());
          },
          async create(path: string, text: string) {
            await writeFile(join(dest.session.vault, path), text, { flag: 'wx' });
            const file = new (TFile as unknown as new (path: string) => TFile)(path);
            Object.assign(file, { basename: path.split('/').pop()?.replace(/\.md$/, '') });
            files.set(path, file);
            return file;
          },
        },
        fileManager: {
          processFrontMatter(file: TFile, change: (fields: Fields) => void) {
            return process(file, (text) => {
              const markdown = readMarkdown(text);
              change(markdown.fields);
              return renderMarkdown(markdown, markdown.fields);
            });
          },
        },
      } as unknown as App;
      const repository = new ObsidianEntityRepository(
        app,
        index,
        () => settingsFromData(data),
        types,
        registry,
        relations,
        undefined,
        undefined,
        () => configurationStore.assertNoteWritesAllowed(),
      );
      await repository.rebuild();
      await boardStore.cleanupDeletedEntities();
      expect((await readFixture(dest.session)).notes).toEqual(
        full ? (await readFixture(original.session)).notes : [],
      );
      expect(await dest.io.read(defaultProjectPath)).toBe(plan.project);
      expect(types.get('research')?.folderName).toBe('Research');
      expect(registry.get('research')?.enabledExperiences).toEqual([]);
      expect(registry.get('default')?.enabledExperiences).toEqual(['story']);
      expect(registry.get('default')?.relationTypes[0]?.id).toBe('echoes');
      expect(settingsFromData(data).entitiesFolder).toBe('Project/Idea bin');
      expect(boardStore.getBoard('default')).toMatchObject({
        nodes: { [SOURCE_ID]: { x: 40, y: 50 }, [dormantId]: { x: 400, y: 200 } },
        groups: [expect.objectContaining({ entityIds: [SOURCE_ID, dormantId] })],
        viewport: { x: 10, y: 3, zoom: 0.75 },
      });
      expect(projectBoard(boardStore.getBoard('default'), index).entities).toHaveLength(
        full ? 1 : 0,
      );
      if (full) {
        const scene = index.requireEntity(SOURCE_ID);
        expect(scene.id).toBe(SOURCE_ID);
        expect(scene.storage).toBe('v2');
        expect(index.getById(TARGET_ID)?.storage).toBeUndefined();
        expect(
          resolveSchemaField(types.get('scene')!.properties[0]!, scene.schemaValues).value,
        ).toBe(4);
        expect(index.getOutgoingRelations(SOURCE_ID)[0]?.target?.id).toBe(TARGET_ID);
        expect(projectPlot(index, 'default').sequence[0]?.story?.order).toBe(2500);
        expect(projectPlotThreads(index, 'default')[0]?.sequence[0]?.scene.id).toBe(SOURCE_ID);
        expect(
          queryInbox(
            index.getAll(),
            'default',
            'Idea',
            EMPTY_INBOX_FILTERS,
            'newest',
            boardStore.getBoard('default'),
            types,
          ).map(({ id }) => id),
        ).toEqual([OTHER_ID]);
        const rank = resolveSchemaField(types.get('scene')!.properties[0]!, scene.schemaValues);
        const before = readMarkdown(await readUtf8(join(dest.session.vault, scene.filePath)));
        await repository.setSchemaValue(SOURCE_ID, rank, 3);
        const edited = readMarkdown(await readUtf8(join(dest.session.vault, scene.filePath)));
        expect(edited.fields.scene_rank).toBe(3);
        expect(edited.body).toBe(before.body);
        const captured = await captureIdea('Portable capture', 'default', repository);
        expect(captured.filePath).toBe('Project/Idea bin/Portable capture.md');
        const capturedFields = readMarkdown(
          await readUtf8(join(dest.session.vault, captured.filePath)),
        ).fields;
        expect(capturedFields).toHaveProperty('bs_id', captured.id);
        expect(capturedFields).not.toHaveProperty('tc_data_version');

        await mkdir(join(dest.session.vault, 'Duplicates'));
        const duplicatePath = 'Duplicates/Scene.md';
        const v1Claim = note(duplicatePath, SOURCE_ID, 'scene', false);
        await writeFile(join(dest.session.vault, duplicatePath), v1Claim.text);
        const duplicate = new (TFile as unknown as new (path: string) => TFile)(duplicatePath);
        files.set(duplicatePath, duplicate);
        await repository.syncFile(duplicate);
        expect(index.describeConflict(SOURCE_ID)).toContain(duplicatePath);
        expect(projectBoard(boardStore.getBoard('default'), index).entities).toEqual([]);
        await boardStore.cleanupDeletedEntities();
        expect(boardStore.getBoard('default').nodes[dormantId]).toEqual({ x: 400, y: 200 });
        expect(await dest.io.read(defaultProjectPath)).toBe(plan.project);
      }
      repository.dispose();
    },
  );
});
