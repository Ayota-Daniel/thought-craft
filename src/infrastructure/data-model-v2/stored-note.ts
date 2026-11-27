import type { EntityTypeRegistry } from '../../application/entity-type-registry';
import type { Entity } from '../../domain/entity';
import { isRecord } from '../../shared/record';
import { entityFromFrontmatter } from '../frontmatter-mapper';
import { assertSupportedEnvelope, legacyEnvelope, noteFormat, renamedKeys } from './envelope';
import type { Fields } from './markdown';
import { owns, projectNativeProperties } from './properties';

export function readStoredNote(
  input: unknown,
  path: string,
  registry: EntityTypeRegistry,
): Entity | null {
  if (!isRecord(input)) return null;
  const format = noteFormat(input);
  if (format === 'ordinary' || format === 'v1') return entityFromFrontmatter(input, path);

  assertSupportedEnvelope(input, format);
  const legacy = legacyEnvelope(input);
  if (format === 'mixed') {
    const entity = entityFromFrontmatter(legacy, path);
    return entity && { ...entity, storage: 'mixed' };
  }

  const type = typeof legacy.bs_type === 'string' ? registry.get(legacy.bs_type) : undefined;
  const { localValues, schemaValues, issues } = projectNativeProperties(input, type);
  if (isRecord(input.tc_schema_keys)) {
    for (const field of type?.properties ?? []) {
      const key = input.tc_schema_keys[field.key];
      if (key !== undefined && key !== (field.markdownKey ?? field.key)) {
        issues.push(
          `Native key for ${field.key} differs from its schema. Review the note and definition.`,
        );
      }
    }
  }
  legacy.bs_properties = localValues;
  legacy.bs_schema_values = schemaValues;
  const entity = entityFromFrontmatter(legacy, path);
  return (
    entity && {
      ...entity,
      storage: 'v2',
      ...(owns(input, 'tc_related_notes') ? { publishedLinks: input.tc_related_notes } : {}),
      propertyIssues: [...entity.propertyIssues, ...issues],
    }
  );
}

export function promoteEnvelope(legacy: Fields, target: Fields): void {
  target.tc_data_version = 2;
  for (const [old, current] of renamedKeys) {
    if (owns(legacy, old)) target[current] = legacy[old];
    else delete target[current];
  }
}
