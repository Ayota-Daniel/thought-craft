/* SPDX-License-Identifier: MPL-2.0 */

import { ENTITY_TYPES, isEntityType } from '../domain/entity-type';
import { validateSchema, type PropertySchema } from '../domain/property-schema';
import type { TemplateDefinition } from '../domain/template';
import type { WorkspaceRelationTypeDefinition } from '../domain/workspace';
import { validateFolderPath } from '../shared/note-path';
import { isRecord } from '../shared/record';
import { isReservedTypeFolder } from '../shared/reserved-folders';
import { markdownKeyIsAllowed } from '../infrastructure/data-model-v2/properties';
import { STORY_RECOMMENDED_TYPES } from './story-query';
import { validateRelationDefinition } from './workspace-registry';

const MAX_TEXT_LENGTH = 2000;
const MAX_LIST_LENGTH = 100;
const MAX_IDENTIFIER_LENGTH = 72;

const TEMPLATE_FIELDS = [
  'kind',
  'formatVersion',
  'id',
  'version',
  'name',
  'description',
  'provenance',
  'types',
  'relations',
  'collections',
  'capabilities',
  'introduction',
];
const TYPE_FIELDS = ['id', 'label', 'folderName', 'properties', 'useBuiltin'];
const BUILTIN_REFERENCE_FIELDS = ['id', 'useBuiltin'];
const PROPERTY_FIELDS = [
  'key',
  'label',
  'type',
  'retired',
  'markdownKey',
  'defaultValue',
  'max',
  'options',
];
const RELATION_FIELDS = ['id', 'label', 'retired', 'sourceEntityTypeIds', 'targetEntityTypeIds'];
const COLLECTION_FIELDS = ['id', 'typeId', 'label', 'hint'];

/*
 * Shared templates come from other people. Invisible controls could make a label read
 * differently from its stored text, so they are refused. Ordinary right-to-left text
 * needs none of them; the left-to-right and right-to-left marks stay allowed.
 */
// eslint-disable-next-line no-control-regex -- These control characters are what the check refuses.
const SINGLE_LINE_CONTROLS = /[\u0000-\u001f\u007f-\u009f]/;
// eslint-disable-next-line no-control-regex -- Same as above, but descriptions may contain line breaks and tabs.
const MULTILINE_CONTROLS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/;
const BIDIRECTIONAL_OVERRIDES = /[‪-‮⁦-⁩]/;

export function builtinType(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(ENTITY_TYPES, id);
}

/** Returns the object when it only has the allowed fields. */
function requireKnownFields(
  value: unknown,
  allowed: readonly string[],
  context: string,
): Record<string, unknown> {
  if (!isRecord(value)) throw new Error(`${context} must be an object.`);
  const unexpected = Object.keys(value).find((key) => !allowed.includes(key));
  if (unexpected !== undefined) throw new Error(`${context}: unsupported field ${unexpected}.`);
  return value;
}

function requireText(
  value: unknown,
  field: string,
  { required = true, multiline = false } = {},
): void {
  const hasText = typeof value === 'string' && (!required || value.trim() !== '');
  if (!hasText || value.length > MAX_TEXT_LENGTH) {
    const qualifier = required ? 'non-empty ' : '';
    throw new Error(`${field} must be ${qualifier}text (up to 2,000 characters).`);
  }
  const controls = multiline ? MULTILINE_CONTROLS : SINGLE_LINE_CONTROLS;
  if (controls.test(value) || BIDIRECTIONAL_OVERRIDES.test(value)) {
    throw new Error(`${field} contains invisible control or text-direction characters.`);
  }
}

function requireIdentifier(value: unknown, context: string): asserts value is string {
  if (!isEntityType(value) || value.length > MAX_IDENTIFIER_LENGTH) {
    throw new Error(`${context}: invalid identifier.`);
  }
}

function requireList(value: unknown, context: string): unknown[] {
  if (!Array.isArray(value) || value.length > MAX_LIST_LENGTH) {
    throw new Error(`${context} must be a list of at most 100 entries.`);
  }
  return value;
}

function addUniqueIdentifier(value: unknown, used: Set<string>, context: string): void {
  requireIdentifier(value, context);
  if (used.has(value)) throw new Error(`${context}: duplicate identifier ${value}.`);
  used.add(value);
}

function isVisiblePortableSegment(part: string): boolean {
  const visible = !part.startsWith('.') && part === part.trim();
  const shortEnough = new TextEncoder().encode(part).length <= 240;
  return visible && shortEnough;
}

export function templateFolder(value: unknown): string {
  const portable =
    typeof value === 'string' &&
    value.length <= 160 &&
    validateFolderPath(value) === value &&
    value.split('/').every(isVisiblePortableSegment) &&
    !value.includes(String.fromCharCode(127));
  if (!portable) {
    throw new Error('Use a visible, portable relative folder name.');
  }
  if (isReservedTypeFolder(value)) {
    throw new Error('The Thoughtcraft/templates folder is reserved for the template catalogue.');
  }
  return value;
}

export function propertyBinding(property: PropertySchema): string {
  return property.markdownKey ?? property.key;
}

