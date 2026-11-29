import { afterEach, expect, it, vi } from 'vitest';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  createStoryFixture,
  dormantId,
  seedSceneId,
  seedScenePath,
  seedThreadId,
  storyCases,
} from '../experiments/m16-recette/fixtures';
import { openStoryDisk } from '../experiments/m16-recette/runtime';
import { readFixture, readUtf8 } from '../experiments/m13b-pilot/fixture-store';
import { defaultProjectPath } from '../src/infrastructure/portable-config/model';
import { fixtureIO, technicalPath } from '../experiments/m15-pilot/fixture-config';
import { loadConfiguration } from '../src/infrastructure/portable-config/persistence';
import { createEntity, createFrom } from '../src/application/create-entity';
import { captureIdea } from '../src/application/capture-idea';
import { queryStory, storyCounts, storyEnabled } from '../src/application/story-query';
import { paginateInbox } from '../src/application/inbox-pagination';
import { projectBoard } from '../src/application/board-projection';
import { projectPlot } from '../src/application/plot-query';
import { projectPlotThreads, setThreadMembership } from '../src/application/plot-threads';
import { resolveSchemaField } from '../src/domain/property-schema';
import { readMarkdown, renderMarkdown } from '../src/infrastructure/data-model-v2/markdown';
import { projectObsidianLinks } from '../src/infrastructure/data-model-v2/obsidian-links';

const roots: string[] = [];
async function root() {
  const directory = await mkdtemp(join(tmpdir(), 'thoughtcraft-m16-test-'));
  roots.push(directory);
  return directory;
}
afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(roots.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});
const sourceSection = '4047900b-2425-4580-b00a-3fd90650af6e';

