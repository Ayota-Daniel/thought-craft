import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readMarkdown } from '../experiments/data-model-v2/markdown';
import {
  backupFromPlan,
  checkResume,
  planMigration,
  type VaultSnapshot,
} from '../experiments/data-model-v2/migration';
import { inspectNote } from '../experiments/data-model-v2/note';
import {
  proposeManagedLinks,
  projectRelationLinks,
} from '../experiments/data-model-v2/relation-links';
import { EntityTypeRegistry } from '../src/application/entity-type-registry';
import { resolveSchemaField } from '../src/domain/property-schema';
import { SOURCE_ID, TARGET_ID, OTHER_ID, createTestRelation } from './entity-fixtures';

const at = '2026-10-30T01:02:03.456Z';

function note(path = 'Inbox.md', extra = '', id = SOURCE_ID, type = 'idea') {
  const header = [
    '---',
    `bs_id: ${id}`,
    `bs_type: ${type}`,
    'bs_workspace: default',
    'bs_status: inbox',
    `bs_created: ${at}`,
    `bs_updated: ${at}`,
    extra,
    '---',
    '',
    '# Thought\n\n`bs_type` stays in the body. [[Ordinary]]  \n',
  ];
  return { path, text: header.join('\n') };
}

function vault(...notes: VaultSnapshot['notes']): VaultSnapshot {
  return { notes, configuration: null, complete: true };
}

