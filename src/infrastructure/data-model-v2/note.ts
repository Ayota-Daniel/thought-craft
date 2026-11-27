import { isDeepStrictEqual } from './equality';
import { entityFromFrontmatter } from '../frontmatter-mapper';
import type { Entity } from '../../domain/entity';
import type { EntityTypeDefinition } from '../../domain/entity-type';
import {
  flattenProperties,
  owns,
  readNativeProperties,
  type NativeClaim,
  type PropertyKeyChoice,
} from './properties';
import { readMarkdown, renderMarkdown, type Fields, type MarkdownNote } from './markdown';

import {
  assertSupportedEnvelope,
  identityClaims,
  legacyEnvelope,
  legacyKeys,
  noteFormat,
  renamedKeys,
} from './envelope';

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

function inspectFields(path: string, markdown: MarkdownNote, options: Options): NoteInspection {
  const fields = markdown.fields;
  const claims = identityClaims(fields);
  const state = noteFormat(fields);
  if (state === 'ordinary') return { state, claims, markdown };

  try {
    assertSupportedEnvelope(fields, state);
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
