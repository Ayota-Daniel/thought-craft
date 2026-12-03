/* SPDX-License-Identifier: MPL-2.0 */

import { ENTITY_TYPES, type EntityTypeDefinition } from '../domain/entity-type';
import type { TemplateType } from '../domain/template';
import type { WorkspaceDefinition } from '../domain/workspace';
import type { EntityTypeRegistry } from './entity-type-registry';
import { builtinType, validateTemplate } from './template-validation';

/** Explicit projection of structure. The exporter never receives a note or board. */
export function templateFromWorkspace(
  workspace: WorkspaceDefinition,
  registry: EntityTypeRegistry,
  identity: { id: string; name: string; version?: number },
) {
  const ids = referencedTypeIds(workspace);
  return validateTemplate({
    kind: 'thoughtcraft-template',
    formatVersion: 1,
    id: identity.id,
    name: identity.name,
    version: identity.version ?? 1,
    description: workspace.description ?? '',
    types: ids.map((id) => exportedType(requireAvailableType(registry, id))),
    relations: workspace.relationTypes.map(
      ({ id, label, retired, sourceEntityTypeIds, targetEntityTypeIds }) => ({
        id,
        label,
        retired,
        sourceEntityTypeIds,
        targetEntityTypeIds,
      }),
    ),
    collections: (workspace.collections ?? []).map(({ id, typeId, label, hint }) => ({
      id,
      typeId,
      label,
      ...(hint !== undefined && { hint }),
    })),
    capabilities: workspace.enabledExperiences,
    ...(workspace.introduction !== undefined && { introduction: workspace.introduction }),
  });
}

/**
 * Lists the built-in types whose local customisation an export leaves behind.
 * Built-in types are exported as references, so their custom label and schema stay in this vault.
 */
export function customizedBuiltinTypes(
  workspace: WorkspaceDefinition,
  registry: EntityTypeRegistry,
): string[] {
  const customized: string[] = [];
  for (const id of referencedTypeIds(workspace)) {
    const type = registry.get(id);
    if (type && builtinType(id) && builtinWasCustomized(type)) {
      customized.push(type.label);
    }
  }
  return customized;
}

function referencedTypeIds(workspace: WorkspaceDefinition): string[] {
  const ids = new Set(workspace.enabledEntityTypeIds);
  for (const relation of workspace.relationTypes) {
    for (const id of [...relation.sourceEntityTypeIds, ...relation.targetEntityTypeIds]) {
      ids.add(id);
    }
  }
  for (const collection of workspace.collections ?? []) {
    ids.add(collection.typeId);
  }
  // References to disabled types would otherwise become enabled on reinstall.
  for (const id of ids) {
    if (!workspace.enabledEntityTypeIds.includes(id)) {
      throw new Error(
        `Enable ${id} or remove its relation/collection references before exporting.`,
      );
    }
  }
  return [...ids];
}

function requireAvailableType(registry: EntityTypeRegistry, id: string): EntityTypeDefinition {
  const type = registry.get(id);
  if (!type || type.retired) {
    throw new Error(`Resolve unavailable type ${id} before exporting.`);
  }
  return type;
}

function exportedType(type: EntityTypeDefinition): TemplateType {
  // Every vault has the built-in types, but their folder follows the local capture settings
  // and their schema may be customised. A reference lets the destination use its own copy.
  if (builtinType(type.id)) {
    return { id: type.id, useBuiltin: true };
  }
  return {
    id: type.id,
    label: type.label,
    folderName: type.folderName,
    properties: type.properties.map(
      ({ key, label, type, retired, markdownKey, defaultValue, max, options }) => ({
        key,
        label,
        type,
        retired,
        ...(markdownKey !== undefined && { markdownKey }),
        ...(defaultValue !== undefined && { defaultValue }),
        ...(max !== undefined && { max }),
        ...(options !== undefined && { options }),
      }),
    ),
  };
}

function builtinWasCustomized(type: EntityTypeDefinition): boolean {
  const renamed = type.label !== ENTITY_TYPES[type.id]?.label;
  const hasSchema = type.properties.some((property) => !property.retired);
  return renamed || hasSchema;
}
