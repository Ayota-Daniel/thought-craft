/* SPDX-License-Identifier: MPL-2.0 */

import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { EntityTypeRegistry } from '../src/application/entity-type-registry';
import { RegistryWrites } from '../src/application/registry-writes';
import {
  WorkspaceRegistry,
  type WorkspaceConfiguration,
} from '../src/application/workspace-registry';
import { TemplateInstallation, type TypeChoice } from '../src/application/template-installation';
import { templateFromWorkspace } from '../src/application/template-export';
import { EntityIndex } from '../src/infrastructure/entity-index';
import { countCollectionTypes, queryCollection } from '../src/application/collection-query';
import { paginateInbox } from '../src/application/inbox-pagination';
import { storyEnabled } from '../src/application/story-query';
import { RelationTypeRegistry } from '../src/application/relation-type-registry';
import { TemplateCatalog } from '../src/infrastructure/template-catalog';
import { readTemplate, templateText } from '../src/infrastructure/template-json';
import {
  ConfigurationStore,
  loadConfiguration,
  type ConfigIO,
} from '../src/infrastructure/portable-config/persistence';
import {
  activatedTechnical,
  configText,
  defaultProjectPath,
  prepareProject,
} from '../src/infrastructure/portable-config/model';
import { readMarkdown } from '../src/infrastructure/data-model-v2/markdown';
import { readStoredNote } from '../src/infrastructure/data-model-v2/stored-note';
import type { EntityTypeDefinition } from '../src/domain/entity-type';
import { CREATED_AT, SOURCE_ID, TARGET_ID } from './entity-fixtures';
import official from '../src/templates/official.json';

const game = readTemplate(
  JSON.stringify(official.find((template) => template.id === 'game-design')),
);
const research = readTemplate(
  JSON.stringify(official.find((template) => template.id === 'scientific-research')),
);
const story = readTemplate(JSON.stringify(official.find((template) => template.id === 'story')));
const configPath = '.obsidian/plugins/thought-craft/data.json';

function setup({
  definitions,
  rawWorkspaces,
  save,
}: {
  definitions?: unknown;
  rawWorkspaces?: unknown;
  save?: (delta: Record<string, unknown>) => Promise<unknown>;
} = {}) {
  const writes = new RegistryWrites();
  const saveTypes = (types: readonly EntityTypeDefinition[]) =>
    save?.({ entityTypes: types }).then(() => undefined) ?? Promise.resolve();
  const saveWorkspaces = (configuration: WorkspaceConfiguration) =>
    save?.({ workspaces: configuration.workspaces }).then(() => undefined) ?? Promise.resolve();
  const types = new EntityTypeRegistry(definitions, saveTypes, writes);
  const workspaces = new WorkspaceRegistry(
    rawWorkspaces,
    'default',
    ['idea'],
    saveWorkspaces,
    writes,
  );
  const persist = vi.fn(async (entityTypes, workspaces) => {
    await save?.({ entityTypes, workspaces });
  });
  const index = new EntityIndex();
  const installer = new TemplateInstallation(types, workspaces, persist, () =>
    index.configurationReferences(),
  );
  return { types, workspaces, installer, persist, index };
}

function intent(template = game, id = 'first-project', choices = new Map<string, TypeChoice>()) {
  return { template, id, label: 'First project', choices };
}

function entity(id: string, workspaceId: string, title: string) {
  return {
    id,
    workspaceId,
    type: 'item',
    title,
    filePath: title + '.md',
    status: 'exploring' as const,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    relations: [],
    properties: [],
    propertyIssues: [],
    schemaValues: {},
    relationIssues: [],
  };
}

function memoryIO() {
  const files = new Map<string, string>();
  const io = {
    async read(path: string) {
      return files.get(path) ?? null;
    },
    async create(path: string, text: string) {
      if (files.has(path)) throw new Error('File exists');
      files.set(path, text);
    },
    async replace(path: string, before: string, after: string) {
      if (files.get(path) !== before) throw new Error('External change');
      files.set(path, after);
    },
  };
  return { io, files, catalogue: new TemplateCatalog(io, () => files.keys()) };
}

