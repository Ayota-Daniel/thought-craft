/* SPDX-License-Identifier: MPL-2.0 */

/*
 * M17C independent review probes.
 *
 * These tests are review evidence, not part of the product suite. They are kept
 * outside `tests/` so `npm test` is unchanged. Run them with:
 *
 *   npx vitest run --config docs/milestones/M17C/experiments/vitest.config.ts
 *
 * A probe named "DEFECT" passes when the defect is reproduced. A probe named
 * "GUARD" passes when an existing protection holds.
 */

import { describe, expect, it } from 'vitest';
import { EntityTypeRegistry } from '../../../../src/application/entity-type-registry';
import { RegistryWrites } from '../../../../src/application/registry-writes';
import { WorkspaceRegistry } from '../../../../src/application/workspace-registry';
import {
  TemplateInstallation,
  type TypeChoice,
} from '../../../../src/application/template-installation';
import { templateFromWorkspace } from '../../../../src/application/template-export';
import {
  countCollectionTypes,
  queryCollection,
} from '../../../../src/application/collection-query';
import { readTemplate, templateText } from '../../../../src/infrastructure/template-json';
import { TemplateCatalog } from '../../../../src/infrastructure/template-catalog';
import type { EntityTypeDefinition } from '../../../../src/domain/entity-type';
import type { WorkspaceDefinition } from '../../../../src/domain/workspace';
import official from '../../../../src/templates/official.json';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

/** A sixth template that does not exist in the product. Pure JSON, no code. */
const worldbuilding = {
  kind: 'thoughtcraft-template',
  formatVersion: 1,
  id: 'worldbuilding-probe',
  version: 1,
  name: 'Worldbuilding (probe)',
  description: 'Regions, factions, artefacts and events.',
  provenance: { author: 'M17C review' },
  introduction: 'Start with one region.',
  types: [
    { id: 'idea', useBuiltin: true },
    {
      id: 'region',
      label: 'Region',
      folderName: 'World/Regions',
      properties: [
        {
          key: 'climate',
          label: 'Climate',
          type: 'select',
          retired: false,
          options: ['Arid', 'Temperate', 'Polar'],
        },
        { key: 'population', label: 'Population', type: 'number', retired: false },
      ],
    },
    {
      id: 'faction',
      label: 'Faction',
      folderName: 'World/Factions',
      properties: [
        { key: 'influence', label: 'Influence', type: 'rating', retired: false, max: 5 },
      ],
    },
    { id: 'artefact', label: 'Artefact', folderName: 'World/Artefacts', properties: [] },
    { id: 'event', label: 'Event', folderName: 'World/Events', properties: [] },
  ],
  relations: [
    {
      id: 'controls',
      label: 'Controls',
      retired: false,
      sourceEntityTypeIds: ['faction'],
      targetEntityTypeIds: ['region'],
    },
    {
      id: 'happened-in',
      label: 'Happened in',
      retired: false,
      sourceEntityTypeIds: ['event'],
      targetEntityTypeIds: ['region'],
    },
  ],
  collections: [
    { id: 'regions', typeId: 'region', label: 'Regions', hint: 'Places first.' },
    { id: 'factions', typeId: 'faction', label: 'Factions' },
    { id: 'artefacts', typeId: 'artefact', label: 'Artefacts' },
    { id: 'events', typeId: 'event', label: 'Timeline' },
  ],
  capabilities: [],
};

const game = readTemplate(
  JSON.stringify(official.find((template) => template.id === 'game-design')),
);

/** One isolated "vault": two registries sharing one write queue, in memory. */
function vault(definitions?: unknown) {
  const writes = new RegistryWrites();
  const types = new EntityTypeRegistry(definitions, async () => undefined, writes);
  const workspaces = new WorkspaceRegistry(
    undefined,
    'default',
    ['idea'],
    async () => undefined,
    writes,
  );
  const saved: Array<{
    types: readonly EntityTypeDefinition[];
    workspaces: readonly WorkspaceDefinition[];
  }> = [];
  const installer = new TemplateInstallation(
    types,
    workspaces,
    async (nextTypes, nextWorkspaces) => {
      saved.push({ types: nextTypes, workspaces: nextWorkspaces });
    },
  );
  return { types, workspaces, installer, saved };
}

function request(template: unknown, id: string, choices = new Map<string, TypeChoice>()) {
  return { template: readTemplate(JSON.stringify(template)), id, label: id, choices };
}

