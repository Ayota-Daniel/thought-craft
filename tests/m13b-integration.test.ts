import { mkdtemp, readFile, rm, writeFile, rename, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TFile, TFolder, type App } from 'obsidian';

import {
  seedFixture,
  openFixture,
  recoverFixtureLock,
  readFixture,
  readUtf8,
  sha256,
} from '../experiments/m13b-pilot/fixture-store';
import { executeFixturePlan, prepareFixturePlan } from '../experiments/m13b-pilot/workflow';
import { captureIdea } from '../src/application/capture-idea';
import { EntityTypeRegistry } from '../src/application/entity-type-registry';
import { WorkspaceRegistry } from '../src/application/workspace-registry';
import { RelationTypeRegistry } from '../src/application/relation-type-registry';
import { WorkspaceBoardStore } from '../src/application/workspace-board-store';
import { projectBoard } from '../src/application/board-projection';
import { resolveSchemaField } from '../src/domain/property-schema';
import { projectPlot } from '../src/application/plot-query';
import { projectPlotThreads, setThreadMembership } from '../src/application/plot-threads';
import { PlotService } from '../src/application/plot-service';
import { EntityIndex } from '../src/infrastructure/entity-index';
import { ObsidianEntityRepository } from '../src/infrastructure/obsidian-entity-repository';
import {
  readMarkdown,
  renderMarkdown,
  type Fields,
} from '../src/infrastructure/data-model-v2/markdown';
import { planMigration, type VaultSnapshot } from '../src/infrastructure/data-model-v2/migration';
import { projectObsidianLinks } from '../src/infrastructure/data-model-v2/obsidian-links';
import type { V2Pilot } from '../src/infrastructure/data-model-v2/obsidian-keys';
import { CREATED_AT, SOURCE_ID, TARGET_ID, OTHER_ID } from './entity-fixtures';

const Scene = 'Scenes/Arrival.md';
const Thread = 'Threads/Orchard.md';
const Section = 'Sections/Act.md';
const Idea = 'Idea.md';
const NOTE_ID = '00000000-0000-4000-8000-000000000013';
const layout = {
  workspaceId: 'default',
  nodes: { [SOURCE_ID]: { x: 40, y: 50 }, [TARGET_ID]: { x: 400, y: 200 } },
  groups: [
    {
      id: 'group-00000000-0000-4000-8000-000000000010',
      label: 'Act I',
      x: 0,
      y: 0,
      width: 800,
      height: 600,
      entityIds: [SOURCE_ID, TARGET_ID],
    },
  ],
  viewport: { x: 10, y: 3, zoom: 0.75 },
};
const schema = {
  key: 'rank',
  label: 'Importance',
  type: 'rating',
  max: 5,
  defaultValue: 2,
  retired: false,
  markdownKey: 'scene_rank',
} as const;
const configuration = JSON.stringify({
  configVersion: 8,
  user_setting: 'keep',
  boards: [layout],
  entityTypes: [
    {
      id: 'scene',
      label: 'Scene',
      folderName: 'Scenes',
      builtIn: true,
      retired: false,
      properties: [schema],
    },
  ],
  workspaces: [
    {
      id: 'default',
      label: 'Default',
      builtIn: true,
      retired: false,
      enabledExperiences: ['story'],
      enabledEntityTypeIds: ['idea', 'scene', 'plot-thread', 'story-section'],
      relationTypes: [],
    },
  ],
});
const propertyTypes = { reply: 'text', verified_note: 'text', scene_rank: 'number' };

function note(path: string, id: string, type: string, extra = '') {
  const body = '# Native note\n\n[[Ordinary]] · bs_type · body with trailing spaces.  \n';
  const header = [
    '---',
    `bs_id: ${id}`,
    `bs_type: ${type}`,
    'bs_workspace: default',
    `bs_status: ${type === 'idea' ? 'inbox' : 'exploring'}`,
    `bs_created: ${CREATED_AT}`,
    `bs_updated: ${CREATED_AT}`,
    'tags: [keep]',
    'foreign: { keep: true }',
    extra,
    '---',
    '',
  ];
  return { path, text: '\uFEFF' + (header.join('\n') + body).replace(/\n/g, '\r\n') };
}