describe('declarative templates', () => {
  it('round-trips the five official environments without code in their definitions', () => {
    expect(official.map((value) => readTemplate(templateText(value)).id)).toEqual([
      'free-thinking',
      'game-design',
      'scientific-research',
      'project-design',
      'story',
    ]);
  });

  it.each([
    ['format version', { ...game, formatVersion: 2 }],
    ['code field', { ...game, script: 'globalThis.run()' }],
    ['loader URL', { ...game, url: 'https://example.test/library.js' }],
    ['layout', { ...game, positions: {} }],
    ['duplicate ids', { ...game, types: [...game.types, game.types[0]] }],
    ['unknown collection type', { ...game, collections: [{ id: 'x', typeId: 'bad', label: 'X' }] }],
    [
      'unknown relation type',
      { ...game, relations: [{ ...game.relations[0], targetEntityTypeIds: ['x'] }] },
    ],
    ['unknown capability', { ...game, capabilities: ['roadmap'] }],
    ['missing Story types', { ...game, capabilities: ['story'] }],
    ['unknown built-in', { ...game, types: [{ id: 'never-seen', useBuiltin: true }] }],
  ])('rejects %s', (_, template) => {
    expect(() => readTemplate(JSON.stringify(template))).toThrow();
  });

  it.each([
    '/ssh',
    '../secret',
    '.obsidian',
    'Draft/../Secrets',
    'C:\\Secrets',
    'Stuff//Files',
    'con',
  ])('rejects nonportable folder %s', (folderName) =>
    expect(() =>
      readTemplate(
        JSON.stringify({
          ...game,
          types: game.types.map((type) => (type.id === 'item' ? { ...type, folderName } : type)),
        }),
      ),
    ).toThrow(),
  );

  it('rejects ambiguous JSON, oversized files, invalid defaults and reserved bindings', () => {
    expect(() => readTemplate('{"name":"one","name":"two"}')).toThrow(/ambiguous/);
    expect(() => readTemplate(' '.repeat(262145))).toThrow(/256 KiB/);
    for (const changes of [{ defaultValue: 'bad' }, { markdownKey: 'tc_id' }]) {
      expect(() =>
        readTemplate(
          JSON.stringify({
            ...game,
            types: game.types.map((type) =>
              type.id === 'item'
                ? {
                    ...type,
                    properties: [
                      { key: 'cost', label: 'Cost', retired: false, type: 'number', ...changes },
                    ],
                  }
                : type,
            ),
          }),
        ),
      ).toThrow();
    }
  });
});

