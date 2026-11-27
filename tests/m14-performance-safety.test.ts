import { describe, expect, it, vi } from 'vitest';
import { TFile, type App } from 'obsidian';
import { EntityTypeRegistry } from '../src/application/entity-type-registry';
import { RelationTypeRegistry } from '../src/application/relation-type-registry';
import { WorkspaceRegistry } from '../src/application/workspace-registry';
import { WorkspaceBoardStore } from '../src/application/workspace-board-store';
import { EntityIndex } from '../src/infrastructure/entity-index';
import { ObsidianEntityRepository } from '../src/infrastructure/obsidian-entity-repository';
import { projectPlotThreads } from '../src/application/plot-threads';
import {
  createTestEntity,
  createTestRelation,
  CREATED_AT,
  SOURCE_ID,
  TARGET_ID,
  OTHER_ID,
  SECOND_RELATION_ID,
} from './entity-fixtures';

const SOURCE = 'Folder/Source.md';
const TARGET = 'Folder/Target.md';
const COPY = 'Folder/Copy.md';

function gate<T>() {
  let resolve!: (value: T) => void;
  const value = new Promise<T>((finish) => {
    resolve = finish;
  });
  return { value, resolve };
}

function note(id: string, version: 'bs' | 'tc') {
  const fields = {
    ...(version === 'tc' ? { tc_data_version: 2 } : {}),
    [version + '_id']: id,
    [version + '_type']: 'idea',
    [version + '_status']: 'inbox',
    [version + '_workspace']: 'default',
    [version + '_created']: CREATED_AT,
    [version + '_updated']: CREATED_AT,
  };
  const yaml = Object.entries(fields).map(([key, value]) => key + ': ' + String(value));
  return ['---', ...yaml, '---', '', 'Keep the body.'].join('\n');
}

function repositoryFor(read: (file: TFile) => Promise<string>, files: Map<string, TFile>) {
  const getMarkdownFiles = vi.fn(() => [...files.values()]);
  const app = {
    vault: {
      getMarkdownFiles,
      getAbstractFileByPath: (path: string) => files.get(path),
      read,
    },
  } as unknown as App;
  const index = new EntityIndex();
  const types = new EntityTypeRegistry();
  const workspaces = new WorkspaceRegistry(undefined, 'default', ['idea']);
  const repository = new ObsidianEntityRepository(
    app,
    index,
    () => ({ entitiesFolder: 'Ideas', defaultWorkspace: 'default' }),
    types,
    workspaces,
    new RelationTypeRegistry(workspaces, types),
  );
  return { index, repository, workspaces, getMarkdownFiles };
}

function file(path: string): TFile {
  return new (TFile as unknown as new (path: string) => TFile)(path);
}