function validatePropertySchema(
  value: unknown,
  keys: Set<string>,
  markdownKeys: Set<string>,
): void {
  const property = requireKnownFields(value, PROPERTY_FIELDS, 'Property');
  addUniqueIdentifier(property.key, keys, 'Property');
  requireText(property.label, 'Property label');
  if (property.options !== undefined) {
    const options = requireList(property.options, 'Property options');
    for (const option of options) requireText(option, 'Property option');
  }
  const optionsMatchType = (property.type === 'select') === (property.options !== undefined);
  const maximumMatchesType = (property.type === 'rating') === (property.max !== undefined);
  if (!optionsMatchType || !maximumMatchesType) {
    throw new Error('Only Select has options and only Rating has a maximum.');
  }
  validateSchema(property as unknown as PropertySchema);
  const binding = propertyBinding(property as unknown as PropertySchema);
  if (!markdownKeyIsAllowed(binding) || markdownKeys.has(binding)) {
    throw new Error(`Reserved or duplicate native Markdown key: ${binding}.`);
  }
  markdownKeys.add(binding);
}

function validateTemplateType(value: unknown, typeIds: Set<string>): void {
  const type = requireKnownFields(value, TYPE_FIELDS, 'Type');
  addUniqueIdentifier(type.id, typeIds, 'Type');
  if (type.useBuiltin !== undefined) {
    requireKnownFields(type, BUILTIN_REFERENCE_FIELDS, 'Built-in type reference');
    if (type.useBuiltin !== true || !builtinType(type.id as string)) {
      throw new Error(`Unknown built-in type: ${String(type.id)}.`);
    }
    return;
  }
  requireText(type.label, 'Type label');
  templateFolder(type.folderName);
  if (type.id === 'idea' && (type.folderName as string).includes('/')) {
    throw new Error('The Idea folder must have one segment.');
  }
  const keys = new Set<string>();
  const markdownKeys = new Set<string>();
  for (const property of requireList(type.properties, 'Properties')) {
    validatePropertySchema(property, keys, markdownKeys);
  }
}

function validateCapabilities(value: unknown, typeIds: Set<string>): void {
  const capabilities = requireList(value, 'Capabilities');
  const onlyKnown = capabilities.every((item) => item === 'story');
  const distinct = new Set(capabilities).size === capabilities.length;
  if (!onlyKnown || !distinct) throw new Error('Unavailable or duplicate capability.');
  const storyTypesMissing = STORY_RECOMMENDED_TYPES.some((type) => !typeIds.has(type.id));
  if (capabilities.includes('story') && storyTypesMissing) {
    throw new Error('Story needs Idea, Scene, Character, Location, Plot Thread and Story Section.');
  }
}

function validateRelation(value: unknown, relationIds: Set<string>, typeIds: Set<string>): void {
  const relation = requireKnownFields(value, RELATION_FIELDS, 'Relation');
  addUniqueIdentifier(relation.id, relationIds, 'Relation');
  requireText(relation.label, 'Relation label');
  for (const field of ['sourceEntityTypeIds', 'targetEntityTypeIds']) {
    for (const target of requireList(relation[field], field)) {
      if (typeof target !== 'string' || !typeIds.has(target)) {
        throw new Error(`Relation ${relation.id} references an unknown type.`);
      }
    }
  }
  validateRelationDefinition(relation as unknown as WorkspaceRelationTypeDefinition);
}

function validateCollection(
  value: unknown,
  collectionIds: Set<string>,
  typeIds: Set<string>,
): void {
  const collection = requireKnownFields(value, COLLECTION_FIELDS, 'Collection');
  addUniqueIdentifier(collection.id, collectionIds, 'Collection');
  requireText(collection.label, 'Collection label');
  if (collection.hint !== undefined) {
    requireText(collection.hint, 'Collection hint', { required: false });
  }
  if (typeof collection.typeId !== 'string' || !typeIds.has(collection.typeId)) {
    throw new Error(`Collection ${collection.id} references an unknown type.`);
  }
}

export function validateTemplate(value: unknown): TemplateDefinition {
  const template = requireKnownFields(value, TEMPLATE_FIELDS, 'Template');
  if (template.kind !== 'thoughtcraft-template' || template.formatVersion !== 1) {
    throw new Error('Unsupported Thoughtcraft template format version.');
  }
  requireIdentifier(template.id, 'Template');
  const version = template.version;
  if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1) {
    throw new Error('Content version must be a positive integer.');
  }
  requireText(template.name, 'Name');
  requireText(template.description, 'Description', { required: false, multiline: true });
  if (template.introduction !== undefined) {
    requireText(template.introduction, 'Introduction', { required: false, multiline: true });
  }
  if (template.provenance !== undefined) {
    const provenance = requireKnownFields(template.provenance, ['author'], 'Provenance');
    if (provenance.author !== undefined) requireText(provenance.author, 'Author');
  }

  const typeIds = new Set<string>();
  for (const type of requireList(template.types, 'Types')) validateTemplateType(type, typeIds);
  validateCapabilities(template.capabilities, typeIds);
  const relationIds = new Set<string>();
  for (const relation of requireList(template.relations, 'Relations')) {
    validateRelation(relation, relationIds, typeIds);
  }
  const collectionIds = new Set<string>();
  for (const collection of requireList(template.collections, 'Collections')) {
    validateCollection(collection, collectionIds, typeIds);
  }
  return template as unknown as TemplateDefinition;
}