it.each(storyCases)('performs a disk-backed Story round trip in %s', async (id) => {
  const portable = id.startsWith('portable-');
  const mixed = id.endsWith('-mixed');
  const { session } = await createStoryFixture(await root(), id);
  const original = await readFixture(session);
  const writes: string[] = [];
  const disk = fixtureIO(session);
  const io = {
    ...disk,
    async replace(path: string, previous: string, after: string) {
      await disk.replace(path, previous, after);
      writes.push(path);
    },
  };
  const { repository, plot, index, workspaces, types, boards, host } = await openStoryDisk(
    session,
    io,
    portable,
  );
  expect(await readFixture(session)).toEqual(original);
  expect(storyEnabled(workspaces.get('research')!)).toBe(false);
  expect(storyCounts(index.getAll(), 'default').find(({ id }) => id === 'scene')?.count).toBe(1);
  const originalNote = readMarkdown(await readUtf8(host.absolute(seedScenePath)));
  const source = index.requireEntity(seedSceneId);
  expect(source.storage ?? 'v1').toBe(mixed ? 'v2' : 'v1');
  const schema = types.get('scene')!.properties[0]!;
  await repository.setSchemaValue(seedSceneId, resolveSchemaField(schema, source.schemaValues), 3);
  const edited = readMarkdown(await readUtf8(host.absolute(seedScenePath)));
  expect(edited.body).toBe(originalNote.body);
  expect(edited.fields.foreign_metadata).toEqual({ retain: 'external' });
  expect(mixed ? edited.fields.story_pace : edited.fields.bs_schema_values).toEqual(
    mixed ? 3 : { pace: 3 },
  );

  const location = await createEntity(
    { type: 'location', title: 'Lower orchard', content: 'Quiet clearing.' },
    'default',
    repository,
    types,
    workspaces,
  );
  const character = await createFrom(
    location.id,
    { type: 'character', title: 'The warden', content: 'Keeps the gates.' },
    index,
    repository,
    types,
    workspaces,
  );
  await host.settle();
  await repository.addProperty(character.id, { type: 'text', label: 'Affiliation' });
  const custom = index.requireEntity(character.id).properties[0]!;
  await repository.updateProperty(character.id, custom, 'Glass guild');
  expect(index.getIncomingRelations(location.id)).toMatchObject([{ source: { id: character.id } }]);
  await repository.renameEntity(location.id, 'Lower orchard gate');
  expect(queryStory(index.getAll(), 'default', 'location', 'gate', 'az')[0]?.id).toBe(location.id);
  expect(index.getOutgoingRelations(character.id)[0]?.target?.title).toBe('Lower orchard gate');

  const section = await plot.create(
    'default',
    { type: 'story-section', title: 'Third act', content: '' },
    null,
  );
  const scene = await plot.create(
    'default',
    { type: 'scene', title: 'After the orchard', content: 'Keep this prose.' },
    null,
  );
  await host.settle();
  expect(projectPlot(index, 'default').unplaced.map(({ entity }) => entity.id)).toContain(scene.id);
  await plot.moveScene('default', scene.id, sourceSection, seedSceneId);
  const projectedSection = projectPlot(index, 'default').sections.find(
    ({ entity }) => entity.id === sourceSection,
  );
  expect(projectedSection?.scenes.map(({ id }) => id)).toEqual([scene.id, seedSceneId]);
  await plot.reorderSection('default', section.id, sourceSection);
  await setThreadMembership(index, repository, 'default', scene.id, seedThreadId, true);
  expect(
    projectPlotThreads(index, 'default')
      .find(({ entity }) => entity.id === seedThreadId)
      ?.sequence.map(({ scene }) => scene.id),
  ).toEqual([scene.id, seedSceneId]);
  const page = paginateInbox(
    queryStory(index.getAll(), 'default', 'scene', 'orchard', 'az'),
    2,
    25,
  );
  expect(page.items.map(({ id }) => id)).toEqual([seedSceneId, scene.id]);

  const stableScene = await readUtf8(host.absolute(seedScenePath));
  const baseline = writes.length;
  await boards.moveSelection('default', { [seedSceneId]: { x: 70, y: 50 } });
  expect(writes.slice(baseline)).toEqual([portable ? defaultProjectPath : technicalPath]);
  const afterMove = writes.length;
  await boards.setViewport('default', { x: -70, y: -12, zoom: 0.8 });
  await boards.setViewport('default', { x: -70, y: -12, zoom: 0.8 });
  expect(writes.slice(afterMove)).toEqual([portable ? defaultProjectPath : technicalPath]);
  expect(await readUtf8(host.absolute(seedScenePath))).toBe(stableScene);

  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const sceneFile = host.files.get(seedScenePath)!;
  host.unavailable.add(seedScenePath);
  await repository.syncFile(sceneFile);
  expect(index.getById(seedSceneId)).toBeUndefined();
  expect(
    projectBoard(boards.getBoard('default'), index).entities.map(({ entity }) => entity.id),
  ).not.toContain(seedSceneId);
  await boards.cleanupDeletedEntities();
  expect(boards.getBoard('default').nodes[seedSceneId]).toEqual({ x: 70, y: 50 });
  host.unavailable.delete(seedScenePath);
  await repository.syncFile(sceneFile);
  expect(index.getById(seedSceneId)?.id).toBe(seedSceneId);

  const duplicate = 'Duplicate scene.md';
  await writeFile(host.absolute(duplicate), stableScene);
  await repository.syncFile(host.register(duplicate));
  await expect(repository.renameEntity(seedSceneId, 'Forbidden')).rejects.toThrow(
    /duplicate|ambiguous/i,
  );
  await boards.cleanupDeletedEntities();
  expect(boards.getBoard('default').groups[0]?.entityIds).toContain(dormantId);
  expect(await readUtf8(host.absolute(seedScenePath))).toBe(stableScene);
  expect(await readUtf8(host.absolute(duplicate))).toBe(stableScene);
  await rm(host.absolute(duplicate));
  host.files.delete(duplicate);
  repository.removePath(duplicate, false);

  await workspaces.update('default', { enabledExperiences: [] });
  await expect(plot.moveScene('default', scene.id, null)).rejects.toThrow(/Story/i);
  expect(storyEnabled(workspaces.getActive())).toBe(false);
  await workspaces.setActive('research');
  await expect(
    plot.create('research', { type: 'scene', title: 'Forbidden', content: '' }, null),
  ).rejects.toThrow(/Story/i);
  const research = await captureIdea('Research still accepts ideas', 'research', repository);
  expect(research.storage).toBeUndefined();
  await workspaces.update('default', { enabledExperiences: ['story'] });
  await workspaces.setActive('default');
  repository.dispose();

  const restarted = await openStoryDisk(session, io, portable);
  expect(storyEnabled(restarted.workspaces.getActive())).toBe(true);
  expect(restarted.index.requireEntity(location.id).title).toBe('Lower orchard gate');
  expect(restarted.index.requireEntity(character.id).properties[0]?.value).toBe('Glass guild');
  expect(
    projectPlot(restarted.index, 'default').sections.flatMap(({ scenes }) =>
      scenes.map(({ id }) => id),
    ),
  ).toEqual([scene.id, seedSceneId]);
  expect(restarted.boards.getBoard('default').viewport.zoom).toBe(0.8);
  expect(restarted.boards.getBoard('default').nodes[dormantId]).toEqual({ x: 320, y: 40 });
  restarted.repository.dispose();
});

