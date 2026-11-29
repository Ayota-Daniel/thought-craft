/* SPDX-License-Identifier: MPL-2.0 */

import { ENTITY_TYPES, isEntityType } from '../domain/entity-type';
import { validateSchema, type PropertySchema } from '../domain/property-schema';
import type { TemplateDefinition } from '../domain/template';
import type { WorkspaceRelationTypeDefinition } from '../domain/workspace';
import { validateFolderPath } from '../shared/note-path';
import { isRecord } from '../shared/record';
import { markdownKeyIsAllowed } from '../infrastructure/data-model-v2/properties';
import { STORY_RECOMMENDED_TYPES } from './story-query';
import { validateRelationDefinition } from './workspace-registry';

export function builtinType(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(ENTITY_TYPES, id);
}

function fields(value: unknown, keys: string, context: string): Record<string, unknown> {
  if (!isRecord(value)) throw new Error(`${context} must be an object.`);
  const allowed = new Set(keys.split(' '));
  const unexpected = Object.keys(value).find((key) => !allowed.has(key));
  if (unexpected !== undefined) throw new Error(`${context}: unsupported field ${unexpected}.`);
  return value;
}

function text(value: unknown, field: string, required = true): void {
  if (typeof value !== 'string' || (required && !value.trim()) || value.length > 2000) {
    throw new Error(
      `${field} must be ${required ? 'non-empty ' : ''}text (up to 2,000 characters).`,
    );
  }
}

function id(value: unknown, context: string): asserts value is string {
  if (!isEntityType(value) || value.length > 72) throw new Error(`${context}: invalid identifier.`);
}

function list(value: unknown, context: string): unknown[] {
  if (!Array.isArray(value) || value.length > 100)
    throw new Error(`${context} must be a list of at most 100 entries.`);
  return value;
}

function addIdentity(value: unknown, used: Set<string>, context: string): void {
  id(value, context);
  if (used.has(value)) throw new Error(`${context}: duplicate identifier ${value}.`);
  used.add(value);
}

export function templateFolder(value: unknown): string {
  if (
    typeof value !== 'string' ||
    value.length > 160 ||
    validateFolderPath(value) !== value ||
    value
      .split('/')
      .some(
        (part) =>
          part.startsWith('.') ||
          part !== part.trim() ||
          new TextEncoder().encode(part).length > 240,
      ) ||
    value.includes(String.fromCharCode(127))
  ) {
    throw new Error('Use a visible, portable relative folder name.');
  }
  return value;
}

export function propertyBinding(property: PropertySchema): string {
  return property.markdownKey ?? property.key;
}

function schema(value: unknown, used: Set<string>, native: Set<string>): void {
  const field = fields(
    value,
    'key label type retired markdownKey defaultValue max options',
    'Property',
  );
  addIdentity(field.key, used, 'Property');
  text(field.label, 'Property label');
  if (field.options !== undefined) list(field.options, 'Property options');
  if (
    (field.type === 'select') !== (field.options !== undefined) ||
    (field.type === 'rating') !== (field.max !== undefined)
  ) {
    throw new Error('Only Select has options and only Rating has a maximum.');
  }
  validateSchema(field as unknown as PropertySchema);
  const binding = propertyBinding(field as unknown as PropertySchema);
  if (!markdownKeyIsAllowed(binding) || native.has(binding))
    throw new Error(`Reserved or duplicate native Markdown key: ${binding}.`);
  native.add(binding);
}

export function validateTemplate(value: unknown): TemplateDefinition {
  const template = fields(
    value,
    'kind formatVersion id version name description provenance types relations collections capabilities introduction',
    'Template',
  );
  if (template.kind !== 'thoughtcraft-template' || template.formatVersion !== 1) {
    throw new Error('Unsupported Thoughtcraft template format version.');
  }
  id(template.id, 'Template');
  if (
    typeof template.version !== 'number' ||
    !Number.isSafeInteger(template.version) ||
    template.version < 1
  ) {
    throw new Error('Content version must be a positive integer.');
  }
  text(template.name, 'Name');
  text(template.description, 'Description', false);
  if (template.introduction !== undefined) text(template.introduction, 'Introduction', false);
  if (template.provenance !== undefined) {
    const provenance = fields(template.provenance, 'author', 'Provenance');
    if (provenance.author !== undefined) text(provenance.author, 'Author');
  }
  const types = new Set<string>();
  for (const value of list(template.types, 'Types')) {
    const type = fields(value, 'id label folderName properties useBuiltin', 'Type');
    addIdentity(type.id, types, 'Type');
    if (type.useBuiltin !== undefined) {
      fields(type, 'id useBuiltin', 'Built-in type reference');
      if (type.useBuiltin !== true || !builtinType(type.id as string))
        throw new Error(`Unknown built-in type: ${String(type.id)}.`);
      continue;
    }
    text(type.label, 'Type label');
    templateFolder(type.folderName);
    if (type.id === 'idea' && (type.folderName as string).includes('/')) {
      throw new Error('The Idea folder must have one segment.');
    }
    const keys = new Set<string>();
    const native = new Set<string>();
    for (const property of list(type.properties, 'Properties')) schema(property, keys, native);
  }
  const capabilities = list(template.capabilities, 'Capabilities');
  if (
    capabilities.some((item) => item !== 'story') ||
    new Set(capabilities).size !== capabilities.length
  ) {
    throw new Error('Unavailable or duplicate capability.');
  }
  if (
    capabilities.includes('story') &&
    STORY_RECOMMENDED_TYPES.some((type) => !types.has(type.id))
  ) {
    throw new Error('Story needs Idea, Scene, Character, Location, Plot Thread and Story Section.');
  }
  const relations = new Set<string>();
  for (const value of list(template.relations, 'Relations')) {
    const relation = fields(
      value,
      'id label retired sourceEntityTypeIds targetEntityTypeIds',
      'Relation',
    );
    addIdentity(relation.id, relations, 'Relation');
    text(relation.label, 'Relation label');
    for (const field of ['sourceEntityTypeIds', 'targetEntityTypeIds']) {
      for (const target of list(relation[field], field)) {
        if (typeof target !== 'string' || !types.has(target))
          throw new Error(`Relation ${relation.id} references an unknown type.`);
      }
    }
    validateRelationDefinition(relation as unknown as WorkspaceRelationTypeDefinition);
  }
  const collections = new Set<string>();
  for (const value of list(template.collections, 'Collections')) {
    const collection = fields(value, 'id typeId label hint', 'Collection');
    addIdentity(collection.id, collections, 'Collection');
    text(collection.label, 'Collection label');
    if (collection.hint !== undefined) text(collection.hint, 'Collection hint', false);
    if (typeof collection.typeId !== 'string' || !types.has(collection.typeId))
      throw new Error(`Collection ${collection.id} references an unknown type.`);
  }
  return template as unknown as TemplateDefinition;
}