function memoryCatalogue() {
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
  return { files, catalogue: new TemplateCatalog(io, () => files.keys()) };
}

function withField(path: (template: Record<string, unknown>) => void) {
  const copy = JSON.parse(JSON.stringify(worldbuilding)) as Record<string, unknown>;
  path(copy);
  return JSON.stringify(copy);
}

// ---------------------------------------------------------------------------
// 1. Genericity
// ---------------------------------------------------------------------------

describe('genericity: a sixth template needs no source change', () => {
  it('GUARD validates, installs, projects collections and round-trips an unseen domain', async () => {
    const { types, workspaces, installer } = vault();
    const plan = installer.preview(request(worldbuilding, 'atlas'));
    expect(plan.additions.map(({ id }) => id)).toEqual(['region', 'faction', 'artefact', 'event']);
    await plan.confirm();

    const atlas = workspaces.get('atlas')!;
    expect(atlas.collections?.map(({ label }) => label)).toEqual([
      'Regions',
      'Factions',
      'Artefacts',
      'Timeline',
    ]);
    expect(atlas.enabledExperiences).toEqual([]);
    expect(types.get('faction')?.properties[0]?.type).toBe('rating');

    const note = (id: string, type: string, title: string) => ({
      id,
      workspaceId: 'atlas',
      type,
      title,
      filePath: `${title}.md`,
      status: 'exploring' as const,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
      relations: [],
      properties: [],
      propertyIssues: [],
      schemaValues: {},
      relationIssues: [],
    });
    const notes = [
      note('a', 'region', 'North'),
      note('b', 'region', 'South'),
      note('c', 'event', 'Flood'),
    ];
    expect(countCollectionTypes(notes, 'atlas').get('region')).toBe(2);
    expect(queryCollection(notes, 'atlas', 'region', 'nor').map(({ title }) => title)).toEqual([
      'North',
    ]);

    const exported = templateFromWorkspace(atlas, types, { id: 'atlas-copy', name: 'Atlas copy' });
    expect(exported.collections).toEqual(readTemplate(JSON.stringify(worldbuilding)).collections);
  });
});

// ---------------------------------------------------------------------------
// 2. Hostile or ambiguous template files
// ---------------------------------------------------------------------------

