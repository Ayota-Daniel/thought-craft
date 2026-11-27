import { isDeepStrictEqual } from 'node:util';
import { entityFromFrontmatter } from '../../src/infrastructure/frontmatter-mapper';
import type { Entity } from '../../src/domain/entity';
import type { EntityTypeDefinition } from '../../src/domain/entity-type';
import { isUuid } from '../../src/shared/metadata-validation';
import {
  flattenProperties,
  owns,
  readNativeProperties,
  type NativeClaim,
  type PropertyKeyChoice,
} from './properties';
import { readMarkdown, renderMarkdown, type Fields, type MarkdownNote } from './markdown';

const renamedKeys = [
  ['bs_id', 'tc_id'],
  ['bs_type', 'tc_type'],
  ['bs_workspace', 'tc_workspace'],
  ['bs_status', 'tc_status'],
  ['bs_created', 'tc_created'],
  ['bs_updated', 'tc_updated'],
  ['bs_relations', 'tc_relations'],
  ['bs_story', 'tc_story'],
] as const;
const legacyKeys = [...renamedKeys.map(([key]) => key), 'bs_properties', 'bs_schema_values'];
const nativeKeys = [
  ...renamedKeys.map(([, key]) => key),
  'tc_properties',
  'tc_schema_keys',
  'tc_data_version',
  'tc_related_notes',
];

export interface NoteSnapshot {
  path: string;
  text: string | null;
}
export interface NoteInspection {
  state: 'ordinary' | 'v1' | 'mixed' | 'v2' | 'invalid' | 'unavailable';
  claims: readonly string[];
  markdown?: MarkdownNote;
  entity?: Entity;
  preview?: string;
  nativeClaims?: readonly NativeClaim[];
  issue?: string;
}

interface Options {
  getType(id: string): EntityTypeDefinition | undefined;
  choices: readonly PropertyKeyChoice[];
}

function validEntity(fields: Fields, path: string): Entity {
  const entity = entityFromFrontmatter(fields, path);
  if (!entity)
    throw new Error('Invalid Thoughtcraft identity, type, workspace, status, or timestamps.');
  const issues = [
    ...entity.propertyIssues,
    ...entity.relationIssues,
    ...(entity.story?.issues ?? []),
  ];
  if (issues.length) throw new Error(issues.join(' '));
  return entity;
}

function legacyEnvelope(fields: Fields): Fields {
  const legacy = { ...fields };
  for (const [old, current] of renamedKeys) {
    if (!owns(fields, current)) continue;
    if (owns(fields, old) && !isDeepStrictEqual(fields[old], fields[current])) {
      throw new Error(`Contradictory fields: ${old} and ${current}.`);
    }
    legacy[old] = fields[current];
  }
  return legacy;
}

function inspectFields(path: string, markdown: MarkdownNote, options: Options): NoteInspection {
  const fields = markdown.fields;
  const claims = [
    ...new Set([fields.bs_id, fields.tc_id].filter(isUuid).map((id) => id.toLowerCase())),
  ];
  const hasLegacy = legacyKeys.some((key) => owns(fields, key));
  const hasNative = nativeKeys.some((key) => owns(fields, key));
  if (!hasLegacy && !hasNative) return { state: 'ordinary', claims, markdown };

  const version = fields.tc_data_version;
  const state = !hasNative ? 'v1' : !hasLegacy && version === 2 ? 'v2' : 'mixed';
  try {
    if (owns(fields, 'tc_data_version') && version !== 2)
      throw new Error('Unsupported tc_data_version.');
    const legacy = legacyEnvelope(fields);
    const type = typeof legacy.bs_type === 'string' ? options.getType(legacy.bs_type) : undefined;
    if (state === 'v2') {
      const {
        localValues,
        schemaValues,
        claims: nativeClaims,
      } = readNativeProperties(fields, type);
      legacy.bs_properties = localValues;
      legacy.bs_schema_values = schemaValues;
      return { state, claims, markdown, entity: validEntity(legacy, path), nativeClaims };
    }

    const hasV2Bindings = ['tc_properties', 'tc_schema_keys', 'tc_related_notes'].some((key) =>
      owns(fields, key),
    );
    if (state === 'mixed' && (!hasLegacy || hasV2Bindings)) {
      throw new Error('Partial conversion or reserved V2 fields require manual review.');
    }
    const entity = validEntity(legacy, path);
    const next = { ...fields };
    for (const key of legacyKeys) delete next[key];
    for (const [old, current] of renamedKeys) {
      if (owns(legacy, old)) next[current] = legacy[old];
    }
    next.tc_data_version = 2;

    const nativeClaims = flattenProperties(
      legacy,
      next,
      entity.id,
      entity.type,
      type,
      options.choices,
    );
    const reconstructed = readNativeProperties(next, type);
    if (
      !isDeepStrictEqual(reconstructed.localValues, legacy.bs_properties ?? {}) ||
      !isDeepStrictEqual(reconstructed.schemaValues, legacy.bs_schema_values ?? {})
    ) {
      throw new Error('Property conversion changed a definition or value.');
    }

    const preview = renderMarkdown(markdown, next);
    return { state, claims, markdown, entity, preview, nativeClaims };
  } catch (error) {
    return {
      state,
      claims,
      markdown,
      issue: error instanceof Error ? error.message : String(error),
    };
  }
}

export function inspectNote(note: NoteSnapshot, options: Options): NoteInspection {
  if (note.text === null)
    return { state: 'unavailable', claims: [], issue: 'Could not read the note.' };
  try {
    return inspectFields(note.path, readMarkdown(note.text), options);
  } catch (error) {
    return {
      state: 'invalid',
      claims: [],
      issue: error instanceof Error ? error.message : String(error),
    };
  }
}
