import type { CollectionDefinition } from './template';

export type WorkspaceId = string;
export type WorkspaceExperienceId = 'story';

export interface WorkspaceRelationTypeDefinition {
  readonly id: string;
  readonly label: string;
  readonly sourceEntityTypeIds: readonly string[];
  readonly targetEntityTypeIds: readonly string[];
  readonly retired: boolean;
}

export interface WorkspaceDefinition {
  readonly id: WorkspaceId;
  readonly label: string;
  readonly description?: string;
  readonly builtIn: boolean;
  readonly retired: boolean;
  readonly enabledExperiences: readonly WorkspaceExperienceId[];
  readonly enabledEntityTypeIds: readonly string[];
  readonly collections?: readonly CollectionDefinition[];
  readonly template?: { readonly id: string; readonly version: number };
  readonly introduction?: string;
  readonly relationTypes: readonly WorkspaceRelationTypeDefinition[];
}