describe('M14 index optimization safety', () => {
  it('publishes one completed scan to every subscriber and guards existing identities during a mixed scan', async () => {
    const files = new Map([SOURCE, TARGET, COPY].map((path) => [path, file(path)]));
    const last = gate<string>();
    const first = gate<void>();
    const { index, repository } = repositoryFor(async (file) => {
      switch (file.path) {
        case COPY:
          return last.value;
        case SOURCE:
          return note(SOURCE_ID, 'bs');
        default:
          first.resolve();
          return note(TARGET_ID, 'tc');
      }
    }, files);

    const firstPane = vi.fn(() => index.getInbox().map(({ id }) => id));
    const secondPane = vi.fn(() => index.describeConflicts());
    index.subscribe(firstPane);
    index.subscribe(secondPane);

    const scanning = repository.rebuild();
    await first.value;
    expect(index.isReady()).toBe(false);
    await expect(repository.trashEntity(TARGET_ID)).rejects.toThrow(/still checking/);
    expect(firstPane).not.toHaveBeenCalled();
    expect(secondPane).not.toHaveBeenCalled();
    last.resolve(note(SOURCE_ID, 'tc'));
    await scanning;

    expect(index.isReady()).toBe(true);
    expect(firstPane).toHaveBeenCalledTimes(1);
    expect(firstPane.mock.results[0]?.value).toEqual([TARGET_ID]);
    expect(secondPane).toHaveBeenCalledTimes(1);
    expect(secondPane.mock.results[0]?.value[0]).toContain(COPY);
    expect(() => index.requireEntity(SOURCE_ID)).toThrow(/Duplicate/);
  });

  it('does not publish an interrupted scan or infer deletion from the unread note', async () => {
    const source = file(SOURCE);
    const pending = gate<string>();
    const files = new Map([[SOURCE, source]]);
    const { index, repository, workspaces } = repositoryFor(() => pending.value, files);
    const layout = {
      workspaceId: 'default',
      nodes: { [SOURCE_ID]: { x: 123, y: 41 } },
      groups: [],
      viewport: { x: 15, y: 18, zoom: 0.75 },
    };
    const save = vi.fn(async () => undefined);
    const boards = new WorkspaceBoardStore([layout], workspaces, index, save);
    const notify = vi.fn(() => boards.cleanupDeletedEntities());
    index.subscribe(notify);
    const scanning = repository.rebuild();
    repository.dispose();
    pending.resolve(note(SOURCE_ID, 'tc'));
    await scanning;
    await boards.cleanupDeletedEntities();

    expect(notify).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
    expect(index.isConfirmedDeleted(SOURCE_ID)).toBe(false);
    expect(boards.getBoard('default')).toEqual(layout);
  });

  it('records only unique, readable sources while retaining incoming relations to orphan targets', () => {
    const index = new EntityIndex();
    const source = createTestEntity({
      filePath: SOURCE,
      storage: 'v2',
      relations: [
        createTestRelation(),
        createTestRelation({ id: SECOND_RELATION_ID, type: 'supports' }),
      ],
    });
    index.upsert(source);
    expect(index.getIncomingRelations(TARGET_ID)).toHaveLength(2);

    index.markUnavailable(COPY, [SOURCE_ID, OTHER_ID]);
    expect(index.getIncomingRelations(TARGET_ID)).toEqual([]);
    index.renamePath('Folder', 'Archive');
    expect(index.getIncomingRelations(TARGET_ID)).toEqual([]);
    index.removePath('Archive/Copy.md', false);
    expect(index.getIncomingRelations(TARGET_ID).map(({ source }) => source.filePath)).toEqual([
      'Archive/Source.md',
      'Archive/Source.md',
    ]);

    index.markUnavailable('Archive/Source.md');
    expect(index.getIncomingRelations(TARGET_ID)).toEqual([]);
    expect(index.isConfirmedDeleted(SOURCE_ID)).toBe(false);
    index.upsert({ ...source, filePath: 'Archive/Source.md' });
    index.upsert(createTestEntity({ id: TARGET_ID, filePath: TARGET }));
    index.upsert(createTestEntity({ id: TARGET_ID, filePath: COPY }));
    expect(index.getOutgoingRelations(SOURCE_ID).map(({ target }) => target)).toEqual([
      undefined,
      undefined,
    ]);
    expect(index.getIncomingRelations(TARGET_ID)).toHaveLength(2);
    index.removePath('Archive/Source.md', false);
    expect(index.getIncomingRelations(TARGET_ID)).toEqual([]);
    expect(index.isConfirmedDeleted(SOURCE_ID)).toBe(true);
  });

  it('targets the renamed file without listing the vault and supersedes a pending old-path read', async () => {
    const source = file(SOURCE);
    const pending = gate<string>();
    const files = new Map([[SOURCE, source]]);
    const reads = vi.fn((file: TFile) =>
      file.path === SOURCE ? pending.value : Promise.resolve(note(TARGET_ID, 'tc')),
    );
    const { index, repository, getMarkdownFiles } = repositoryFor(reads, files);
    const outdated = repository.syncFile(source);
    files.delete(SOURCE);
    const newPath = 'Moved.md';
    Object.assign(source, { path: newPath });
    files.set(newPath, source);
    repository.renamePath(SOURCE, newPath);
    pending.resolve(note(SOURCE_ID, 'bs'));
    await outdated;
    await Promise.resolve();
    expect(getMarkdownFiles).not.toHaveBeenCalled();
    expect(index.getById(SOURCE_ID)).toBeUndefined();
    expect(index.getById(TARGET_ID)?.filePath).toBe(newPath);
    expect(index.isConfirmedDeleted(SOURCE_ID)).toBe(false);
  });

  it('deduplicates reciprocal Plot membership and preserves Scene rank across versions', () => {
    const index = new EntityIndex();
    const section = createTestEntity({
      id: OTHER_ID,
      filePath: 'Section.md',
      type: 'story-section',
      workspaceId: 'default',
      story: { sectionId: null, order: 1000, issues: [], raw: undefined },
    });
    const thread = createTestEntity({
      id: TARGET_ID,
      filePath: TARGET,
      type: 'plot-thread',
      workspaceId: 'default',
      storage: 'v2',
      relations: [createTestRelation({ targetEntityId: SOURCE_ID })],
    });
    const scene = createTestEntity({
      type: 'scene',
      workspaceId: 'default',
      filePath: SOURCE,
      story: { sectionId: OTHER_ID, order: 3000, issues: [], raw: undefined },
      relations: [createTestRelation()],
    });
    const second = createTestEntity({
      ...scene,
      id: '4a829f16-35b0-4e68-857b-d54cfc73caed',
      filePath: 'Second.md',
      storage: 'v2',
      story: { sectionId: OTHER_ID, order: 2000, issues: [], raw: undefined },
    });
    for (const row of [section, thread, scene, second]) index.upsert(row);
    expect(projectPlotThreads(index, 'default')[0]?.sequence.map(({ scene }) => scene.id)).toEqual([
      second.id,
      SOURCE_ID,
    ]);
    index.markUnavailable(COPY, SOURCE_ID);
    expect(projectPlotThreads(index, 'default')[0]).toMatchObject({
      hasUnavailableLinks: true,
      sequence: [{ scene: second, section }],
      unplaced: [],
    });
  });
});
