/* SPDX-License-Identifier: MPL-2.0 */

import type { PropertySchema } from './property-schema';
import type { WorkspaceExperienceId, WorkspaceRelationTypeDefinition } from './workspace';

export type TemplateType =
  | { readonly id: string; readonly useBuiltin: true }
  | {
      readonly id: string;
      readonly label: string;
      readonly folderName: string;
      readonly properties: readonly PropertySchema[];
    };

export interface CollectionDefinition {
  readonly id: string;
  readonly typeId: string;
  readonly label: string;
  readonly hint?: string;
}

export interface TemplateDefinition {
  readonly kind: 'thoughtcraft-template';
  readonly formatVersion: 1;
  readonly id: string;
  readonly version: number;
  readonly name: string;
  readonly description: string;
  readonly provenance?: { readonly author?: string };
  readonly types: readonly TemplateType[];
  readonly relations: readonly WorkspaceRelationTypeDefinition[];
  readonly collections: readonly CollectionDefinition[];
  readonly capabilities: readonly WorkspaceExperienceId[];
  readonly introduction?: string;
}
