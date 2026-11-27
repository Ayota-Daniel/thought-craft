import { isPropertyKey, type PropertyType } from '../../domain/custom-property';
import type { EntityTypeDefinition } from '../../domain/entity-type';
import { resolveSchemaField } from '../../domain/property-schema';
import { propertyFromDefinition } from '../property-mapper';
import { isRecord } from '../../shared/record';
import type { Fields } from './markdown';

export type NativeType = 'text' | 'number' | 'checkbox';

export interface PropertyKeyChoice {
  scope: 'local' | 'schema';
  owner: string;
  key: string;
  markdownKey: string;
}

export interface NativeClaim {
  key: string;
  type: NativeType;
}

export function owns(value: Fields, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function requireTable(value: unknown, key: string): Fields {
  if (value === undefined) return {};
  if (!isRecord(value)) throw new Error(`${key} must be a mapping.`);
  return value;
}

export function markdownKeyIsAllowed(key: unknown): key is string {
  return (
    typeof key === 'string' &&
    isPropertyKey(key) &&
    !/^(bs_|tc_)/.test(key) &&
    !['tags', 'aliases', 'cssclasses', 'tag', 'alias', 'cssclass'].includes(key)
  );
}

function chooseKey(
  scope: PropertyKeyChoice['scope'],
  owner: string,
  key: string,
  choices: readonly PropertyKeyChoice[],
  fallback = key,
): string {
  const matches = choices.filter(
    (choice) => choice.scope === scope && choice.owner === owner && choice.key === key,
  );
  if (matches.length > 1) throw new Error(`Multiple key choices for ${scope} ${owner}/${key}.`);
  const native = matches[0]?.markdownKey ?? fallback;
  if (!markdownKeyIsAllowed(native))
    throw new Error(
      `Choose a different Markdown key for ${scope} ${key}: ${native} is reserved or invalid.`,
    );
  return native;
}

export function nativeType(type: PropertyType): NativeType {
  if (type === 'number' || type === 'rating') return 'number';
  return type === 'boolean' ? 'checkbox' : 'text';
}

function typeOfField(
  key: string,
  value: unknown,
  type: EntityTypeDefinition | undefined,
): NativeType {
  const definition = type?.properties.find((property) => property.key === key);
  if (!definition) throw new Error(`Missing schema definition for ${key}.`);
  const field = resolveSchemaField(definition, { [key]: value });
  if (field.issue) throw new Error(`Invalid schema value ${key}: ${field.issue}`);
  return nativeType(definition.type);
}

export function flattenProperties(
  legacy: Fields,
  next: Fields,
  id: string,
  typeId: string,
  type: EntityTypeDefinition | undefined,
  choices: readonly PropertyKeyChoice[],
): NativeClaim[] {
  const claims: NativeClaim[] = [];
  const localTable = requireTable(legacy.bs_properties, 'bs_properties');
  const schemaValues = requireTable(legacy.bs_schema_values, 'bs_schema_values');
  const locals: Fields = {};
  const schemas: Fields = {};
  const occupied = new Set(Object.keys(next).map((key) => key.toLowerCase()));

  function bind(key: string, value: unknown, type: NativeType): void {
    if (occupied.has(key.toLowerCase()))
      throw new Error(
        `Native key ${key} is already present or claimed in this note. Consider ${key}_2 if it is free.`,
      );
    occupied.add(key.toLowerCase());
    next[key] = value;
    claims.push({ key, type });
  }

  for (const [key, raw] of Object.entries(localTable)) {
    const property = propertyFromDefinition(key, raw);
    if (!property || !isRecord(raw)) throw new Error(`Invalid local property ${key}.`);
    if (owns(raw, 'markdown_key'))
      throw new Error(`Local property ${key} already contains markdown_key.`);
    const native = chooseKey('local', id, key, choices);
    const { value, ...definition } = raw;
    bind(native, value, nativeType(property.type));
    locals[key] = { ...definition, markdown_key: native };
  }

  for (const [key, value] of Object.entries(schemaValues)) {
    const native = chooseKey(
      'schema',
      typeId,
      key,
      choices,
      type?.properties.find((field) => field.key === key)?.markdownKey,
    );
    bind(native, value, typeOfField(key, value, type));
    schemas[key] = native;
  }

  if (owns(legacy, 'bs_properties')) next.tc_properties = locals;
  if (owns(legacy, 'bs_schema_values')) next.tc_schema_keys = schemas;
  return claims;
}

export function nativeBindingCounts(fields: Fields): Map<unknown, number> {
  const keys: unknown[] = [];
  if (isRecord(fields.tc_properties)) {
    for (const definition of Object.values(fields.tc_properties)) {
      if (isRecord(definition)) keys.push(definition.markdown_key);
    }
  }
  if (isRecord(fields.tc_schema_keys)) keys.push(...Object.values(fields.tc_schema_keys));
  const counts = new Map<unknown, number>();
  for (const key of keys) {
    const normalized = typeof key === 'string' ? key.toLowerCase() : key;
    counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
  }
  return counts;
}

export function assertNativeBinding(fields: Fields, key: unknown): asserts key is string {
  if (!markdownKeyIsAllowed(key) || nativeBindingCounts(fields).get(key) !== 1) {
    throw new Error(`Missing, reserved, or multiply bound native property: ${String(key)}.`);
  }
  if (
    Object.keys(fields).some((candidate) => candidate !== key && candidate.toLowerCase() === key)
  ) {
    throw new Error(`Case collision for native property ${key}.`);
  }
}

// A broken binding must not hide the identity or the Markdown entry point.
export function projectNativeProperties(fields: Fields, type: EntityTypeDefinition | undefined) {
  const issues: string[] = [];
  const claims: NativeClaim[] = [];
  const localValues: Fields = Object.create(null) as Fields;
  const schemaValues: Fields = Object.create(null) as Fields;

  function table(key: string): Fields {
    const value = fields[key];
    if (value === undefined) return {};
    if (isRecord(value)) return value;
    issues.push(`${key} must be a mapping.`);
    return {};
  }

  function recordIssue(error: unknown): void {
    issues.push(error instanceof Error ? error.message : String(error));
  }

  for (const [key, raw] of Object.entries(table('tc_properties'))) {
    try {
      if (!isRecord(raw) || owns(raw, 'value')) throw new Error(`Invalid local definition ${key}.`);
      const { markdown_key, ...definition } = raw;
      assertNativeBinding(fields, markdown_key);
      const withValue = { ...definition, value: fields[markdown_key] };
      const property = propertyFromDefinition(key, withValue);
      if (!property) throw new Error(`Invalid or missing native value for local property ${key}.`);
      localValues[key] = withValue;
      claims.push({ key: markdown_key, type: nativeType(property.type) });
    } catch (error) {
      recordIssue(error);
    }
  }

  for (const [key, native] of Object.entries(table('tc_schema_keys'))) {
    try {
      if (!isPropertyKey(key)) throw new Error(`Invalid schema key ${key}.`);
      assertNativeBinding(fields, native);
      if (!owns(fields, native)) continue; // Editing the native note can restore inheritance.
      const value = fields[native];
      schemaValues[key] = value;
      claims.push({ key: native, type: typeOfField(key, value, type) });
    } catch (error) {
      recordIssue(error);
    }
  }
  return { localValues, schemaValues, claims, issues };
}

export function readNativeProperties(fields: Fields, type: EntityTypeDefinition | undefined) {
  const result = projectNativeProperties(fields, type);
  if (result.issues.length) throw new Error(result.issues.join(' '));
  return result;
}

export function parseKeyChoices(text: string): PropertyKeyChoice[] {
  const parsed: unknown = JSON.parse(text);
  if (!Array.isArray(parsed)) throw new Error('Key choices must be a JSON array.');
  return parsed.map((choice: unknown) => {
    if (
      !isRecord(choice) ||
      (choice.scope !== 'schema' && choice.scope !== 'local') ||
      typeof choice.owner !== 'string' ||
      typeof choice.key !== 'string' ||
      !isPropertyKey(choice.key) ||
      !markdownKeyIsAllowed(choice.markdownKey)
    ) {
      throw new Error('Every choice needs scope, owner, key and a valid markdownKey.');
    }
    return {
      scope: choice.scope,
      owner: choice.owner,
      key: choice.key,
      markdownKey: choice.markdownKey,
    };
  });
}
