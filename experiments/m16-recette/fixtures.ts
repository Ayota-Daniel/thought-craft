import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { VaultSnapshot } from '../../src/infrastructure/data-model-v2/migration';
import { planMigration } from '../../src/infrastructure/data-model-v2/migration';
import { readMarkdown, renderMarkdown } from '../../src/infrastructure/data-model-v2/markdown';
import {
  applyPortableMigration,
  planPortableMigration,
} from '../../src/infrastructure/portable-config/migration';
import { configText } from '../../src/infrastructure/portable-config/model';
import { fixtureIO, seedPortableFixture, technicalPath } from '../m15-pilot/fixture-config';

export const storyCases = [
  'historical-v1',
  'historical-mixed',
  'portable-v1',
  'portable-mixed',
] as const;
export const standardCases = [
  ...storyCases,
  'first-workspace',
  'interop',
  'portable-migration',
] as const;
export const volumeCase = 'volume' as const;
export const allCases = [...standardCases, volumeCase] as const;
export type CaseId = (typeof allCases)[number];

export const seedScenePath = 'A promise at the orchard.md';
export const seedSceneId = 'dd88b164-14cd-4963-93aa-5069e6166e20';
export const seedThreadId = 'ff3af2d1-2dee-4deb-bb76-b1a937085059';
export const dormantId = 'c78d7851-bcea-47e2-a0a9-9ebb48c107ab';

async function markdownFiles(directory: string) {
  const names = await readdir(directory, { recursive: true });
  return Promise.all(
    names
      .filter((name) => name.endsWith('.md'))
      .sort()
      .map(async (path) => ({
        path,
        text: await readFile(join(directory, path), 'utf8'),
      })),
  );
}

async function seedStory(mixed: boolean): Promise<VaultSnapshot> {
  const directory = resolve('tests/fixtures/m13a/m11');
  const configuration = JSON.parse(await readFile(join(directory, 'data.json'), 'utf8'));
  configuration.workspaces.push({
    id: 'research',
    label: 'Research',
    builtIn: false,
    retired: false,
    enabledExperiences: [],
    enabledEntityTypeIds: ['idea'],
    relationTypes: [],
  });
  configuration.foreign_setting = { retain: true };
  configuration.entityTypes
    .find(({ id }: { id: string }) => id === 'scene')
    .properties.push({
      key: 'pace',
      label: 'Pace',
      type: 'number',
      defaultValue: 1,
      retired: false,
      markdownKey: 'story_pace',
    });
  const board = configuration.boards[0];
  board.nodes[seedSceneId] = { x: 40, y: 40 };
  board.nodes[dormantId] = { x: 320, y: 40 };
  board.groups.push({
    id: 'group-00000000-0000-4000-8000-000000000017',
    label: 'Orchard beats',
    x: 0,
    y: 0,
    width: 700,
    height: 300,
    entityIds: [seedSceneId, dormantId],
  });
  const originals = await markdownFiles(directory);
  const notes = originals.map((row) => {
    if (row.path !== seedScenePath) return row;
    const note = readMarkdown(row.text);
    note.fields.bs_schema_values = { pace: 2 };
    note.fields.foreign_metadata = { retain: 'external' };
    return { ...row, text: renderMarkdown(note, note.fields) };
  });
  const source = {
    configuration: configText(configuration),
    complete: true,
    propertyTypes: { story_pace: 'number', meaning: 'text', note: 'text' },
    notes,
  };
  if (!mixed) return source;
  const plan = planMigration(source);
  const conversion = plan.notes.find(({ path }) => path === seedScenePath);
  if (plan.blockers.length || !conversion?.after) {
    throw new Error('The M16 mixed fixture could not verify its explicit note conversion.');
  }
  return {
    ...source,
    notes: notes.map((row) =>
      row.path === seedScenePath ? { ...row, text: conversion.after! } : row,
    ),
  };
}

async function seedInterop() {
  const fixture = await seedStory(true);
  const links = await markdownFiles(resolve('tests/fixtures/m13b/links'));
  const scene = fixture.notes.find(({ path }) => path === seedScenePath)!;
  return {
    ...fixture,
    notes: [
      ...fixture.notes,
      ...links,
      {
        path: 'Annotated Location.md',
        text: [
          '---',
          'tc_data_version: 2',
          'tc_id: 3d04a008-5426-4cca-afc3-bbee8819b210',
          'tc_type: location',
          'tc_workspace: default',
          'tc_status: exploring',
          'tc_created: 2026-10-30T22:43:32.338Z',
          'tc_updated: 2026-10-30T22:43:32.338Z',
          'tags: [keep] # preserve this native YAML annotation',
          '---',
          'Exact body for the YAML preservation check.',
          '',
        ].join('\n'),
      },
      {
        path: 'Story Markdown control.md',
        text: 'Original body and links.\n' + scene.path + '\n',
      },
    ],
  };
}

async function seedVolume(): Promise<VaultSnapshot> {
  const fixture = await seedStory(true);
  const noteId = (number: number) => '40000000-0000-4000-8000-' + String(number).padStart(12, '0');
  const fields = (number: number, type: string) => ({
    bs_id: noteId(number),
    bs_type: type,
    bs_workspace: 'default',
    bs_status: 'exploring',
    bs_created: '2026-10-30T22:43:32.338Z',
    bs_updated: '2026-10-30T22:43:32.338Z',
  });
  const notes = [...fixture.notes];
  const body = readMarkdown('Volume exercise.\n');
  for (let number = 1; number <= 98; number++) {
    notes.push({
      path: `Volume/Thread ${number}.md`,
      text: renderMarkdown(body, fields(number + 1000, 'plot-thread')),
    });
  }
  for (let number = 1; number <= 499; number++) {
    notes.push({
      path: `Volume/Scene ${number}.md`,
      text: renderMarkdown(body, {
        ...fields(number, 'scene'),
        bs_story:
          number % 10
            ? { section_id: '4047900b-2425-4580-b00a-3fd90650af6e', order: number * 1000 }
            : {},
        bs_relations: [
          {
            id: noteId(number + 2000),
            type: 'related-to',
            target_entity_id: noteId(1001 + (number % 98)),
            created_at: '2026-10-30T22:43:32.338Z',
          },
        ],
      }),
    });
  }
  const ordinary = 25_000 - notes.length;
  for (let number = 1; number <= ordinary; number++) {
    notes.push({
      path: `Volume/Ordinary-${number}.md`,
      text: 'Frontmatter-free volume control.\n',
    });
  }
  return { ...fixture, notes };
}

export async function createStoryFixture(root: string, id: CaseId) {
  const snapshot =
    id === 'first-workspace'
      ? { notes: [], configuration: null, complete: true }
      : id === 'interop'
        ? await seedInterop()
        : id === volumeCase
          ? await seedVolume()
          : await seedStory(id.endsWith('-mixed'));
  const session = await seedPortableFixture(root, snapshot, id === 'interop');
  const io = fixtureIO(session);
  if (id === 'portable-v1' || id === 'portable-mixed') {
    const plan = await planPortableMigration(io, technicalPath);
    await applyPortableMigration(io, technicalPath, plan, plan.sha256);
  }
  return { session, io };
}
