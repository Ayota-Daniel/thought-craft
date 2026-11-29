/* SPDX-License-Identifier: MPL-2.0 */

import { isEntityType, type EntityTypeDefinition } from '../domain/entity-type';
import type { TemplateDefinition, TemplateType } from '../domain/template';
import type { WorkspaceDefinition } from '../domain/workspace';
import { nativeType, markdownKeyIsAllowed } from '../infrastructure/data-model-v2/properties';
import { isDeepStrictEqual } from '../infrastructure/data-model-v2/equality';
import { type EntityTypeRegistry, validateDefinition } from './entity-type-registry';
import { type WorkspaceRegistry, validateWorkspace } from './workspace-registry';
import {
  builtinType,
  propertyBinding,
  templateFolder,
  validateTemplate,
} from './template-validation';
import { STORY_RECOMMENDED_TYPES } from './story-query';

export type TypeChoice =
  | { mode: 'reuse' }
  | {
      mode: 'create';
      id?: string;
      folderName?: string;
      bindings?: Readonly<Record<string, string>>;
    };

export interface InstallationRequest {
  template: TemplateDefinition;
  id: string;
  label: string;
  choices: ReadonlyMap<string, TypeChoice>;
}

export interface InstallationPlan {
  readonly workspace: WorkspaceDefinition;
  readonly additions: readonly EntityTypeDefinition[];
  readonly reused: readonly EntityTypeDefinition[];
}

export interface KnownNoteConfiguration {
  readonly type: string;
  readonly workspaceId: string;
}

function sameDefinition(first: EntityTypeDefinition, second: EntityTypeDefinition): boolean {
  return (
    first.folderName === second.folderName &&
    isDeepStrictEqual(
      JSON.parse(JSON.stringify(first.properties)),
      JSON.parse(JSON.stringify(second.properties)),
    )
  );
}

function collisionPath(path: string): string {
  return path.normalize('NFC').toLowerCase();
}

function newDefinition(
  source: Exclude<TemplateType, { useBuiltin: true }>,
  choice: Extract<TypeChoice, { mode: 'create' }> | undefined,
): EntityTypeDefinition {
  const id = choice?.id ?? source.id;
  const folderName = templateFolder(choice?.folderName ?? source.folderName);
  const keys = new Set<string>();
  const properties = source.properties.map((property) => {
    const override =
      choice?.bindings && Object.prototype.hasOwnProperty.call(choice.bindings, property.key)
        ? choice.bindings[property.key]
        : undefined;
    const binding = override ?? propertyBinding(property);
    if (!markdownKeyIsAllowed(binding) || keys.has(binding))
      throw new Error(`${id}: invalid or duplicate Markdown key ${binding}.`);
    keys.add(binding);
    return override === undefined ? property : { ...property, markdownKey: override };
  });
  const type = { ...source, id, folderName, properties, builtIn: builtinType(id), retired: false };
  validateDefinition(type);
  return type;
}

export class TemplateInstallation {
  constructor(
    private types: EntityTypeRegistry,
    private workspaces: WorkspaceRegistry,
    private persist: (
      types: readonly EntityTypeDefinition[],
      workspaces: readonly WorkspaceDefinition[],
    ) => Promise<void>,
    private knownNotes: () => Iterable<KnownNoteConfiguration> = () => [],
  ) {
    if (types.writes !== workspaces.writes)
      throw new Error('Template installation needs a shared write queue.');
  }

  preview(request: InstallationRequest): InstallationPlan & { confirm: () => Promise<void> } {
    // Detach the preview from catalogue updates and editable controls.
    const intent: InstallationRequest = {
      template: validateTemplate(JSON.parse(JSON.stringify(request.template))),
      label: request.label,
      id: request.id,
      choices: new Map(
        [...request.choices].map(([key, value]) => [
          key,
          JSON.parse(JSON.stringify(value)) as TypeChoice,
        ]),
      ),
    };
    const previousTypes = this.types.getAll();
    const previousWorkspaces = this.workspaces.getAll();
    const approved = this.plan(intent);
    // Expose a copy so modifying a presentation object cannot change the approved intent.
    const display = JSON.parse(JSON.stringify(approved)) as InstallationPlan;
    return {
      ...display,
      confirm: () =>
        this.types.writes.run(async () => {
          if (
            !isDeepStrictEqual(previousTypes, this.types.getAll()) ||
            !isDeepStrictEqual(previousWorkspaces, this.workspaces.getAll())
          ) {
            throw new Error(
              'Configuration changed. Review a new preview before creating the Workspace.',
            );
          }
          const current = this.plan(intent);
          await this.persist(
            [...previousTypes, ...current.additions],
            [...previousWorkspaces, current.workspace],
          );
          const publishTypes = this.types.acceptConfirmed(current.additions);
          const publishWorkspace = this.workspaces.acceptConfirmed(current.workspace);
          publishWorkspace();
          if (current.additions.length) publishTypes();
        }),
    };
  }

