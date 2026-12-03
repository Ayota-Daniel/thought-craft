/* SPDX-License-Identifier: MPL-2.0 */

import type { EntityTypeDefinition } from '../domain/entity-type';
import type { EntityTypeRegistry } from './entity-type-registry';
import type { WorkspaceRegistry } from './workspace-registry';

/** What the user saw when asked to approve a change to a type shared by several Workspaces. */
export interface SharedChangeContext {
  readonly typeId: string;
  readonly definition: EntityTypeDefinition | undefined;
  readonly workspaceIds: readonly string[];
}

export function sharedChangeContext(
  types: EntityTypeRegistry,
  workspaces: WorkspaceRegistry,
  typeId: string,
): SharedChangeContext {
  return {
    typeId,
    definition: types.get(typeId),
    workspaceIds: workspaces.usingType(typeId).map((workspace) => workspace.id),
  };
}

/**
 * An approval only covers the definition and Workspaces that were shown. The registry
 * replaces a definition object on every saved change, so identity reveals a newer edit.
 */
export function sharedChangeIsCurrent(
  context: SharedChangeContext,
  types: EntityTypeRegistry,
  workspaces: WorkspaceRegistry,
): boolean {
  const now = sharedChangeContext(types, workspaces, context.typeId);
  const sameDefinition = now.definition === context.definition;
  const sameWorkspaces =
    now.workspaceIds.length === context.workspaceIds.length &&
    now.workspaceIds.every((id, index) => id === context.workspaceIds[index]);
  return sameDefinition && sameWorkspaces;
}
