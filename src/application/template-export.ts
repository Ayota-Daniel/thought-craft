/* SPDX-License-Identifier: MPL-2.0 */

import type { WorkspaceDefinition } from '../domain/workspace';
import type { EntityTypeRegistry } from './entity-type-registry';
import { validateTemplate } from './template-validation';

/** Explicit projection of structure. The exporter never receives a note or board. */
export function templateFromWorkspace(
  workspace: WorkspaceDefinition,
  registry: EntityTypeRegistry,
  identity: { id: string; name: string; version?: number },
) {
  const ids = new Set(workspace.enabledEntityTypeIds);
  for (const relation of workspace.relationTypes) {
    for (const id of [...relation.sourceEntityTypeIds, ...relation.targetEntityTypeIds])
      ids.add(id);
  }
  for (const collection of workspace.collections ?? []) ids.add(collection.typeId);
  // References to disabled types would otherwise become enabled on reinstall.
  for (const id of ids) {
    if (!workspace.enabledEntityTypeIds.includes(id))
      throw new Error(
        `Enable ${id} or remove its relation/collection references before exporting.`,
      );
  }
  return validateTemplate({
    kind: 'thoughtcraft-template',
    formatVersion: 1,
    id: identity.id,
    name: identity.name,
    version: identity.version ?? 1,
    description: workspace.description ?? '',
    types: [...ids].map((id) => {
      const type = registry.get(id);
      if (!type || type.retired)
        throw new Error(`Resolve unavailable type ${id} before exporting.`);
      return {
        id,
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
    }),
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