  private plan({ template, id, label, choices }: InstallationRequest): InstallationPlan {
    if (this.types.issues.length || this.workspaces.issues.length)
      throw new Error('Review unreadable definitions before installing a template.');
    if (this.workspaces.get(id)) throw new Error(`Workspace ID ${id} is already in use.`);
    const occupiedTypes = new Set<string>();
    for (const note of this.knownNotes()) {
      if (note.workspaceId === id)
        throw new Error(`Workspace ID ${id} is already referenced by a note.`);
      occupiedTypes.add(note.type);
    }
    const protectedIds = new Set<string>(['idea']);
    if (template.capabilities.includes('story')) {
      for (const type of STORY_RECOMMENDED_TYPES) protectedIds.add(type.id);
    }
    const additions: EntityTypeDefinition[] = [];
    const reused: EntityTypeDefinition[] = [];
    const mapping = new Map<string, string>();
    for (const source of template.types) {
      const choice = choices.get(source.id);
      const existing = this.types.get(source.id);
      if ('useBuiltin' in source || choice?.mode === 'reuse') {
        if (
          !existing ||
          existing.retired ||
          (!('useBuiltin' in source) && !sameDefinition(existing, newDefinition(source, undefined)))
        ) {
          throw new Error(`${source.id}: the existing definition cannot be reused.`);
        }
        reused.push(existing);
        mapping.set(source.id, existing.id);
        continue;
      }
      if (existing && choice?.mode !== 'create')
        throw new Error(
          `${source.id} already exists. Choose explicit reuse or an independent variant.`,
        );
      const next = newDefinition(source, choice);
      if (protectedIds.has(source.id) && next.id !== source.id)
        throw new Error(`${source.id} is reserved by capture or Story and cannot be remapped.`);
      if (
        !isEntityType(next.id) ||
        next.id.length > 72 ||
        builtinType(next.id) ||
        this.types.get(next.id) ||
        occupiedTypes.has(next.id) ||
        additions.some((type) => type.id === next.id)
      )
        throw new Error(`New type ID ${next.id} is reserved or already in use.`);
      this.verifyBindings(next, [...this.types.getAll(), ...additions]);
      additions.push(next);
      mapping.set(source.id, next.id);
    }
    const remap = (typeId: string) => mapping.get(typeId)!;
    const workspace: WorkspaceDefinition = {
      id,
      label: label.trim(),
      description: template.description,
      builtIn: false,
      retired: false,
      enabledEntityTypeIds: [...mapping.values()],
      enabledExperiences: template.capabilities,
      relationTypes: template.relations.map((relation) => ({
        ...relation,
        sourceEntityTypeIds: relation.sourceEntityTypeIds.map(remap),
        targetEntityTypeIds: relation.targetEntityTypeIds.map(remap),
      })),
      collections: template.collections.map((collection) => ({
        ...collection,
        typeId: remap(collection.typeId),
      })),
      template: { id: template.id, version: template.version },
      ...(template.introduction !== undefined && { introduction: template.introduction }),
    };
    validateWorkspace(workspace);
    return { workspace, additions, reused };
  }

  private verifyBindings(
    next: EntityTypeDefinition,
    existing: readonly EntityTypeDefinition[],
  ): void {
    for (const type of existing) {
      if (collisionPath(type.folderName) === collisionPath(next.folderName)) {
        throw new Error(`${next.id}: folder ${next.folderName} is already assigned to ${type.id}.`);
      }
      for (const property of next.properties) {
        const binding = propertyBinding(property);
        const conflict = type.properties.find(
          (field) =>
            propertyBinding(field) === binding &&
            nativeType(field.type) !== nativeType(property.type),
        );
        if (conflict)
          throw new Error(`${next.id}: Markdown key ${binding} has another type in ${type.id}.`);
      }
    }
  }
}