it('keeps a portable project written by another session instead of overwriting its viewport or notes', async () => {
  const { session, io } = await createStoryFixture(await root(), 'portable-mixed');
  const first = await openStoryDisk(session, io, true);
  const second = await openStoryDisk(session, io, true);
  const note = await readUtf8(first.host.absolute(seedScenePath));
  await second.boards.setViewport('default', { x: 33, y: 14, zoom: 1.1 });
  const written = await io.read(defaultProjectPath);
  await expect(first.boards.setViewport('default', { x: 11, y: 20, zoom: 1 })).rejects.toThrow(
    /changed/,
  );
  await expect(first.repository.renameEntity(seedSceneId, 'Stale rename')).rejects.toThrow(
    /changed/,
  );
  expect(await io.read(defaultProjectPath)).toBe(written);
  expect(await readUtf8(first.host.absolute(seedScenePath))).toBe(note);
  const beforeLoss = (await io.read(technicalPath))!;
  await rm(join(session.vault, defaultProjectPath));
  await expect(loadConfiguration(io, technicalPath, true)).rejects.toThrow(/unavailable/);
  expect(await io.read(technicalPath)).toBe(beforeLoss);
  await io.create(defaultProjectPath, written!);
  const recovered = await openStoryDisk(session, io, true);
  expect(recovered.boards.getBoard('default').viewport).toEqual({ x: 33, y: 14, zoom: 1.1 });
  for (const runtime of [first, second, recovered]) runtime.repository.dispose();
});

it('exposes interop conflicts and V2 annotation risk without rewriting source notes', async () => {
  const { session, io } = await createStoryFixture(await root(), 'interop');
  const { index, repository, host } = await openStoryDisk(session, io, false);
  const linkSource = index.getByPath('Source.md')!;
  const raw = await readUtf8(host.absolute(linkSource.filePath));
  expect(projectObsidianLinks(host.app, index, linkSource)).toMatchObject({
    diverges: false,
    projections: [{ wikiLink: '[[West/Shared]]' }],
  });
  const annotations = index.getByPath('Annotated Location.md')!;
  const annotated = await readUtf8(host.absolute(annotations.filePath));
  await expect(
    repository.addRelation(annotations.id, { type: 'related-to', targetEntityId: seedSceneId }),
  ).rejects.toThrow(/comment|anchor/);
  expect(await readUtf8(host.absolute(annotations.filePath))).toBe(annotated);
  const invalid = readMarkdown(await readUtf8(host.absolute(seedScenePath)));
  invalid.fields.story_pace = 'not a number';
  await writeFile(host.absolute(seedScenePath), renderMarkdown(invalid, invalid.fields));
  await repository.syncFile(host.files.get(seedScenePath)!);
  const scene = index.requireEntity(seedSceneId);
  expect(scene.propertyIssues.join(' ')).toMatch(/number|finite/i);
  expect(await readUtf8(host.absolute(linkSource.filePath))).toBe(raw);
  repository.dispose();
});
