import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TFile, TFolder, type App } from 'obsidian';
import { EntityTypeRegistry } from '../src/application/entity-type-registry';
import { RelationTypeRegistry } from '../src/application/relation-type-registry';
import { WorkspaceRegistry } from '../src/application/workspace-registry';
import { WorkspaceBoardStore } from '../src/application/workspace-board-store';
import { createEntity, type CreateFromInput } from '../src/application/create-entity';
import { projectBoard } from '../src/application/board-projection';
import { EntityIndex } from '../src/infrastructure/entity-index';
import { ObsidianEntityRepository } from '../src/infrastructure/obsidian-entity-repository';
import { CREATED_AT, SOURCE_ID, TARGET_ID, OTHER_ID, createTestRelation } from './entity-fixtures';
import type { WorkspaceBoardState } from '../src/domain/board';

const Scene = 'Scenes/Arrival.md';
const Idea = 'Notes/Signal.md';
const Other = 'Novel/Other.md';
const position = { x: 123, y: 456 };
const otherPosition = { x: 900, y: 800 };

const fixtureDirectories: string[] = [];
afterEach(async () => {
  await Promise.all(fixtureDirectories.splice(0).map((path) => rm(path, { recursive: true })));
});

function note(id: string, workspace: string, type = 'idea') {
  return {
    bs_id: id,
    bs_type: type,
    bs_workspace: workspace,
    bs_status: 'inbox',
    bs_created: CREATED_AT,
    bs_updated: CREATED_AT,
    body: 'Preserve these bytes.',
  };
}

async function fixture() {
  const notes = new Map<string, string>([
    [
      Scene,
      JSON.stringify({
        ...note(SOURCE_ID, 'default', 'scene'),
        bs_story: { section_id: TARGET_ID, order: 2000 },
      }),
    ],
    [Idea, JSON.stringify(note(TARGET_ID, 'default'))],
    [Other, JSON.stringify(note(OTHER_ID, 'novel'))],
  ]);
  const files = new Map<string, TFile>();
  const folders = new Map<string, TFolder>();
  const failures = new Set<TFile>();
  function put(path: string, bytes: string): TFile {
    const existing = files.get(path);
    const file = existing ?? new (TFile as unknown as new (path: string) => TFile)(path);
    Object.assign(file, { basename: path.split('/').at(-1)?.replace(/\.md$/, '') });
    files.set(path, file);
    notes.set(path, bytes);
    return file;
  }
  for (const [path, bytes] of notes) put(path, bytes);

  function move(from: string, to: string): TFile {
    const file = files.get(from)!;
    const bytes = notes.get(from)!;
    files.delete(from);
    notes.delete(from);
    Object.assign(file, { path: to });
    files.set(to, file);
    notes.set(to, bytes);
    return file;
  }

  const types = new EntityTypeRegistry();
  const workspaces = new WorkspaceRegistry(
    undefined,
    undefined,
    types.getAll().map((type) => type.id),
  );
  await workspaces.create({ id: 'novel', label: 'Novel' });
  const layouts = [
    {
      workspaceId: 'default',
      nodes: { [SOURCE_ID]: position, [TARGET_ID]: otherPosition },
      groups: [
        {
          id: 'group-00000000-0000-4000-8000-000000000010',
          label: 'Act I',
          x: 0,
          y: 0,
          width: 1200,
          height: 1000,
          entityIds: [SOURCE_ID, TARGET_ID],
        },
      ],
      viewport: { x: 0, y: 0, zoom: 1 },
    },
    {
      workspaceId: 'novel',
      nodes: { [OTHER_ID]: otherPosition },
      groups: [],
      viewport: { x: 20, y: 10, zoom: 0.8 },
    },
  ];
  const directory = await mkdtemp(join(tmpdir(), 'thoughtcraft-m12d-'));
  fixtureDirectories.push(directory);
  const configuration = join(directory, 'data.json');
  await writeFile(configuration, JSON.stringify(layouts), 'utf8');
  const saved = () => readFile(configuration, 'utf8');
  const persist = vi.fn(async (next: readonly WorkspaceBoardState[]) => {
    await writeFile(configuration, JSON.stringify(next), 'utf8');
  });
  const read = vi.fn(async (file: TFile) => {
    if (failures.has(file)) throw new Error('Temporary read failure');
    return notes.get(file.path)!;
  });
  const trash = vi.fn(async (file: TFile) => {
    notes.delete(file.path);
    files.delete(file.path);
  });
  const processFrontMatter = vi.fn(
    async (file: TFile, edit: (data: Record<string, unknown>) => void) => {
      const data = JSON.parse(notes.get(file.path)!);
      edit(data);
      notes.set(file.path, JSON.stringify(data));
    },
  );
  const app = {
    vault: {
      getMarkdownFiles: () => [...files.values()],
      getAbstractFileByPath: (path: string) => files.get(path) ?? folders.get(path),
      async createFolder(path: string) {
        folders.set(path, new TFolder());
      },
      async create(path: string, body: string) {
        if (files.has(path)) throw new Error('File already exists');
        return put(path, JSON.stringify({ body }));
      },
      read,
      trash,
    },
    fileManager: { processFrontMatter },
  } as unknown as App;

  async function boot(subscribeCleanup = true) {
    const index = new EntityIndex();
    const reportConflict = vi.fn();
    const repository = new ObsidianEntityRepository(
      app,
      index,
      () => ({ entitiesFolder: 'Ideas', defaultWorkspace: 'default' }),
      types,
      workspaces,
      new RelationTypeRegistry(workspaces, types),
      reportConflict,
    );
    const boards = new WorkspaceBoardStore(JSON.parse(await saved()), workspaces, index, persist);
    // Wait on the same serialized cleanup as the plugin's index listener.
    if (subscribeCleanup) {
      index.subscribe(() => void boards.cleanupDeletedEntities().catch(() => undefined));
    }
    const create = (input: CreateFromInput) =>
      createEntity(input, 'default', repository, types, workspaces);
    return { index, boards, repository, reportConflict, create };
  }
  return {
    boot,
    put,
    move,
    files,
    notes,
    failures,
    persist,
    read,
    trash,
    processFrontMatter,
    saved,
  };
}