function snapshot(): VaultSnapshot {
  return {
    configuration,
    propertyTypes,
    complete: true,
    notes: [
      note(
        Scene,
        SOURCE_ID,
        'scene',
        `bs_story: { section_id: ${OTHER_ID}, order: 1000 }\nbs_properties: { reply: { label: Reply, type: text, value: original } }`,
      ),
      note(Thread, TARGET_ID, 'plot-thread'),
      note(Section, OTHER_ID, 'story-section', 'bs_story: { order: 1000 }'),
      note(Idea, NOTE_ID, 'idea'),
      { path: 'Ordinary.md', text: '---\nother: "text"\n---\nAlways unchanged.\n' },
    ],
  };
}

const directories: string[] = [];
async function temporaryRoot() {
  const root = await mkdtemp(join(tmpdir(), 'thoughtcraft-m13b-mixed-'));
  directories.push(root);
  return root;
}
afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(
    directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

function convert(input: VaultSnapshot, paths: readonly string[]) {
  const plan = planMigration(input);
  return {
    ...input,
    notes: input.notes.map((note) => {
      const preview = plan.notes.find((row) => row.path === note.path)?.after;
      return paths.includes(note.path) && preview !== undefined
        ? { path: note.path, text: preview }
        : note;
    }),
  };
}

async function host(input: VaultSnapshot, pilot?: V2Pilot) {
  const session = await seedFixture(await temporaryRoot(), input);
  const files = new Map<string, TFile>();
  const folders = new Map<string, TFolder>();
  const failures = new Set<string>();
  function addFile(path: string) {
    const file = new (TFile as unknown as new (path: string) => TFile)(path);
    Object.assign(file, { basename: path.split('/').pop()!.replace(/\.md$/, '') });
    files.set(path, file);
    return file;
  }
  for (const { path } of input.notes) addFile(path);
  const absolute = (path: string) => join(session.vault, path);
  const read = async (file: TFile) => {
    if (failures.has(file.path)) throw new Error('Fixture temporary read failure');
    return readUtf8(absolute(file.path));
  };
  const process = vi.fn(async (file: TFile, edit: (content: string) => string) => {
    const text = edit(await read(file));
    await writeFile(absolute(file.path), text);
    return text;
  });
  const legacyWrite = vi.fn(async (file: TFile, edit: (data: Fields) => void) =>
    process(file, (text) => {
      const original = readMarkdown(text);
      edit(original.fields);
      return renderMarkdown(original, original.fields);
    }),
  );
  const app = {
    vault: {
      getMarkdownFiles: () => [...files.values()],
      getAbstractFileByPath: (path: string) => files.get(path) ?? folders.get(path),
      read,
      readBinary: async (file: TFile) => new TextEncoder().encode(await read(file)).buffer,
      process,
      async createFolder(path: string) {
        const { mkdir } = await import('node:fs/promises');
        await mkdir(absolute(path), { recursive: true });
        folders.set(path, new TFolder());
      },
      async create(path: string, content: string) {
        await writeFile(absolute(path), content, { flag: 'wx' });
        return addFile(path);
      },
      async trash(file: TFile) {
        await rm(absolute(file.path));
        files.delete(file.path);
      },
    },
    fileManager: {
      processFrontMatter: legacyWrite,
      async renameFile(file: TFile, path: string) {
        await rename(absolute(file.path), absolute(path));
        files.delete(file.path);
        Object.assign(file, { path, basename: path.split('/').pop()!.replace(/\.md$/, '') });
        files.set(path, file);
      },
    },
    metadataCache: {
      fileToLinktext: vi.fn((file: TFile) => file.path),
      getFirstLinkpathDest: vi.fn((path: string) => files.get(path)),
    },
  } as unknown as App;
  const index = new EntityIndex();
  const config = JSON.parse(input.configuration!);
  const types = new EntityTypeRegistry(config.entityTypes);
  const workspaces = new WorkspaceRegistry(
    config.workspaces,
    'default',
    types.getAll().map((type) => type.id),
  );
  const relationTypes = new RelationTypeRegistry(workspaces, types);
  const repository = new ObsidianEntityRepository(
    app,
    index,
    () => ({ entitiesFolder: 'Ideas', defaultWorkspace: 'default' }),
    types,
    workspaces,
    relationTypes,
    undefined,
    pilot,
  );
  const savedBoards = vi.fn(async () => undefined);
  const boards = new WorkspaceBoardStore(config.boards, workspaces, index, savedBoards);
  return {
    session,
    files,
    absolute,
    read,
    process,
    legacyWrite,
    index,
    repository,
    app,
    types,
    workspaces,
    failures,
    addFile,
    boards,
    savedBoards,
    fields: async (path: string) => readMarkdown(await readUtf8(absolute(path))).fields,
  };
}

describe('V1/V2 plugin repository', () => {
  it.each(['v1', 'v2', 'mixed'])(
    'indexes a %s vault without changing note or configuration bytes',
    async (mode) => {
      let input = snapshot();
      if (mode !== 'v1') {
        const paths = mode === 'v2' ? input.notes.map(({ path }) => path) : [Scene];
        input = convert(input, paths);
      }
      const context = await host(input);
      const before = await readFixture(context.session);
      await context.repository.rebuild();
      expect(context.index.getInbox().map(({ id }) => id)).toEqual([NOTE_ID]);
      expect(context.index.requireEntity(SOURCE_ID).title).toBe('Arrival');
      expect(context.workspaces.getActive().enabledExperiences).toEqual(['story']);
      expect(projectBoard(context.boards.getBoard('default'), context.index).entities).toHaveLength(
        2,
      );
      expect(projectPlot(context.index, 'default').sequence[0]?.id).toBe(SOURCE_ID);
      expect(await readFixture(context.session)).toEqual(before);
      expect(context.process).not.toHaveBeenCalled();
    },
  );

  it('keeps V1 as the capture default alongside an explicitly enabled V2 fixture', async () => {
    const normal = await host(convert(snapshot(), [Scene]));
    await normal.repository.rebuild();
    const captured = await captureIdea('A new thought', 'default', normal.repository);
    expect(await normal.fields(captured.filePath)).toMatchObject({ bs_id: captured.id });
    expect(await normal.fields(captured.filePath)).not.toHaveProperty('tc_id');

    const pilot = await host(snapshot(), { createV2: true, propertyTypes });
    await pilot.repository.rebuild();
    const native = await captureIdea('A fresh V2 thought', 'default', pilot.repository);
    expect(await pilot.fields(native.filePath)).toMatchObject({
      tc_data_version: 2,
      tc_id: native.id,
    });
    expect(pilot.index.getInbox().some(({ id }) => id === native.id)).toBe(true);
    expect(await pilot.fields(Scene)).toHaveProperty('bs_id');
  });

  it('edits native fields, repairs invalid schema values and restores inheritance on external deletion', async () => {
    const context = await host(convert(snapshot(), [Scene]), { createV2: false, propertyTypes });
    await context.repository.rebuild();
    const before = await context.read(context.files.get(Scene)!);
    const oldProperty = context.index.requireEntity(SOURCE_ID).properties[0]!;
    await context.repository.updateProperty(SOURCE_ID, oldProperty, '');
    expect(await context.fields(Scene)).toMatchObject({ reply: '' });
    expect(context.legacyWrite).not.toHaveBeenCalled();
    await context.repository.addProperty(SOURCE_ID, {
      label: 'Note text',
      type: 'text',
      markdownKey: 'verified_note',
    });
    expect(await context.fields(Scene)).toHaveProperty('verified_note', '');
    const field = () =>
      resolveSchemaField(schema, context.index.requireEntity(SOURCE_ID).schemaValues);
    expect(field()).toMatchObject({ source: 'default', value: 2 });
    await context.repository.setSchemaValue(SOURCE_ID, field(), 0);
    expect(await context.fields(Scene)).toMatchObject({
      scene_rank: 0,
      tc_schema_keys: { rank: 'scene_rank' },
    });

    async function external(change: (fields: Fields) => void) {
      const current = readMarkdown(await readUtf8(context.absolute(Scene)));
      change(current.fields);
      await writeFile(context.absolute(Scene), renderMarkdown(current, current.fields));
      await context.repository.syncFile(context.files.get(Scene)!);
    }
    await external((fields) => {
      fields.scene_rank = 9;
      fields.reply = false;
    });
    expect(field()).toMatchObject({ source: 'explicit', value: 9, issue: expect.any(String) });
    expect(context.index.requireEntity(SOURCE_ID).propertyIssues).toEqual(
      expect.arrayContaining([expect.stringContaining('local property reply')]),
    );
    expect(context.index.requireEntity(SOURCE_ID).filePath).toBe(Scene);
    await context.repository.setSchemaValue(SOURCE_ID, field(), 3);
    expect(await context.fields(Scene)).toMatchObject({ reply: false, scene_rank: 3 });

    await external((fields) => {
      delete fields.scene_rank;
    });
    expect(field()).toMatchObject({ source: 'default', value: 2 });
    const preview = planMigration(await readFixture(context.session));
    expect(preview.notes.find(({ path }) => path === Scene)).toMatchObject({
      state: 'v2',
      issues: [expect.stringContaining('local property reply')],
    });
    await external((fields) => {
      fields.reply = 'restored';
    });
    expect(
      planMigration(await readFixture(context.session)).notes.find(({ path }) => path === Scene),
    ).toMatchObject({ state: 'v2', issues: [] });
    await external((fields) => {
      fields.SCENE_RANK = 'foreign spelling';
    });
    await expect(context.repository.setSchemaValue(SOURCE_ID, field(), 4)).rejects.toThrow(
      /Case collision/,
    );
    expect(await context.fields(Scene)).toHaveProperty('SCENE_RANK', 'foreign spelling');
    expect(readMarkdown(await readUtf8(context.absolute(Scene))).body).toBe(
      readMarkdown(before).body,
    );
  });

  it('reads false and select values, flags a renamed local key and leaves foreign values alone', async () => {
    const input = snapshot();
    const scene = input.notes.find(({ path }) => path === Scene)!;
    const v1 = readMarkdown(scene.text!);
    v1.fields.bs_properties = {
      confirmed: { label: 'Confirmed', type: 'boolean', value: true },
      category: { label: 'Category', type: 'select', options: ['First', 'Second'], value: 'First' },
    };
    scene.text = renderMarkdown(v1, v1.fields);
    const context = await host(convert(input, [Scene]));
    await context.repository.rebuild();
    const v2 = readMarkdown(await readUtf8(context.absolute(Scene)));
    v2.fields.confirmed = false;
    v2.fields.category = 'Second';
    await writeFile(context.absolute(Scene), renderMarkdown(v2, v2.fields));
    await context.repository.syncFile(context.files.get(Scene)!);
    expect(context.index.requireEntity(SOURCE_ID).properties).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: 'confirmed', value: false }),
        expect.objectContaining({ key: 'category', value: 'Second' }),
      ]),
    );
    delete v2.fields.confirmed;
    v2.fields.external_confirmation = false;
    v2.fields.category = 'Unknown';
    const edited = renderMarkdown(v2, v2.fields);
    await writeFile(context.absolute(Scene), edited);
    await context.repository.syncFile(context.files.get(Scene)!);
    expect(context.index.requireEntity(SOURCE_ID)).toMatchObject({
      filePath: Scene,
      propertyIssues: expect.arrayContaining([
        expect.stringContaining('confirmed'),
        expect.stringContaining('category'),
      ]),
    });
    expect(await readUtf8(context.absolute(Scene))).toBe(edited);
  });

  it('retains an explicit binding across new V2 entities and a schema label change', async () => {
    const context = await host(snapshot(), { createV2: true, propertyTypes });
    await context.repository.rebuild();
    const entity = await context.repository.createEntity({
      id: '00000000-0000-4000-8000-000000000099',
      title: 'New scene',
      type: 'scene',
      workspaceId: 'default',
      createdAt: CREATED_AT,
      content: 'Scene content',
      relations: [],
    });
    await context.types.updateProperty('scene', 'rank', { label: 'Revised rating' });
    const revised = context.types.get('scene')!.properties[0]!;
    await context.repository.setSchemaValue(entity.id, resolveSchemaField(revised, undefined), 0);
    expect(await context.fields(entity.filePath)).toMatchObject({
      tc_type: 'scene',
      scene_rank: 0,
      tc_schema_keys: { rank: 'scene_rank' },
    });
    expect(revised.markdownKey).toBe('scene_rank');
  });

  it('blocks new native keys without a verified catalogue and catches newly added foreign fields', async () => {
    const normal = await host(convert(snapshot(), [Scene]));
    await normal.repository.rebuild();
    await expect(
      normal.repository.addProperty(SOURCE_ID, { label: 'New property', type: 'text' }),
    ).rejects.toThrow(/unverified/);
    const pilot = await host(convert(snapshot(), [Scene]), { createV2: false, propertyTypes });
    await pilot.repository.rebuild();
    await writeFile(pilot.absolute('Ordinary.md'), '---\nVerified_Note: 14\n---\nForeign note.');
    const before = await readUtf8(pilot.absolute(Scene));
    await expect(
      pilot.repository.addProperty(SOURCE_ID, {
        label: 'Local note',
        type: 'text',
        markdownKey: 'verified_note',
      }),
    ).rejects.toThrow(/incompatible value in Ordinary/);
    expect(await readUtf8(pilot.absolute(Scene))).toBe(before);
  });

  it('keeps historical relations and Plot order writable across both formats', async () => {
    const context = await host(convert(snapshot(), [Scene]));
    await context.repository.rebuild();
    await setThreadMembership(
      context.index,
      context.repository,
      'default',
      SOURCE_ID,
      TARGET_ID,
      true,
    );
    const plot = new PlotService(
      context.index,
      context.repository,
      context.workspaces,
      context.types,
    );
    await plot.moveScene('default', SOURCE_ID, null, null);
    expect(projectPlot(context.index, 'default').unplaced[0]?.entity.id).toBe(SOURCE_ID);
    expect(projectPlotThreads(context.index, 'default')[0]?.unplaced[0]?.entity.id).toBe(SOURCE_ID);
    expect(await context.fields(Scene)).toMatchObject({
      tc_relations: [{ target_entity_id: TARGET_ID, type: 'related-to' }],
    });
    expect(await context.fields(Scene)).not.toHaveProperty('tc_story');
    await context.repository.addRelation(TARGET_ID, {
      targetEntityId: SOURCE_ID,
      type: 'supports',
    });
    expect(await context.fields(Thread)).toMatchObject({
      bs_relations: [{ target_entity_id: SOURCE_ID, type: 'supports' }],
    });
    expect(await context.fields(Thread)).not.toHaveProperty('tc_relations');
    expect(context.boards.getBoard('default')).toEqual(layout);
  });

  it('keeps both mixed identity claims, reports duplicates, and recovers layout after a read failure', async () => {
    const input = convert(snapshot(), [Scene]);
    const conflict = note('Contradictory.md', SOURCE_ID, 'scene', `tc_id: ${TARGET_ID}`);
    const context = await host({ ...input, notes: [...input.notes, conflict] });
    await context.repository.rebuild();
    expect(context.index.describeConflict(SOURCE_ID)).toContain('Contradictory.md');
    expect(context.index.describeConflict(TARGET_ID)).toContain('Contradictory.md');
    await expect(context.repository.trashEntity(SOURCE_ID)).rejects.toThrow(/Duplicate/);
    await expect(context.repository.renameEntity(TARGET_ID, 'Other Name')).rejects.toThrow(
      /Duplicate/,
    );
    await context.boards.cleanupDeletedEntities();
    expect(context.savedBoards).not.toHaveBeenCalled();
    context.files.delete(conflict.path);
    await rm(context.absolute(conflict.path));
    context.repository.removePath(conflict.path);
    context.failures.add(Scene);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await context.repository.syncFile(context.files.get(Scene)!);
    expect(context.index.getById(SOURCE_ID)).toBeUndefined();
    expect(context.index.canResolveLinks()).toBe(false);
    await context.boards.cleanupDeletedEntities();
    expect(context.boards.getBoard('default')).toEqual(layout);
    context.failures.clear();
    await context.repository.syncFile(context.files.get(Scene)!);
    expect(
      projectBoard(context.boards.getBoard('default'), context.index).entities[0]?.position,
    ).toEqual(layout.nodes[SOURCE_ID]);
  });

  it.each(['v1', 'v2'])('does not mutate a V2 note duplicated as %s', async (duplicateFormat) => {
    const input = convert(snapshot(), [Scene]);
    const data = duplicateFormat === 'v2' ? input : snapshot();
    const duplicate = {
      path: 'External copy.md',
      text: data.notes.find(({ path }) => path === Scene)!.text,
    };
    const context = await host(input);
    await context.repository.rebuild();
    const old = context.index.requireEntity(SOURCE_ID).properties[0]!;
    const originalProcess = context.process.getMockImplementation()!;
    context.process.mockImplementationOnce(async (file, edit) => {
      await writeFile(context.absolute(duplicate.path), duplicate.text!);
      await context.repository.syncFile(context.addFile(duplicate.path));
      return originalProcess(file, edit);
    });
    await expect(context.repository.updateProperty(SOURCE_ID, old, 'NEW')).rejects.toThrow(
      /Duplicate Thoughtcraft ID/,
    );
    expect(context.index.getById(SOURCE_ID)).toBeUndefined();
    expect(await context.fields(Scene)).toHaveProperty('reply', 'original');
    expect(await readUtf8(context.absolute(duplicate.path))).toBe(duplicate.text);
  });

  it('indexes coherent partial notes for review and preserves a claim with an unknown version', async () => {
    const input = snapshot();
    const first = input.notes.find(({ path }) => path === Scene)!;
    const partial = readMarkdown(first.text!);
    partial.fields.tc_id = partial.fields.bs_id;
    first.text = renderMarkdown(partial, partial.fields);
    const unsupported = 'Unsupported.md';
    const section = readMarkdown(input.notes.find(({ path }) => path === Section)!.text!);
    section.fields.tc_data_version = 9;
    section.fields.tc_id = TARGET_ID;
    delete section.fields.bs_id;
    const context = await host({
      ...input,
      notes: [...input.notes, { path: unsupported, text: renderMarkdown(section, section.fields) }],
    });
    await context.repository.rebuild();
    expect(context.index.getById(SOURCE_ID)).toMatchObject({ storage: 'mixed' });
    expect(context.index.describeConflict(TARGET_ID)).toContain(unsupported);
    const beforeNotes = await readFixture(context.session);
    await expect(context.repository.trashEntity(SOURCE_ID)).rejects.toThrow(/format needs review/);
    expect(await readFixture(context.session)).toEqual(beforeNotes);
  });

  it('rekeys a V2 file after a rename and only removes its placement after confirmed trash', async () => {
    const context = await host(convert(snapshot(), [Scene]));
    await context.repository.rebuild();
    const text = await readUtf8(context.absolute(Scene));
    await context.repository.renameEntity(SOURCE_ID, 'After Arrival');
    const file = context.index.requireEntity(SOURCE_ID);
    expect(file.title).toBe('After Arrival');
    expect(await readUtf8(context.absolute(file.filePath))).toBe(text);
    expect(context.boards.getBoard('default')).toEqual(layout);
    await context.repository.trashEntity(SOURCE_ID);
    await context.boards.cleanupDeletedEntities();
    const board = context.boards.getBoard('default');
    expect(board.nodes).toEqual({ [TARGET_ID]: layout.nodes[TARGET_ID] });
    expect(board.viewport).toEqual(layout.viewport);
    expect(await context.fields(Thread)).toHaveProperty('bs_id', TARGET_ID);
  });

  it('rejects a concurrent V2 body change after planning the write', async () => {
    const context = await host(convert(snapshot(), [Scene]));
    await context.repository.rebuild();
    const originalProcess = context.process.getMockImplementation()!;
    context.process.mockImplementationOnce(async (file, edit) => {
      await writeFile(
        context.absolute(file.path),
        (await context.read(file)) + 'External editor\n',
      );
      return originalProcess(file, edit);
    });
    await expect(
      context.repository.updateProperty(
        SOURCE_ID,
        context.index.requireEntity(SOURCE_ID).properties[0]!,
        'NEW',
      ),
    ).rejects.toThrow(/vault changed/);
    expect(await context.fields(Scene)).toHaveProperty('reply', 'original');
    expect(await readUtf8(context.absolute(Scene))).toContain('External editor');
  });

  it('keeps YAML with annotations readable and declines to rewrite its syntax', async () => {
    const context = await host(convert(snapshot(), [Scene]));
    const original = await readUtf8(context.absolute(Scene));
    const annotated = original.replace('reply: original', 'reply: original # keep this comment');
    await writeFile(context.absolute(Scene), annotated);
    await context.repository.rebuild();
    await expect(
      context.repository.updateProperty(
        SOURCE_ID,
        context.index.requireEntity(SOURCE_ID).properties[0]!,
        'Changed',
      ),
    ).rejects.toThrow(/syntax-preserving/);
    expect(await readUtf8(context.absolute(Scene))).toBe(annotated);
  });

  it('validates a native link from its source and reports manual divergence without writing', async () => {
    const input = convert(snapshot(), [Scene]);
    const context = await host(input);
    await context.repository.rebuild();
    await setThreadMembership(
      context.index,
      context.repository,
      'default',
      SOURCE_ID,
      TARGET_ID,
      true,
    );
    const source = context.index.requireEntity(SOURCE_ID);
    const before = await readFixture(context.session);
    const links = projectObsidianLinks(context.app, context.index, {
      ...source,
      publishedLinks: ['[[Different.md]]'],
    });
    expect(links).toMatchObject({
      diverges: true,
      projections: [{ wikiLink: '[[Threads/Orchard.md]]' }],
    });
    expect(context.app.metadataCache.getFirstLinkpathDest).toHaveBeenCalledWith(Thread, Scene);
    vi.mocked(context.app.metadataCache.getFirstLinkpathDest).mockReturnValueOnce(
      context.files.get(Idea)!,
    );
    expect(
      projectObsidianLinks(context.app, context.index, source).projections[0]?.issue,
    ).toContain('uniquely');
    expect(await readFixture(context.session)).toEqual(before);
  });
});