describe('hostile imports are rejected before any write', () => {
  const rejected: Array<[string, string]> = [
    ['malformed JSON', '{"kind": "thoughtcraft-template",'],
    [
      'duplicate top-level key',
      JSON.stringify(worldbuilding).replace('"version":1', '"version":1,"version":2'),
    ],
    ['unknown format version', withField((t) => (t.formatVersion = 2))],
    ['unknown top-level field', withField((t) => (t.script = 'alert(1)'))],
    [
      '__proto__ at top level',
      JSON.stringify(worldbuilding).replace('{', '{"__proto__":{"polluted":true},'),
    ],
    [
      'constructor as a type id',
      withField((t) => ((t.types as Array<Record<string, unknown>>)[1]!.id = 'constructor')),
    ],
    [
      '__proto__ inside a property',
      withField((t) => {
        const region = (t.types as Array<Record<string, unknown>>)[1]!;
        (region.properties as unknown[]).push(
          JSON.parse('{"__proto__":{"x":1},"key":"p","label":"P","type":"text","retired":false}'),
        );
      }),
    ],
    ['unavailable capability', withField((t) => (t.capabilities = ['plot']))],
    [
      'reserved universal relation id',
      withField((t) => ((t.relations as Array<Record<string, unknown>>)[0]!.id = 'depends-on')),
    ],
    [
      'relation to missing type',
      withField(
        (t) =>
          ((t.relations as Array<Record<string, unknown>>)[0]!.targetEntityTypeIds = ['nowhere']),
      ),
    ],
    [
      'collection of missing type',
      withField((t) => ((t.collections as Array<Record<string, unknown>>)[0]!.typeId = 'nowhere')),
    ],
    [
      'reserved Markdown key tc_id',
      withField((t) => {
        const region = (t.types as Array<Record<string, unknown>>)[1]!;
        (region.properties as Array<Record<string, unknown>>)[0]!.markdownKey = 'tc_id';
      }),
    ],
    [
      'reserved Markdown key tags',
      withField((t) => {
        const region = (t.types as Array<Record<string, unknown>>)[1]!;
        (region.properties as Array<Record<string, unknown>>)[0]!.key = 'tags';
      }),
    ],
    [
      'absolute folder',
      withField((t) => ((t.types as Array<Record<string, unknown>>)[1]!.folderName = '/etc')),
    ],
    [
      'parent traversal',
      withField(
        (t) => ((t.types as Array<Record<string, unknown>>)[1]!.folderName = 'World/../../x'),
      ),
    ],
    [
      'hidden config folder',
      withField(
        (t) => ((t.types as Array<Record<string, unknown>>)[1]!.folderName = '.obsidian/plugins'),
      ),
    ],
    [
      'Windows drive path',
      withField((t) => ((t.types as Array<Record<string, unknown>>)[1]!.folderName = 'C:\\Users')),
    ],
    ['oversized file', withField((t) => (t.description = 'x'.repeat(300 * 1024)))],
    [
      'custom definition for a built-in id',
      withField(
        (t) => ((t.types as Array<Record<string, unknown>>)[0] = { id: 'idea', useBuiltin: false }),
      ),
    ],
  ];

  it.each(rejected)('GUARD rejects %s', (_label, text) => {
    expect(() => readTemplate(text)).toThrow();
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('GUARD keeps active HTML as inert text in the validated definition', () => {
    const text = withField((t) => (t.name = '<img src=x onerror="alert(1)">'));
    const template = readTemplate(text);
    // The value survives as data. Rendering is React text or Obsidian setText, never HTML.
    expect(template.name).toContain('<img');
  });

  it('OBSERVATION accepts bidirectional control characters in labels', () => {
    const text = withField((t) => (t.name = 'Safe\u202Etxt.exe'));
    expect(readTemplate(text).name).toContain('\u202E');
  });

  it('OBSERVATION accepts a type folder inside the template catalogue directory', () => {
    const text = withField(
      (t) =>
        ((t.types as Array<Record<string, unknown>>)[1]!.folderName =
          'Thoughtcraft/templates/community'),
    );
    expect(() => readTemplate(text)).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// 3. Portability of exported templates
// ---------------------------------------------------------------------------

describe('portability of Save as template', () => {
  it('GUARD exports structure only', async () => {
    const source = vault();
    await source.installer.preview(request(worldbuilding, 'atlas')).confirm();
    const text = templateText(
      templateFromWorkspace(source.workspaces.get('atlas')!, source.types, {
        id: 'atlas-copy',
        name: 'Atlas copy',
      }),
    );
    expect(text).not.toMatch(
      /atlas"|viewport|"nodes"|"groups"|bs_id|tc_id|\/home\/|activeWorkspaceId|journal/,
    );
  });

  it('DEFECT an exported template cannot be installed where the Idea folder differs', async () => {
    const source = vault();
    await source.installer.preview(request(worldbuilding, 'atlas')).confirm();
    const exported = templateFromWorkspace(source.workspaces.get('atlas')!, source.types, {
      id: 'atlas-copy',
      name: 'Atlas copy',
    });
    // The exporter writes the built-in Idea as a full definition, not as { useBuiltin: true }.
    expect(exported.types[0]).toMatchObject({ id: 'idea', folderName: 'Ideas' });

    // Destination vault whose capture folder ends in "Inbox" (a common, supported setting).
    const destination = vault();
    await destination.types.updateType('idea', { folderName: 'Inbox' });

    const reuse = new Map<string, TypeChoice>([['idea', { mode: 'reuse' }]]);
    expect(() => destination.installer.preview(request(exported, 'atlas', reuse))).toThrow(
      /cannot be reused/,
    );
    const variant = new Map<string, TypeChoice>([['idea', { mode: 'create', id: 'atlas-idea' }]]);
    expect(() => destination.installer.preview(request(exported, 'atlas', variant))).toThrow(
      /reserved/,
    );
  });

  it('DEFECT adding one property to Idea in the source vault makes every export uninstallable elsewhere', async () => {
    const source = vault();
    await source.types.addProperty('idea', {
      key: 'mood',
      label: 'Mood',
      type: 'text',
      retired: false,
    });
    await source.installer.preview(request(worldbuilding, 'atlas')).confirm();
    const exported = templateFromWorkspace(source.workspaces.get('atlas')!, source.types, {
      id: 'atlas-copy',
      name: 'Atlas copy',
    });
    const destination = vault();
    const reuse = new Map<string, TypeChoice>([['idea', { mode: 'reuse' }]]);
    expect(() => destination.installer.preview(request(exported, 'atlas', reuse))).toThrow(
      /cannot be reused/,
    );
  });

  it('GUARD the same official template installs fine in that destination because it uses useBuiltin', async () => {
    const destination = vault();
    await destination.types.updateType('idea', { folderName: 'Inbox' });
    await destination.installer.preview(request(worldbuilding, 'atlas')).confirm();
    expect(destination.workspaces.get('atlas')).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// 4. Shared global types
// ---------------------------------------------------------------------------

describe('shared definitions between Workspaces', () => {
  it('OBSERVATION a reused type edited for one Workspace changes the other one', async () => {
    const { types, workspaces, installer } = vault();
    await installer.preview(request(game, 'first')).confirm();
    const reuseAll = new Map<string, TypeChoice>(
      game.types.map(({ id }) => [id, { mode: 'reuse' }]),
    );
    await installer.preview(request(game, 'second', reuseAll)).confirm();
    expect(workspaces.get('first')?.enabledEntityTypeIds).toContain('item');
    expect(workspaces.get('second')?.enabledEntityTypeIds).toContain('item');

    // The type manager edits the global definition; nothing records which Workspaces use it.
    await types.updateType('item', { folderName: 'Loot' });
    expect(types.get('item')?.folderName).toBe('Loot');
    // Both Workspaces now resolve "item" to the edited definition.
    expect(
      workspaces.getAll().filter((workspace) => workspace.enabledEntityTypeIds.includes('item')),
    ).toHaveLength(2);
  });

  it('OBSERVATION a variant may carry the same label as the original type', async () => {
    const { types, installer } = vault();
    await installer.preview(request(game, 'first')).confirm();
    const variant = new Map<string, TypeChoice>(
      game.types.map(({ id }) =>
        id === 'idea'
          ? [id, { mode: 'reuse' }]
          : [id, { mode: 'create', id: `v2-${id}`, folderName: `V2/${id}` }],
      ),
    );
    await installer.preview(request(game, 'second', variant)).confirm();
    expect(types.label('item')).toBe(types.label('v2-item'));
  });
});

// ---------------------------------------------------------------------------
// 5. Persistence ordering and concurrency
// ---------------------------------------------------------------------------

describe('confirmation protocol', () => {
  it('GUARD a double click on Create writes once', async () => {
    const { installer, saved } = vault();
    const plan = installer.preview(request(worldbuilding, 'atlas'));
    const results = await Promise.allSettled([plan.confirm(), plan.confirm()]);
    expect(results.map(({ status }) => status)).toEqual(['fulfilled', 'rejected']);
    expect(saved).toHaveLength(1);
  });

  it('GUARD two previews of different templates cannot both commit on a stale snapshot', async () => {
    const { installer, saved, workspaces } = vault();
    const first = installer.preview(request(worldbuilding, 'atlas'));
    const second = installer.preview(request(game, 'forge'));
    await first.confirm();
    await expect(second.confirm()).rejects.toThrow(/Configuration changed/);
    expect(saved).toHaveLength(1);
    expect(workspaces.get('forge')).toBeUndefined();
  });

  it('GUARD the plan is a detached copy of the template object', async () => {
    const { installer, workspaces } = vault();
    const template = readTemplate(JSON.stringify(worldbuilding));
    const plan = installer.preview({ template, id: 'atlas', label: 'Atlas', choices: new Map() });
    (template.collections as Array<{ label: string }>)[0]!.label = 'Tampered';
    await plan.confirm();
    expect(workspaces.get('atlas')?.collections?.[0]?.label).toBe('Regions');
  });

  it('GUARD the catalogue never installs: import and creation are separate', async () => {
    const { catalogue, files } = memoryCatalogue();
    const before = vault();
    await (
      await catalogue.prepare(readTemplate(JSON.stringify(worldbuilding)), 'Community')
    ).confirm();
    expect([...files.keys()]).toEqual([
      'Thoughtcraft/templates/community/template-worldbuilding-probe.json',
    ]);
    expect(before.types.get('region')).toBeUndefined();
  });

  it('GUARD official identities cannot be shadowed by a community file', async () => {
    const { catalogue } = memoryCatalogue();
    const shadow = { ...worldbuilding, id: 'story' };
    await expect(
      catalogue.prepare(readTemplate(JSON.stringify(shadow)), 'Community'),
    ).rejects.toThrow(/reserved/);
  });
});