describe('Brainstorm persistence with missing projections', () => {
  it('keeps grouped placements across repeated partial scans, two workspaces and a rename', async () => {
    const vault = await fixture();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const scene = vault.files.get(Scene)!;
      const other = vault.files.get(Other)!;
      vault.failures.add(scene);
      vault.failures.add(other);
      const original = await vault.saved();
      const sceneBytes = vault.notes.get(Scene);
      const first = await vault.boot();
      await first.repository.rebuild();
      await first.boards.cleanupDeletedEntities();
      expect(first.index.getById(SOURCE_ID)).toBeUndefined();
      expect(first.index.getById(OTHER_ID)).toBeUndefined();
      expect(await vault.saved()).toBe(original);
      expect(vault.persist).not.toHaveBeenCalled();

      first.repository.dispose();
      first.boards.dispose();
      const restarted = await vault.boot();
      await restarted.repository.rebuild();
      vault.move(Scene, 'Archive/Arrival renamed.md');
      restarted.repository.renamePath(Scene, scene.path);
      await restarted.boards.cleanupDeletedEntities();
      expect(await vault.saved()).toBe(original);
      expect(restarted.index.getById(SOURCE_ID)).toBeUndefined();

      vault.failures.clear();
      await restarted.repository.syncFile(scene);
      await restarted.repository.syncFile(other);
      await restarted.boards.cleanupDeletedEntities();
      expect(await vault.saved()).toBe(original);
      expect(vault.notes.get(scene.path)).toBe(sceneBytes);
      expect(restarted.index.getById(SOURCE_ID)?.story?.order).toBe(2000);
      const board = restarted.boards.getBoard('default');
      expect(projectBoard(board, restarted.index).entities.map(({ position }) => position)).toEqual(
        [position, otherPosition],
      );
      expect(board.groups[0]?.entityIds).toEqual([SOURCE_ID, TARGET_ID]);
      expect(restarted.boards.getBoard('novel').nodes[OTHER_ID]).toEqual(otherPosition);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('prunes a confirmed deletion, retries a rejected save, and retains other coordinates and groups', async () => {
    const vault = await fixture();
    const { repository, index, boards, reportConflict } = await vault.boot(false);
    await repository.rebuild();
    vault.persist.mockRejectedValueOnce(new Error('disk full'));
    const before = await vault.saved();
    const sceneBytes = vault.notes.get(Scene);
    await repository.trashEntity(TARGET_ID);
    expect(index.isConfirmedDeleted(TARGET_ID)).toBe(true);
    await expect(boards.cleanupDeletedEntities()).rejects.toThrow('disk full');
    expect(JSON.stringify(boards.getSavedBoards())).toBe(before);
    expect(await vault.saved()).toBe(before);
    await boards.cleanupDeletedEntities();
    expect(JSON.parse(await vault.saved())[0].nodes).toEqual({ [SOURCE_ID]: position });
    expect(boards.getBoard('default').nodes).toEqual({ [SOURCE_ID]: position });
    expect(boards.getBoard('default').groups[0]?.entityIds).toEqual([SOURCE_ID]);
    expect(boards.getBoard('novel').nodes[OTHER_ID]).toEqual(otherPosition);
    expect(vault.notes.get(Scene)).toBe(sceneBytes);
    expect(reportConflict).not.toHaveBeenCalled();
  });
});

describe('UUID claims from multiple Markdown paths', () => {
  it('quarantines a manual copy, blocks actions, and resolves after the copy gets a new ID', async () => {
    const vault = await fixture();
    const { repository, index, boards, reportConflict } = await vault.boot();
    await repository.rebuild();
    const related = createTestRelation({ targetEntityId: TARGET_ID });
    const bytes = JSON.stringify({
      ...note(SOURCE_ID, 'default', 'scene'),
      bs_relations: [
        {
          id: related.id,
          type: related.type,
          target_entity_id: TARGET_ID,
          created_at: CREATED_AT,
        },
      ],
    });
    await repository.syncFile(vault.put(Scene, bytes));
    const copy = vault.put('Copy.md', vault.notes.get(Idea)!);
    const before = [...vault.notes];
    await repository.syncFile(copy);
    expect(index.getById(TARGET_ID)).toBeUndefined();
    expect(reportConflict).toHaveBeenCalledWith(
      expect.stringContaining('Copy.md, Notes/Signal.md'),
    );
    expect(index.getOutgoingRelations(SOURCE_ID)[0]?.target).toBeUndefined();
    await expect(
      repository.addProperty(TARGET_ID, { label: 'Wrote wrong note', type: 'text' }),
    ).rejects.toThrow('Duplicate Thoughtcraft ID');
    await expect(repository.renameEntity(TARGET_ID, 'Wrong')).rejects.toThrow(
      'Duplicate Thoughtcraft ID',
    );
    await expect(repository.trashEntity(TARGET_ID)).rejects.toThrow('Duplicate Thoughtcraft ID');
    await expect(
      repository.addRelation(SOURCE_ID, { targetEntityId: TARGET_ID, type: 'related-to' }),
    ).rejects.toThrow('Duplicate Thoughtcraft ID');
    expect(vault.processFrontMatter).not.toHaveBeenCalled();
    expect(vault.trash).not.toHaveBeenCalled();
    expect([...vault.notes]).toEqual(before);
    await boards.cleanupDeletedEntities();
    expect(boards.getBoard('default').nodes[TARGET_ID]).toEqual(otherPosition);

    const replacement = '00000000-0000-4000-8000-000000000011';
    await repository.syncFile(vault.put(copy.path, JSON.stringify(note(replacement, 'default'))));
    expect(index.describeConflicts()).toEqual([]);
    expect(index.getOutgoingRelations(SOURCE_ID)[0]?.target?.filePath).toBe(Idea);
    expect(index.getById(replacement)?.filePath).toBe(copy.path);
    expect(vault.notes.get(Scene)).toBe(bytes);
  });

  it('finds three claimants on startup, follows a move and keeps placements after deleting copies', async () => {
    const vault = await fixture();
    const bytes = vault.notes.get(Idea)!;
    vault.put('Copy A.md', bytes);
    vault.put('Folder/Copy B.md', JSON.stringify({ bs_id: TARGET_ID.toUpperCase() }));
    const original = await vault.saved();
    const first = await vault.boot();
    await first.repository.rebuild();
    expect(first.index.describeConflict(TARGET_ID)).toContain(
      'Copy A.md, Folder/Copy B.md, Notes/Signal.md',
    );
    expect(first.index.getById(TARGET_ID)).toBeUndefined();
    first.repository.dispose();
    first.boards.dispose();

    const { repository, index, boards } = await vault.boot();
    await repository.rebuild();
    expect(index.describeConflicts()).toHaveLength(1);
    vault.move('Folder/Copy B.md', 'Archive/Renamed.md');
    repository.renamePath('Folder/Copy B.md', 'Archive/Renamed.md');
    expect(index.describeConflict(TARGET_ID)).toContain('Archive/Renamed.md');
    await vault.trash(vault.files.get('Copy A.md')!);
    repository.removePath('Copy A.md');
    expect(index.getById(TARGET_ID)).toBeUndefined();
    await vault.trash(vault.files.get('Archive/Renamed.md')!);
    repository.removePath('Archive/Renamed.md');
    expect(index.getById(TARGET_ID)?.filePath).toBe(Idea);
    expect(index.describeConflicts()).toEqual([]);
    await boards.cleanupDeletedEntities();
    expect(await vault.saved()).toBe(original);
    expect(vault.notes.get(Idea)).toBe(bytes);
  });

  it('keeps a known conflicting claim while one copy contains unreadable metadata', async () => {
    const vault = await fixture();
    const { index, repository } = await vault.boot();
    const copy = vault.put('Unreadable copy.md', vault.notes.get(Idea)!);
    await repository.rebuild();
    await repository.syncFile(vault.put(copy.path, '{ unfinished frontmatter'));
    expect(index.describeConflict(TARGET_ID)).toContain(copy.path);
    expect(index.getById(TARGET_ID)).toBeUndefined();

    await repository.syncFile(vault.put(copy.path, JSON.stringify({ body: 'Ordinary note' })));
    expect(index.getById(TARGET_ID)?.filePath).toBe(Idea);
    expect(index.isConfirmedDeleted(TARGET_ID)).toBe(false);
  });

  it('rechecks UUID ownership after I/O before trashing a note', async () => {
    const vault = await fixture();
    const { index, repository } = await vault.boot();
    await repository.rebuild();
    const originalRead = vault.read.getMockImplementation()!;
    vault.read.mockImplementationOnce(async (file) => {
      const bytes = await originalRead(file);
      await repository.syncFile(vault.put('Late copy.md', bytes));
      return bytes;
    });
    await expect(repository.trashEntity(TARGET_ID)).rejects.toThrow('Duplicate Thoughtcraft ID');
    expect(vault.trash).not.toHaveBeenCalled();
    expect(vault.notes.get(Idea)).toBe(vault.notes.get('Late copy.md'));
    expect(index.getById(TARGET_ID)).toBeUndefined();
  });
});

describe('shared Story creation path', () => {
  it.each([
    ['location', 'Locations'],
    ['character', 'Characters'],
    ['scene', 'Scenes'],
  ])('writes exactly one %s, preserves its body and exposes it by ID', async (type, folder) => {
    const vault = await fixture();
    const { index, repository, create } = await vault.boot();
    await repository.rebuild();
    const count = vault.notes.size;
    const saved = await create({ type, title: '  Added material  ', content: 'Initial notes.' });
    expect(vault.notes.size).toBe(count + 1);
    expect(saved.filePath).toBe(`${folder}/Added material.md`);
    expect(JSON.parse(vault.notes.get(saved.filePath)!)).toMatchObject({
      bs_id: saved.id,
      bs_type: type,
      body: '---\n---\n\nInitial notes.\n',
    });
    expect(index.getById(saved.id)).toMatchObject({ type, filePath: saved.filePath });
  });
});