describe('installing into global configuration', () => {
  it('keeps empty Workspaces and installs several domains while publishing coherent snapshots', async () => {
    const { types, workspaces, installer, persist } = setup();
    await workspaces.create({ id: 'empty', label: 'Empty' });
    expect(workspaces.get('empty')?.template).toBeUndefined();
    const events: string[] = [];
    workspaces.subscribe(() => {
      expect(types.get('item') || types.get('hypothesis')).toBeDefined();
      events.push('workspaces');
    });
    types.subscribe(() => {
      expect(workspaces.get('game') || workspaces.get('research')).toBeDefined();
      events.push('types');
    });
    const abandoned = installer.preview(intent(game, 'abandoned'));
    expect(abandoned.workspace.id).toBe('abandoned');
    expect(persist).not.toHaveBeenCalled();

    await installer.preview(intent(game, 'game')).confirm();
    await installer.preview(intent(research, 'research')).confirm();
    expect(events).toEqual(['workspaces', 'types', 'workspaces', 'types']);
    expect(workspaces.getActive().id).toBe('default');
    expect(workspaces.get('game')?.enabledExperiences).toEqual([]);
    expect(types.get('hypothesis')?.properties[0]?.key).toBe('confidence');
    expect(types.get('item')?.properties[0]?.key).toBe('damage');
    expect(workspaces.get('abandoned')).toBeUndefined();
  });

  it('requires explicit reuse and installs twice without a second copy of the types', async () => {
    const { types, workspaces, installer } = setup();
    await installer.preview(intent()).confirm();
    expect(() => installer.preview(intent(game, 'second-project'))).toThrow(/explicit reuse/);
    const count = types.getAll().length;
    const choices = new Map<string, TypeChoice>(
      game.types.map(({ id }) => [id, { mode: 'reuse' }]),
    );
    const second = installer.preview(intent(game, 'second-project', choices));
    expect(second.reused).toHaveLength(game.types.length);
    await second.confirm();
    expect(types.getAll()).toHaveLength(count);
    expect(workspaces.get('second-project')?.enabledEntityTypeIds).toEqual(
      workspaces.get('first-project')?.enabledEntityTypeIds,
    );
  });

  it('remaps independent variants through collections and directed relationship constraints', async () => {
    const item = {
      id: 'item',
      label: 'Item',
      folderName: 'Items',
      builtIn: false,
      retired: false,
      properties: [],
    };
    const { types, workspaces, installer } = setup({ definitions: [item] });
    expect(() =>
      installer.preview(intent(game, 'game', new Map([['item', { mode: 'reuse' }]]))),
    ).toThrow(/cannot be reused/);
    const choices = new Map<string, TypeChoice>([
      ['item', { mode: 'create', id: 'game-item', folderName: 'Game/Items' }],
    ]);
    await installer.preview(intent(game, 'game', choices)).confirm();
    expect(types.get('item')).toEqual(item);
    expect(workspaces.get('game')?.collections?.find(({ id }) => id === 'item')?.typeId).toBe(
      'game-item',
    );
    const relations = new RelationTypeRegistry(workspaces, types);
    const quest = { id: SOURCE_ID, workspaceId: 'game', type: 'quest' };
    expect(() =>
      relations.validateNew(
        quest,
        { id: TARGET_ID, workspaceId: 'game', type: 'game-item' },
        'rewards',
      ),
    ).not.toThrow();
    expect(() =>
      relations.validateNew(quest, { id: TARGET_ID, workspaceId: 'game', type: 'item' }, 'rewards'),
    ).toThrow();
  });

  it('blocks a folder collision and a native-key mismatch until mapped explicitly', async () => {
    const foreign = {
      id: 'foreign',
      label: 'Foreign',
      folderName: 'ITEMS',
      builtIn: false,
      retired: false,
      properties: [{ key: 'damage', type: 'text', label: 'Damage', retired: false }],
    };
    const { installer } = setup({ definitions: [foreign] });
    expect(() => installer.preview(intent())).toThrow(/folder.*assigned/);
    const choices = new Map<string, TypeChoice>([
      ['item', { mode: 'create', folderName: 'Game/Items' }],
    ]);
    expect(() => installer.preview(intent(game, 'game', choices))).toThrow(/Markdown key damage/);
    choices.set('item', {
      mode: 'create',
      folderName: 'Game/Items',
      bindings: { damage: 'game_damage' },
    });
    const plan = installer.preview(intent(game, 'game', choices));
    expect(plan.additions.find((type) => type.id === 'item')?.properties[0]?.markdownKey).toBe(
      'game_damage',
    );
    await plan.confirm();
  });

  it('rejects remapping a Story capability identity and enables existing Story without generic copies', async () => {
    const { types, workspaces, installer } = setup();
    const scene = types.get('scene')!;
    const declaredScene = {
      id: 'scene',
      label: scene.label,
      folderName: scene.folderName,
      properties: scene.properties,
    };
    const custom = {
      ...story,
      types: story.types.map((type) => (type.id === 'scene' ? declaredScene : type)),
    };
    expect(() =>
      installer.preview(
        intent(
          custom,
          'narrative',
          new Map([['scene', { mode: 'create', id: 'custom-scene', folderName: 'Other Scenes' }]]),
        ),
      ),
    ).toThrow(/reserved/);
    await installer.preview(intent(story, 'narrative')).confirm();
    const workspace = workspaces.get('narrative')!;
    expect(storyEnabled(workspace)).toBe(true);
    expect(workspace.collections).toEqual([]);
    expect(workspace.enabledEntityTypeIds).toContain('plot-thread');
    expect(types.get('scene')).toBe(scene);
  });

  it('rejects orphan identities claimed by notes, including conflicting UUID claimants', async () => {
    const { installer, index } = setup();
    const plan = installer.preview(intent());
    index.upsert(entity(SOURCE_ID, 'first-project', 'Orphan'));
    index.upsert(entity(SOURCE_ID, 'another', 'Duplicate'));
    await expect(plan.confirm()).rejects.toThrow(/already referenced/);
    expect(() => installer.preview(intent(game, 'other'))).toThrow(/type ID item.*in use/);
    expect(index.getById(SOURCE_ID)).toBeUndefined();
  });

  it('keeps failed writes unpublished and preserves a newer concurrent edit', async () => {
    const { installer, persist, types, workspaces } = setup();
    const notify = vi.fn();
    types.subscribe(notify);
    workspaces.subscribe(notify);
    const blocked = installer.preview(intent());
    persist.mockRejectedValueOnce(new Error('disk failed'));
    await expect(blocked.confirm()).rejects.toThrow('disk failed');
    expect(notify).not.toHaveBeenCalled();
    expect(types.get('item')).toBeUndefined();
    expect(workspaces.get('first-project')).toBeUndefined();
    const edit = types.updateType('idea', { label: 'Thought' });
    await expect(blocked.confirm()).rejects.toThrow(/Configuration changed/);
    await edit;
    expect(types.label('idea')).toBe('Thought');
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it('keeps collection management separate from membership and orders search pages', async () => {
    const { workspaces, installer, index } = setup();
    await installer.preview(intent()).confirm();
    const current = workspaces.get('first-project')!;
    const configured = [...current.collections!].reverse();
    await workspaces.setCollections(current, configured);
    expect(workspaces.get(current.id)?.collections).toEqual(configured);
    await expect(workspaces.setCollections(current, [])).rejects.toThrow(/changed/);
    index.upsert(entity(SOURCE_ID, current.id, 'Rare item'));
    index.upsert(entity(TARGET_ID, 'another', 'Private item'));
    expect(countCollectionTypes(index.getAll(), current.id).get('item')).toBe(1);
    const matches = queryCollection(index.getAll(), current.id, 'item', ' rare ', 'az');
    expect(paginateInbox(matches, 1, 25).items.map(({ id }) => id)).toEqual([SOURCE_ID]);
  });
});

it('withholds both snapshots if configuration is written but fails read-back', async () => {
  const { io, files } = memoryIO();
  const configIO: ConfigIO = {
    ...io,
    async replace(path, before, after) {
      await io.replace(path, before, after);
      files.set(path, after + '\n');
    },
    async candidates() {
      return [];
    },
    async move() {
      throw new Error('Unexpected move');
    },
  };
  await configIO.create(configPath, configText({ configVersion: 8 }));
  const store = new ConfigurationStore(
    configIO,
    configPath,
    await loadConfiguration(configIO, configPath, false),
  );
  const { types, workspaces, installer } = setup({ save: (delta) => store.save(delta) });
  const pending = installer.preview(intent());
  await expect(pending.confirm()).rejects.toThrow(/could not be verified/);
  expect(types.get('item')).toBeUndefined();
  expect(workspaces.get('first-project')).toBeUndefined();
  await expect(pending.confirm()).rejects.toThrow(/configuration changed/);
  const reloaded = await loadConfiguration(configIO, configPath, false);
  const fresh = setup({
    definitions: reloaded.data.entityTypes,
    rawWorkspaces: reloaded.data.workspaces,
  });
  expect(fresh.types.get('item')).toBeDefined();
  expect(fresh.workspaces.get('first-project')).toBeDefined();
});

describe('local catalogue', () => {
  it('exports only structure then imports into a fresh vault with equivalent references', async () => {
    const original = setup();
    await original.installer.preview(intent()).confirm();
    const workspace = original.workspaces.get('first-project')!;
    const value = templateFromWorkspace(
      {
        ...workspace,
        introduction: 'Start with a mechanic.',
      },
      original.types,
      { id: 'my-game', name: 'My Game' },
    );
    const serialized = templateText(value);
    expect(serialized).not.toMatch(/first-project|viewport|nodes|groups|bs_id|tc_id/);
    expect(serialized).toContain('Start with a mechanic.');
    const { catalogue } = memoryIO();
    await (await catalogue.prepare(readTemplate(serialized), 'Community')).confirm();
    const imported = (await catalogue.list()).entries.find(
      ({ template }) => template.id === value.id,
    )!;
    expect(imported.source).toBe('Community');
    const fresh = setup();
    await fresh.installer
      .preview(intent(imported.template, 'restored', new Map([['idea', { mode: 'reuse' }]])))
      .confirm();
    expect(fresh.workspaces.get('restored')?.collections).toEqual(workspace.collections);
    expect(fresh.workspaces.get('restored')?.relationTypes).toEqual(workspace.relationTypes);
    expect(fresh.types.get('item')).toEqual(original.types.get('item'));
  });

  it('requires version advancement and leaves installed Workspaces unchanged', async () => {
    const { catalogue, files } = memoryIO();
    const value = { ...game, id: 'my-game' };
    await (await catalogue.prepare(value, 'Personal')).confirm();
    const { workspaces, installer } = setup();
    await installer.preview(intent(value)).confirm();
    const original = workspaces.get('first-project');
    await expect(catalogue.prepare(value, 'Personal')).rejects.toThrow(/already/);
    const update = await catalogue.prepare(
      { ...value, version: 2, description: 'Changed' },
      'Personal',
    );
    expect(update.previousVersion).toBe(1);
    await update.confirm();
    expect(workspaces.get('first-project')).toBe(original);
    expect(original?.template?.version).toBe(1);
    files.clear();
    expect(workspaces.get('first-project')).toBe(original);
  });

  it('rejects official IDs, external updates and overlapping publication under two catalogue paths', async () => {
    const { catalogue } = memoryIO();
    await expect(catalogue.prepare(game, 'Community')).rejects.toThrow(/reserved/);
    const value = { ...game, id: 'local-game' };
    const personal = await catalogue.prepare(value, 'Personal');
    const community = await catalogue.prepare(value, 'Community');
    await personal.confirm();
    await expect(community.confirm()).rejects.toThrow(/changed/);
    await expect(personal.confirm()).rejects.toThrow(/changed/);
  });
});

function diskIO(root: string): ConfigIO {
  const read = async (path: string) =>
    readFile(join(root, path), 'utf8').catch((error) => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
  return {
    read,
    async create(path, text) {
      await mkdir(dirname(join(root, path)), { recursive: true });
      await writeFile(join(root, path), text, { flag: 'wx' });
    },
    async replace(path, before, after) {
      if ((await read(path)) !== before) throw new Error('External change');
      await writeFile(join(root, path), after);
    },
    async move() {
      throw new Error('Unexpected move');
    },
    async candidates() {
      return [];
    },
  };
}

describe.each([
  { portable: false, mixed: false },
  { portable: false, mixed: true },
  { portable: true, mixed: false },
  { portable: true, mixed: true },
])('files on disk: portable=$portable mixed=$mixed', ({ portable, mixed }) => {
  it('saves both definitions at once, preserves notes and reloads the Workspace', async () => {
    const root = await mkdtemp(join(tmpdir(), 'thoughtcraft-m17b-'));
    try {
      const io = diskIO(root);
      const original = {
        configVersion: 8,
        entitiesFolder: 'Brainstorm/Ideas',
        boards: [],
        activeWorkspaceId: 'default',
      };
      const project = prepareProject(original, SOURCE_ID).project;
      await io.create(
        configPath,
        portable
          ? activatedTechnical(original, { id: project.id, path: defaultProjectPath })
          : configText(original),
      );
      if (portable) await io.create(defaultProjectPath, configText(project));
      const note = (id: string, v2: boolean) => {
        const prefix = v2 ? 'tc' : 'bs';
        return `---\n${v2 ? 'tc_data_version: 2\n' : ''}${prefix}_id: ${id}\n${prefix}_type: idea\n${prefix}_workspace: default\n${prefix}_status: inbox\n${prefix}_created: ${CREATED_AT}\n${prefix}_updated: ${CREATED_AT}\n# keep annotation\n---\nPersonal placeholder.\n`;
      };
      const bytes = [note(SOURCE_ID, false), note(TARGET_ID, mixed)];
      await io.create('First.md', bytes[0]!);
      await io.create('Second.md', bytes[1]!);
      const loaded = await loadConfiguration(io, configPath, portable);
      const store = new ConfigurationStore(io, configPath, loaded);
      const app = setup({
        definitions: loaded.data.entityTypes,
        rawWorkspaces: loaded.data.workspaces,
        save: (delta) => store.save(delta),
      });
      for (const filename of ['First.md', 'Second.md']) {
        const entity = readStoredNote(
          readMarkdown((await io.read(filename)) ?? '').fields,
          filename,
          app.types,
        );
        if (entity) app.index.upsert(entity);
        expect(entity?.workspaceId).toBe('default');
      }
      expect(app.index.getAll()).toHaveLength(2);
      await app.installer.preview(intent()).confirm();
      expect(await io.read('First.md')).toBe(bytes[0]);
      expect(await io.read('Second.md')).toBe(bytes[1]);
      expect((await readdir(root)).filter((name) => name.endsWith('.md'))).toHaveLength(2);
      if (portable) expect(await io.read(configPath)).toBe(loaded.technical);
      const reloaded = await loadConfiguration(io, configPath, portable);
      const fresh = setup({
        definitions: reloaded.data.entityTypes,
        rawWorkspaces: reloaded.data.workspaces,
      });
      expect(fresh.workspaces.get('first-project')?.enabledEntityTypeIds).toContain('item');
      expect(fresh.types.get('item')?.folderName).toBe('Items');
      expect(readMarkdown((await io.read('Second.md')) ?? '').needsSyntaxPreservation).toBe(true);
      expect(queryCollection(app.index.getAll(), 'first-project', 'idea')).toEqual([]);
      const next = app.installer.preview(intent(research, 'next'));
      const target = portable ? defaultProjectPath : configPath;
      await writeFile(join(root, target), (await io.read(target)) + '\n');
      await expect(next.confirm()).rejects.toThrow(/changed/);
      expect(app.workspaces.get('next')).toBeUndefined();
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