describe('explicit migration, durable fixtures and restoration', () => {
  it('journals SHA-256, resumes after a write and restores exact original bytes', async () => {
    const root = await temporaryRoot();
    const fixture = await seedFixture(root, snapshot());
    const before = await readFixture(fixture);
    const { plan, token } = await prepareFixturePlan(fixture);
    expect(await readFixture(fixture)).toEqual(before);
    await expect(executeFixturePlan(fixture, 'apply', 'not-confirmed')).rejects.toThrow(
      /confirmation/,
    );
    await expect(
      executeFixturePlan(fixture, 'apply', token, {
        afterWrite() {
          throw new Error('Simulated interruption');
        },
      }),
    ).rejects.toThrow('Simulated interruption');
    const journal = JSON.parse(await readUtf8(join(fixture.control, 'journal.json')));
    expect(journal).toMatchObject({
      fixtureId: fixture.id,
      planHash: token,
      configurationHash: sha256(configuration),
      notes: expect.arrayContaining([
        {
          path: Scene,
          uuid: SOURCE_ID,
          before: sha256(before.notes.find(({ path }) => path === Scene)!.text!),
          after: sha256(plan.notes.find(({ path }) => path === Scene)!.after!),
        },
      ]),
    });
    expect(
      (await readFixture(fixture)).notes.filter(({ text }) => text!.includes('tc_data_version')),
    ).toHaveLength(1);
    const restarted = await openFixture(root, fixture.id);
    expect((await executeFixturePlan(restarted, 'apply', token)).written).toHaveLength(3);
    expect((await executeFixturePlan(restarted, 'apply', token)).written).toEqual([]);
    expect((await readFixture(restarted)).configuration).toBe(configuration);
    expect((await executeFixturePlan(restarted, 'restore', token)).written).toHaveLength(4);
    expect(await readFixture(restarted)).toEqual(before);
  });

  it('stops before the first write on an interrupted backup or bad backup bytes', async () => {
    const fixture = await seedFixture(await temporaryRoot(), snapshot());
    const before = await readFixture(fixture);
    const { token } = await prepareFixturePlan(fixture);
    await expect(
      executeFixturePlan(fixture, 'apply', token, {
        beforeBackup() {
          throw new Error('Disk full');
        },
      }),
    ).rejects.toThrow('Disk full');
    expect(await readFixture(fixture)).toEqual(before);
    await expect(readFile(join(fixture.control, 'journal.json'))).rejects.toMatchObject({
      code: 'ENOENT',
    });
    await writeFile(join(fixture.control, 'originals.json'), '{"originals":[]}');
    await expect(executeFixturePlan(fixture, 'apply', token)).rejects.toThrow(/Backup/);
    expect(await readFixture(fixture)).toEqual(before);
  });

  it.each(['new file', 'move', 'invalid bytes', 'duplicate', 'configuration'])(
    'rejects changed inventory before writing: %s',
    async (change) => {
      const fixture = await seedFixture(await temporaryRoot(), snapshot());
      if (change === 'duplicate') {
        await writeFile(join(fixture.vault, 'Duplicate.md'), snapshot().notes[0]!.text!);
      }
      const { token } = await prepareFixturePlan(fixture);
      const idea = join(fixture.vault, Idea);
      if (change === 'new file')
        await writeFile(join(fixture.vault, 'External.md'), 'Created externally');
      if (change === 'move') await rename(idea, join(fixture.vault, 'Renamed.md'));
      if (change === 'invalid bytes') await writeFile(idea, Buffer.from([0xc0, 0x80]));
      if (change === 'configuration') {
        const settings = join(fixture.vault, '.obsidian/plugins/thought-craft/data.json');
        await writeFile(settings, (await readUtf8(settings)) + '\n');
      }
      await expect(executeFixturePlan(fixture, 'apply', token)).rejects.toThrow(
        /Note moved|Vault paths|Configuration changed|Duplicate UUID/,
      );
      expect(await readUtf8(join(fixture.vault, Scene))).toContain('bs_id:');
    },
  );

  it('rechecks the full read set between writes and restores a separate copy after a V2 edit', async () => {
    const fixture = await seedFixture(await temporaryRoot(), snapshot());
    const before = await readFixture(fixture);
    const { token } = await prepareFixturePlan(fixture);
    let count = 0;
    await expect(
      executeFixturePlan(fixture, 'apply', token, {
        async beforeWrite() {
          if (++count === 2) await writeFile(join(fixture.vault, 'External.md'), 'External change');
        },
      }),
    ).rejects.toThrow(/Vault paths/);
    await rm(join(fixture.vault, 'External.md'));
    await executeFixturePlan(fixture, 'apply', token);
    const file = join(fixture.vault, Scene);
    const changed = (await readUtf8(file)) + '\nNew V2 prose';
    await writeFile(file, changed);
    await expect(executeFixturePlan(fixture, 'restore', token)).rejects.toThrow(/changed/);
    const copy = (await executeFixturePlan(fixture, 'restore-copy', token)).restored!;
    expect(await readFixture(copy)).toEqual(before);
    expect(await readUtf8(file)).toBe(changed);
  });

  it('revalidates the conversion even when a modified plan gets a new SHA-256', async () => {
    const fixture = await seedFixture(await temporaryRoot(), snapshot());
    await prepareFixturePlan(fixture);
    const planPath = join(fixture.control, 'plan.json');
    const plan = JSON.parse(await readUtf8(planPath));
    const scene = plan.notes.find(({ path }: { path: string }) => path === Scene);
    scene.after += 'Unexpected extra prose';
    const modified = JSON.stringify(plan);
    await writeFile(planPath, modified);
    await expect(executeFixturePlan(fixture, 'apply', sha256(modified))).rejects.toThrow(
      /does not match the verified conversion/,
    );
    expect(await readUtf8(join(fixture.vault, Scene))).toContain('bs_id:');
  });

  it('requires the configured schema mapping and a declared type before applying any choice', async () => {
    const input = snapshot();
    const index = input.notes.findIndex(({ path }) => path === Scene);
    const notes = input.notes.slice();
    const scenes = readMarkdown(notes[index]!.text!);
    scenes.fields.bs_schema_values = { rank: 4 };
    notes[index] = { path: Scene, text: renderMarkdown(scenes, scenes.fields) };
    const fixture = await seedFixture(await temporaryRoot(), {
      ...input,
      notes,
      propertyTypes: { ...propertyTypes, second_rank: 'number' },
    });
    const alternate = await prepareFixturePlan(fixture, [
      { scope: 'schema', owner: 'scene', key: 'rank', markdownKey: 'second_rank' },
    ]);
    await expect(executeFixturePlan(fixture, 'apply', alternate.token)).rejects.toThrow(
      /Confirm the binding/,
    );
    const confirmed = await prepareFixturePlan(fixture);
    await executeFixturePlan(fixture, 'apply', confirmed.token);
    expect(readMarkdown(await readUtf8(join(fixture.vault, Scene))).fields).toMatchObject({
      scene_rank: 4,
      tc_schema_keys: { rank: 'scene_rank' },
    });
  });

  it('rejects symbolic links and protects a live fixture lock', async () => {
    const fixture = await seedFixture(await temporaryRoot(), snapshot());
    await symlink(join(fixture.vault, Idea), join(fixture.vault, 'Shadow.md'));
    await expect(prepareFixturePlan(fixture)).rejects.toThrow(/Symbolic link/);
    await rm(join(fixture.vault, 'Shadow.md'));
    const lock = join(fixture.control, 'lock');
    await writeFile(lock, String(process.pid));
    await expect(recoverFixtureLock(fixture)).rejects.toThrow(/alive/);
    expect(await readUtf8(lock)).toBe(String(process.pid));
    await writeFile(lock, '2147483647');
    await recoverFixtureLock(fixture);
    expect((await prepareFixturePlan(fixture)).token).toMatch(/^[a-f0-9]{64}$/);
    expect(dirname(fixture.vault)).toBe(fixture.directory);
  });
});