function fixture(folder: string): VaultSnapshot {
  const base = new URL(`./fixtures/m13a/${folder}/`, import.meta.url);
  const notes = readdirSync(base, { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.md'))
    .map((path) => ({ path, text: readFileSync(new URL(path, base), 'utf8') }));
  return { notes, configuration: readFileSync(new URL('data.json', base), 'utf8'), complete: true };
}

function asV2(snapshot: VaultSnapshot) {
  return {
    ...snapshot,
    notes: planMigration(snapshot).notes.map(({ path, before, after }) => ({
      path,
      text: after ?? before,
    })),
  };
}

describe('Markdown migration on archived vault fixtures', () => {
  it.each(['config-v3', 'config-v7', 'm3', 'm7-upgrade', 'm11', 'm66'])(
    'converts %s and leaves its complete configuration alone',
    (name) => {
      const source = fixture(name);
      const plan = planMigration(source);
      expect(plan.blockers).toEqual([]);
      expect(plan.configuration).toBe(source.configuration);
      expect(backupFromPlan(plan).configuration).toBe(source.configuration);
      for (const item of plan.notes) {
        expect(item.issues).toEqual([]);
        const old = readMarkdown(item.before!);
        const next = readMarkdown(item.after!);
        expect(next.body).toBe(old.body);
        expect(next.fields.tc_id).toBe(old.fields.bs_id);
        expect(next.fields.tc_workspace).toBe(old.fields.bs_workspace);
        expect(next.fields.tc_relations).toEqual(old.fields.bs_relations);
        expect(next.fields.tc_story).toEqual(old.fields.bs_story);
        expect(next.fields.tc_data_version).toBe(2);
        expect(next.fields).not.toHaveProperty('bs_id');
      }
      const replay = planMigration(asV2(source));
      expect(
        replay.notes.every((item) => item.state === 'v2' && !item.after && !item.issues.length),
      ).toBe(true);
      expect(replay.configuration).toBe(source.configuration);
    },
  );

  it('preserves actual group memberships, viewport and position while retaining a separate Story rank', () => {
    const board = fixture('m66');
    const original = JSON.parse(board.configuration!).boards;
    expect(original[0].groups.length).toBeGreaterThan(0);
    expect(JSON.parse(planMigration(board).configuration!).boards).toEqual(original);
    const story = fixture('m11');
    const scene = planMigration(story).notes.find(
      (item) => item.path === 'A promise at the orchard.md',
    )!;
    expect(readMarkdown(scene.after!).fields.tc_story).toMatchObject({
      order: 0,
      section_id: expect.any(String),
    });
  });

  it('keeps native custom values, foreign keys, and an inherited schema default distinct', () => {
    const source = fixture('m3');
    const converted = asV2(source).notes[0]!;
    const next = readMarkdown(converted.text!).fields;
    expect(next).toMatchObject({
      note: 'Personal',
      motivation: 'Find her brother',
      role: 'supporting',
      cost: -2.5,
      secret: true,
      user_flag: 'keep',
      bs_future: 'keep',
      tc_properties: { note: { label: 'Local note', type: 'text', markdown_key: 'note' } },
      tc_schema_keys: { motivation: 'motivation', role: 'role', cost: 'cost', secret: 'secret' },
    });
    expect(next).not.toHaveProperty('importance');
    const registry = new EntityTypeRegistry(JSON.parse(source.configuration!).entityTypes);
    const read = inspectNote(converted, { getType: (id) => registry.get(id), choices: [] });
    const importance = registry
      .get('character')!
      .properties.find((field) => field.key === 'importance')!;
    expect(resolveSchemaField(importance, read.entity?.schemaValues)).toMatchObject({
      source: 'default',
      value: 3,
    });
  });
});

describe('generic model across template-shaped fixtures', () => {
  it('uses the same schema and relation format for three custom Workspaces and twelve types', () => {
    const source = fixture('conceptual');
    const plan = planMigration(source);
    const types = new Set();
    const customRelations = new Set();
    expect(plan.notes).toHaveLength(12);
    for (const item of plan.notes) {
      expect(item.issues).toEqual([]);
      const { fields } = readMarkdown(item.after!);
      types.add(fields.tc_type);
      expect(fields.effort).toBeGreaterThan(0);
      expect(fields.tc_schema_keys).toEqual({ effort: 'effort' });
      if (Array.isArray(fields.tc_relations)) {
        const [edge] = fields.tc_relations;
        customRelations.add(edge.type);
        expect(
          plan.notes.some(
            ({ after }) => readMarkdown(after!).fields.tc_id === edge.target_entity_id,
          ),
        ).toBe(true);
      }
    }
    expect(types.size).toBe(12);
    expect([...customRelations].sort()).toEqual([
      'fulfils-requirement',
      'requires-skill',
      'tests-hypothesis',
    ]);
  });
});

describe('note classification and conservative conversion', () => {
  it('keeps ordinary notes, aliases, native wiki links, nested foreign fields, and plugin keys', () => {
    const ordinary = {
      path: 'Ordinary.md',
      text: '---\nlinks: ["[[Inbox]]"]\ntc_custom: other-plugin\n---\nText',
    };
    const subject = note(
      'Inbox.md',
      'tags: [story, inbox]\naliases: [Alias]\nlinks: ["[[Ordinary]]"]\nother_plugin: { bs_hint: "bs_id text", foo: true }\ntc_custom: keep\nbs_future: keep',
    );
    const snapshot = vault(ordinary, subject);
    const plan = planMigration(snapshot);
    expect(plan.notes[0]).toEqual({
      path: ordinary.path,
      before: ordinary.text,
      state: 'ordinary',
      issues: [],
    });
    const fields = readMarkdown(plan.notes[1]!.after!).fields;
    expect(fields).toMatchObject({
      tags: ['story', 'inbox'],
      aliases: ['Alias'],
      links: ['[[Ordinary]]'],
      other_plugin: { bs_hint: 'bs_id text', foo: true },
      tc_custom: 'keep',
      bs_future: 'keep',
    });
  });

  it('preserves BOM, CRLF, fenced Markdown and an uppercase UUID byte for byte in its field', () => {
    const initial = note('Case.md', '', SOURCE_ID.toUpperCase());
    initial.text =
      '\uFEFF' +
      (initial.text + '\n```yaml\nbs_id: not-a-field\n---\n```\n').replace(/\n/g, '\r\n');
    const row = planMigration(vault(initial)).notes[0]!;
    expect(row.after?.startsWith('\uFEFF---\r\n')).toBe(true);
    expect(readMarkdown(row.after!).body).toBe(readMarkdown(initial.text).body);
    expect(readMarkdown(row.after!).fields.tc_id).toBe(SOURCE_ID.toUpperCase());
  });

  it('finishes compatible metadata-only partial conversion and replays without writing', () => {
    const snapshot = vault(
      note('Mixed.md', `tc_data_version: 2\ntc_id: ${SOURCE_ID}\ntc_type: idea`),
    );
    const item = planMigration(snapshot).notes[0]!;
    expect(item.state).toBe('mixed');
    expect(item.issues).toEqual([]);
    expect(readMarkdown(item.after!).fields).toMatchObject({ tc_id: SOURCE_ID, tc_type: 'idea' });
    const next = planMigration(asV2(snapshot)).notes[0]!;
    expect(next.state).toBe('v2');
    expect(next.before).toBe(item.after);
    expect(next.after).toBeUndefined();
  });

  it.each([
    ['tc_type: scene', /Contradictory fields/],
    ['tc_properties: {}', /manual review/],
    ['tc_related_notes: [foreign]', /manual review/],
    ['tc_data_version: 3', /Unsupported/],
  ])('holds incompatible or unowned V2 fields: %s', (extra, issue) => {
    const input = note('Conflict.md', extra);
    const item = planMigration(vault(input)).notes[0]!;
    expect(item.after).toBeUndefined();
    expect(item.before).toBe(input.text);
    expect(item.issues[0]).toMatch(issue);
  });

  it.each([
    '---\nfield: [invalid\n---\n',
    '---\nfield: 1\nfield: 2\n---\n',
    '---\nfield: unfinished\n',
    '---\nfield: 10000000000000003\n---\n',
    '---\nfield: &anchor { child: true }\ncopy: *anchor\n---\n',
  ])('blocks a plan if syntax cannot be checked losslessly: %j', (text) => {
    const input = vault({ path: 'Unreadable.md', text }, note());
    const plan = planMigration(input);
    expect(plan.notes[0]?.state).toBe('invalid');
    expect(plan.blockers).toEqual(['Cannot verify note identities at Unreadable.md.']);
    expect(checkResume(plan, input, backupFromPlan(plan)).pending).toEqual([]);
  });

  it('keeps a note with user YAML comments unmodified and still detects its identity', () => {
    const original = note('Comment.md', '# The user needs this explanation.\ncontext: research');
    const row = planMigration(vault(original)).notes[0]!;
    expect(row.before).toBe(original.text);
    expect(row.issues[0]).toContain('syntax-preserving');
    expect(row.after).toBeUndefined();
    const collision = planMigration(vault(original, note('Copy.md')));
    expect(collision.notes[1]?.issues[0]).toContain('Duplicate UUID');
  });

  it('holds a malformed identity with missing core properties', () => {
    const input = vault({ path: 'Malformed.md', text: `---\nbs_id: ${SOURCE_ID}\n---\nBody` });
    const item = planMigration(input).notes[0]!;
    expect(item.issues[0]).toContain('Invalid Thoughtcraft identity');
    expect(item.after).toBeUndefined();
  });

  it('does not overwrite a missing or manually invalid native binding in a V2 note', () => {
    const converted = asV2(
      vault(note('V2.md', 'bs_properties: { score: { label: Score, type: number, value: 8 } }')),
    );
    for (const replacement of ['', 'score: false\n']) {
      const text = converted.notes[0]!.text!.replace(/^score: 8\n/m, replacement);
      const item = planMigration(vault({ path: 'V2.md', text })).notes[0]!;
      expect(item.state).toBe('v2');
      expect(item.issues[0]).toMatch(/Missing|Invalid/);
      expect(item.after).toBeUndefined();
    }
  });
});

describe('native property validation and key choices', () => {
  const local =
    'bs_properties:\n  echelle: { label: "Échelle ★", type: rating, max: 5, value: 0, custom: keep }\n  duration: { label: Duration, type: number, value: 1.5 }\n  ready: { label: Ready?, type: boolean, value: false }\n  genre: { label: Genre, type: select, options: [mystery, drama], value: mystery }\n  text: { label: Text, type: text, value: "" }';

  it('preserves all five property kinds, including 0, false, empty text, rules and label', () => {
    const next = readMarkdown(
      planMigration(vault(note('All kinds.md', local))).notes[0]!.after!,
    ).fields;
    expect(next).toMatchObject({
      echelle: 0,
      duration: 1.5,
      ready: false,
      genre: 'mystery',
      text: '',
      tc_properties: {
        echelle: { label: 'Échelle ★', max: 5, markdown_key: 'echelle', custom: 'keep' },
      },
    });
    expect(next).not.toHaveProperty('bs_properties');
  });

  it('allows a new label without changing a binding or migrating a V2 note again', () => {
    const converted = asV2(vault(note('Rename.md', local))).notes[0]!;
    const text = converted.text!.replace('Échelle ★', 'Niveau ✨');
    const inspection = inspectNote(
      { ...converted, text },
      { getType: () => undefined, choices: [] },
    );
    expect(inspection.entity?.properties[0]).toMatchObject({
      key: 'echelle',
      label: 'Niveau ✨',
      value: 0,
    });
    expect(inspection.preview).toBeUndefined();
    expect(readMarkdown(text).fields.echelle).toBe(0);
  });

  it('rereads the same schema binding after changing a definition label in configuration', () => {
    const source = fixture('m3');
    const migrated = asV2(source);
    const configuration = source.configuration!.replace('Primary Motivation', 'Motivation révisée');
    const registry = new EntityTypeRegistry(JSON.parse(configuration).entityTypes);
    const read = inspectNote(migrated.notes[0]!, {
      getType: (id) => registry.get(id),
      choices: [],
    });
    const definition = registry
      .get('character')!
      .properties.find((field) => field.key === 'motivation')!;
    expect(definition.label).toBe('Motivation révisée');
    expect(read.entity?.schemaValues).toMatchObject({ motivation: 'Find her brother' });
    expect(planMigration({ ...migrated, configuration }).notes[0]?.after).toBeUndefined();
  });

  it.each([
    'score: { label: Score, type: rating, max: 3, value: 5 }',
    'score: { label: Score, type: select, options: [x], value: z }',
    'score: { label: Score, type: boolean, value: "false" }',
    'score: { label: Score, type: text }',
  ])('holds invalid or missing values: %s', (definition) => {
    const item = planMigration(vault(note('Invalid.md', 'bs_properties:\n  ' + definition)))
      .notes[0]!;
    expect(item.issues[0]).toContain('invalid definition');
    expect(item.after).toBeUndefined();
  });

  it('requires a key decision for an existing root property even with an equal value', () => {
    const input = vault(note('Collision.md', 'Duration: 1.5\n' + local));
    expect(planMigration(input).notes[0]?.issues[0]).toContain('already present');
    const item = planMigration(input, [
      { scope: 'local', owner: SOURCE_ID, key: 'duration', markdownKey: 'tc_duration' },
    ]).notes[0]!;
    expect(item.issues[0]).toContain('reserved');
    const resolved = planMigration(input, [
      { scope: 'local', owner: SOURCE_ID, key: 'duration', markdownKey: 'scene_duration' },
    ]).notes[0]!;
    expect(readMarkdown(resolved.after!).fields).toMatchObject({
      Duration: 1.5,
      scene_duration: 1.5,
    });
  });

  it('blocks a local field competing with an explicit schema field and accepts an explicit alternative', () => {
    const snapshot = fixture('m3');
    const original = snapshot.notes[0]!;
    const text = original.text!.replace(/^ {2}note:/m, '  role:');
    const input = { ...snapshot, notes: [{ ...original, text }] };
    expect(planMigration(input).notes[0]?.issues[0]).toContain('role is already present');
    const choice = {
      scope: 'schema' as const,
      owner: 'character',
      key: 'role',
      markdownKey: 'character_role',
    };
    const resolved = planMigration(input, [choice]).notes[0]!;
    expect(readMarkdown(resolved.after!).fields).toMatchObject({
      role: 'Personal',
      character_role: 'supporting',
    });
  });

  it('holds unknown explicit schema values without clearing them', () => {
    const original = note('Retired.md', 'bs_schema_values: { removed_field: "Keep me" }');
    const item = planMigration(vault(original)).notes[0]!;
    expect(item.issues[0]).toContain('Missing schema definition for removed_field');
    expect(item.before).toBe(original.text);
    expect(item.after).toBeUndefined();
  });

  it('allows a shared native number but detects incompatible declarations and ordinary root types', () => {
    const first = note(
      'A.md',
      'bs_properties: { score: { label: Score, type: number, value: 3 } }',
    );
    const second = note(
      'B.md',
      'bs_properties: { score: { label: Score, type: rating, max: 5, value: 3 } }',
      TARGET_ID,
      'item',
    );
    expect(planMigration(vault(first, second)).notes.every((item) => item.after)).toBe(true);
    const third = { path: 'Ordinary.md', text: '---\nSCORE: "Three"\n---\nNative note.' };
    expect(planMigration(vault(first, second, third)).notes[0]?.issues[0]).toContain(
      'number, text',
    );
    expect(
      planMigration({ ...vault(first), propertyTypes: { score: 'date' } }).notes[0]?.after,
    ).toBeUndefined();
  });
});

describe('relation projection and migration guards', () => {
  const edge = createTestRelation({ targetEntityId: TARGET_ID });

  it('keeps type and direction while deriving a link by UUID, even for duplicate titles', () => {
    const edges = [
      edge,
      createTestRelation({ type: 'supports', targetEntityId: TARGET_ID, id: OTHER_ID }),
    ];
    const targets = [
      { id: TARGET_ID, path: 'Archive/Shared.md', readable: true },
      { id: OTHER_ID, path: 'Notes/Shared.md', readable: true },
    ];
    const initial = projectRelationLinks(edges, { complete: true, targets });
    expect(initial.map((link) => link.wikiLink)).toEqual([
      '[[Archive/Shared.md]]',
      '[[Archive/Shared.md]]',
    ]);
    const moved = projectRelationLinks(edges, {
      complete: true,
      targets: [{ ...targets[0]!, path: 'Elsewhere/Renamed.md' }],
    });
    expect(
      proposeManagedLinks(moved, ['[[Archive/Shared.md]]'], ['[[Archive/Shared.md]]']),
    ).toEqual({ values: ['[[Elsewhere/Renamed.md]]'] });
    expect(edges.map((relation) => [relation.type, relation.targetEntityId])).toEqual([
      ['related-to', TARGET_ID],
      ['supports', TARGET_ID],
    ]);
  });

  it('holds published links for ambiguity, unavailability, absent target, and incomplete inventory', () => {
    const target = { id: TARGET_ID, path: 'A.md', readable: true };
    const cases = [
      { state: 'ambiguous', complete: true, targets: [target, { ...target, path: 'Copy.md' }] },
      { state: 'unavailable', complete: true, targets: [{ ...target, readable: false }] },
      { state: 'missing', complete: true, targets: [] },
      { state: 'unknown', complete: false, targets: [target] },
      {
        state: 'unrepresentable',
        complete: true,
        targets: [target, { path: 'Folder/A.md', readable: true }],
      },
    ];
    for (const { state, complete, targets } of cases) {
      const links = projectRelationLinks([edge], { complete, targets });
      expect(links[0]?.state).toBe(state);
      expect(links[0]?.wikiLink).toBeUndefined();
      expect(proposeManagedLinks(links, ['[[A.md]]'], ['[[A.md]]']).values).toBeUndefined();
    }
  });

  it('holds a contradictory manual WikiLink edit and never imports it as a UUID relation', () => {
    const links = projectRelationLinks([edge], {
      complete: true,
      targets: [{ id: TARGET_ID, path: 'A.md', readable: true }],
    });
    expect(proposeManagedLinks(links, ['[[Other.md]]'], ['[[A.md]]']).issue).toContain('changed');
    expect(proposeManagedLinks(links, ['[[A.md]]']).values).toBeUndefined();
    expect(proposeManagedLinks(links, undefined)).toEqual({ values: ['[[A.md]]'] });
    expect(edge.targetEntityId).toBe(TARGET_ID);
  });

  it('blocks all claimants even when one note is mixed, invalid, or uppercase', () => {
    const input = vault(
      note('Original.md'),
      { path: 'Invalid copy.md', text: `---\ntc_id: ${SOURCE_ID.toUpperCase()}\n---\n` },
      note('Unaffected.md', '', OTHER_ID),
    );
    const plan = planMigration(input);
    expect(plan.notes[0]?.issues[0]).toMatch(/Duplicate UUID.*Original.md, Invalid copy.md/);
    expect(plan.notes[1]?.issues).toHaveLength(2);
    expect(plan.notes[0]?.after).toBeUndefined();
    expect(checkResume(plan, input, backupFromPlan(plan)).pending).toEqual(['Unaffected.md']);
  });

  it('retains both identity claims from conflicting bs_id and tc_id values', () => {
    const input = vault(
      note('Mixed IDs.md', `tc_id: ${TARGET_ID}`),
      note('Legacy claimant.md'),
      note('Other claimant.md', '', TARGET_ID),
    );
    const plan = planMigration(input);
    expect(plan.notes[0]?.issues[0]).toContain('Contradictory fields: bs_id and tc_id');
    expect(plan.notes[0]?.issues).toHaveLength(3);
    expect(plan.notes.every(({ after }) => after === undefined)).toBe(true);
  });

  it('backs up originals and resumes a partially applied plan without writing applied notes twice', () => {
    const input = fixture('m11');
    const plan = planMigration(input);
    const first = plan.notes[0]!;
    const backup = backupFromPlan(plan);
    expect(backup.originals[0]).toEqual({ path: first.path, text: first.before });
    const live = {
      ...input,
      notes: [{ path: first.path, text: first.after! }, ...input.notes.slice(1)],
    };
    const resumed = checkResume(plan, live, backup);
    expect(resumed.blockers).toEqual([]);
    expect(resumed.applied).toEqual([first.path]);
    expect(resumed.pending).toEqual(input.notes.slice(1).map(({ path }) => path));
    expect(checkResume(plan, asV2(input), backup).pending).toEqual([]);
  });

  it('stops on an external edit, newly duplicated path identity, changed configuration, or missing backup', () => {
    const input = vault(note());
    const plan = planMigration(input);
    const backup = backupFromPlan(plan);
    const changes = [
      { ...input, notes: [{ ...input.notes[0]!, text: input.notes[0]!.text + 'New body' }] },
      vault(...input.notes, note('Copy.md')),
      { ...input, configuration: '{}' },
      { ...input, complete: false },
      { ...input, propertyTypes: { role: 'date' } },
      vault({ ...input.notes[0]!, path: 'Moved.md' }),
    ];
    for (const live of changes) {
      const checked = checkResume(plan, live, backup);
      expect(checked.pending).toEqual([]);
      expect(checked.blockers.length).toBeGreaterThan(0);
    }
    expect(checkResume(plan, input, { ...backup, originals: [] }).blockers[0]).toContain('backup');
  });

  it('holds an ambiguous configuration instead of selecting the last type catalog', () => {
    const input = { ...vault(note()), configuration: '{"entityTypes":[],"entityTypes":[]}' };
    const plan = planMigration(input);
    expect(plan.blockers[0]).toContain('Configuration unreadable');
    expect(checkResume(plan, input, backupFromPlan(plan)).pending).toEqual([]);
  });

  it('refuses to resume any writes while an unreadable path can still claim an UUID', () => {
    const snapshot = vault(note(), { path: 'Unreadable.md', text: null });
    const plan = planMigration(snapshot);
    expect(plan.notes[1]?.state).toBe('unavailable');
    expect(checkResume(plan, snapshot, backupFromPlan(plan)).pending).toEqual([]);
    expect(snapshot.notes[0]?.text).toContain('bs_id');
  });
});
