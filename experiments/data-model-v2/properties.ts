import { isPropertyKey, type PropertyType } from '../../src/domain/custom-property';
import type { EntityTypeDefinition } from '../../src/domain/entity-type';
import { resolveSchemaField } from '../../src/domain/property-schema';
import { propertyFromDefinition } from '../../src/infrastructure/property-mapper';
import { isRecord } from '../../src/shared/record';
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

function markdownKeyIsAllowed(key: unknown): key is string {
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
): string {
  const matches = choices.filter(
    (choice) => choice.scope === scope && choice.owner === owner && choice.key === key,
  );
  if (matches.length > 1) throw new Error(`Multiple key choices for ${scope} ${owner}/${key}.`);
  const native = matches[0]?.markdownKey ?? key;
  if (!markdownKeyIsAllowed(native))
    throw new Error(
      `Choose a different Markdown key for ${scope} ${key}: ${native} is reserved or invalid.`,
    );
  return native;
}

function nativeType(type: PropertyType): NativeType {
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
      throw new Error(`Native key ${key} is already present or claimed in this note.`);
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
    const native = chooseKey('schema', typeId, key, choices);
    bind(native, value, typeOfField(key, value, type));
    schemas[key] = native;
  }

  if (owns(legacy, 'bs_properties')) next.tc_properties = locals;
  if (owns(legacy, 'bs_schema_values')) next.tc_schema_keys = schemas;
  return claims;
}

export function readNativeProperties(fields: Fields, type: EntityTypeDefinition | undefined) {
  const locals = requireTable(fields.tc_properties, 'tc_properties');
  const schemas = requireTable(fields.tc_schema_keys, 'tc_schema_keys');
  const claims: NativeClaim[] = [];
  const localValues: Fields = {};
  const schemaValues: Fields = {};
  const bound = new Set<string>();

  function read(key: unknown): unknown {
    if (!markdownKeyIsAllowed(key) || !owns(fields, key) || bound.has(key)) {
      throw new Error(`Missing, reserved, or multiply bound native property: ${String(key)}.`);
    }
    // Obsidian property names are shared at vault level. Reject near-duplicates conservatively.
    if (Object.keys(fields).filter((candidate) => candidate.toLowerCase() === key).length !== 1) {
      throw new Error(`Case collision for native property ${key}.`);
    }
    bound.add(key);
    return fields[key];
  }

  for (const [key, raw] of Object.entries(locals)) {
    if (!isRecord(raw) || owns(raw, 'value')) throw new Error(`Invalid local definition ${key}.`);
    const { markdown_key, ...definition } = raw;
    const withValue = { ...definition, value: read(markdown_key) };
    const property = propertyFromDefinition(key, withValue);
    if (!property) throw new Error(`Invalid native value for local property ${key}.`);
    localValues[key] = withValue;
    claims.push({ key: markdown_key as string, type: nativeType(property.type) });
  }

  for (const [key, native] of Object.entries(schemas)) {
    const value = read(native);
    const storage = typeOfField(key, value, type);
    schemaValues[key] = value;
    claims.push({ key: native as string, type: storage });
  }
  return { localValues, schemaValues, claims };
}
