import type { EntityStoryWriter } from '../application/plot-service';
import type { StoryPosition } from '../domain/story-placement';
import { writeStoryPlacement } from './story-placement-mapper';
import type { WorkspaceRegistry } from '../application/workspace-registry';
import type { RelationTypeRegistry } from '../application/relation-type-registry';
import { getFrontMatterInfo, normalizePath, parseYaml, TFile, TFolder, type App } from 'obsidian';
import type { EntityWriter, NewEntity } from '../application/create-entity';
import type { EntityRelationWriter, RelationWriteScope } from '../application/entity-relations';
import {
  validateNewRelation,
  validateRelation,
  type EntityRelation,
  type NewRelation,
} from '../domain/entity-relation';
import { isEntityType } from '../domain/entity-type';
import type { EntityTypeRegistry } from '../application/entity-type-registry';
import type { EntitySchemaValueWriter } from '../application/entity-schema-values';
import type { ResolvedSchemaField } from '../domain/property-schema';
import { writeSchemaValue } from './schema-value-mapper';
import { isUuid, isTimestamp } from '../shared/metadata-validation';
import { folderForEntity } from '../shared/entity-path';
import { addEntityRelation, removeEntityRelation, serializeRelation } from './relation-mapper';
import type { EntityPropertyWriter } from '../application/entity-properties';
import type { CustomProperty, NewProperty, PropertyValue } from '../domain/custom-property';
import type { Entity } from '../domain/entity';
import type { BrainstormSettings } from '../settings/settings';
import { notePath, sanitizeFilename } from '../shared/note-path';
import { EntityIndex } from './entity-index';
import { entityFromFrontmatter, writeEntityFrontmatter } from './frontmatter-mapper';
import { addCustomProperty, removeCustomProperty, updateCustomProperty } from './property-mapper';
import { isRecord } from '../shared/record';

export class ObsidianEntityRepository
  implements
    EntityWriter,
    EntityPropertyWriter,
    EntityRelationWriter,
    EntitySchemaValueWriter,
    EntityStoryWriter
{
  private active = true;
  private revisions = new Map<string, number>();
  private clock = 0;
  private metadataWrites = new Map<string, Promise<void>>();

  constructor(
    private app: App,
    private index: EntityIndex,
    private getSettings: () => BrainstormSettings,
    private registry: EntityTypeRegistry,
    private workspaces: WorkspaceRegistry,
    private relationTypes: RelationTypeRegistry,
    private reportConflict: (message: string) => void = () => undefined,
  ) {}

  dispose(): void {
    this.active = false;
    this.revisions.clear();
  }

  /** Runs only after layout-ready. Batches avoid starting a read for every file at once. */
  async rebuild(): Promise<void> {
    this.index.beginScan();
    const files = this.app.vault.getMarkdownFiles().sort((a, b) => a.path.localeCompare(b.path));
    for (let start = 0; this.active && start < files.length; start += 20) {
      await Promise.all(files.slice(start, start + 20).map((file) => this.syncFile(file)));
    }
    if (this.active) {
      this.index.markReady();
    }
  }

  async syncFile(file: TFile, requireRefresh = false): Promise<void> {
    const path = file.path;
    if (!this.active || file.extension.toLowerCase() !== 'md') {
      return;
    }
    const revision = ++this.clock;
    this.revisions.set(path, revision);
    try {
      const content = await this.app.vault.read(file);
      if (
        !this.active ||
        this.revisions.get(path) !== revision ||
        file.path !== path ||
        this.app.vault.getAbstractFileByPath(path) !== file
      ) {
        if (requireRefresh)
          throw new Error('The note changed during refresh. Review it before retrying.');
        return;
      }
      let frontmatter: unknown;
      try {
        const info = getFrontMatterInfo(content);
        frontmatter = info.exists ? parseYaml(info.frontmatter) : undefined;
      } catch (error) {
        if (requireRefresh) throw error;
        // An intermediate YAML edit can hide an identity without removing it.
        this.index.markUnavailable(path);
        return;
      }
      const entity = entityFromFrontmatter(frontmatter, path);
      const rawId = isRecord(frontmatter) ? frontmatter.bs_id : undefined;
      const id = isUuid(rawId) ? rawId.toLowerCase() : undefined;

      if (!id) {
        this.index.forgetPath(path);
        return;
      }

      const previousConflict = this.index.describeConflict(id);
      if (entity) {
        this.index.upsert(entity);
      } else {
        // Even an invalid entity can claim another note's UUID.
        this.index.markUnavailable(path, id);
      }
      const conflict = this.index.describeConflict(id);
      if (conflict && conflict !== previousConflict) this.reportConflict(conflict);
    } catch (error) {
      if (
        this.active &&
        this.revisions.get(path) === revision &&
        file.path === path &&
        this.app.vault.getAbstractFileByPath(path) === file
      ) {
        // Keep an already observed UUID claim even when its bytes are unreadable.
        this.index.markUnavailable(path);
        if (!requireRefresh) console.error(`Thought Craft: could not read ${path}.`, error);
      }
      if (requireRefresh) throw error;
    }
  }

  removePath(path: string): void {
    this.invalidate(path);
    this.index.removePath(path);
  }

  renamePath(oldPath: string, newPath: string): void {
    this.invalidate(oldPath);
    this.index.renamePath(oldPath, newPath);
    for (const file of this.app.vault.getMarkdownFiles()) {
      if (file.path === newPath || file.path.startsWith(`${newPath}/`)) {
        void this.syncFile(file);
      }
    }
  }

  async createEntity(input: NewEntity): Promise<Entity> {
    if (
      !isEntityType(input.type) ||
      !this.registry.get(input.type) ||
      this.registry.get(input.type)?.retired ||
      !isUuid(input.id) ||
      !isTimestamp(input.createdAt) ||
      !input.title.trim() ||
      !input.workspaceId.trim()
    ) {
      throw new Error(
        'A new entity needs valid identity, type, title, workspace and creation time.',
      );
    }
    this.validateCreation(input);
    const validatedRelations = input.relations;

    const folder = normalizePath(
      folderForEntity(
        input.type,
        this.getSettings().entitiesFolder,
        this.registry.get(input.type)?.folderName,
      ),
    );
    await this.ensureFolder(folder);
    const stem = sanitizeFilename(input.title);
    let file: TFile | undefined;
    for (let attempt = 0; attempt < 10_000; attempt++) {
      const path = normalizePath(notePath(folder, stem, attempt));
      if (this.app.vault.getAbstractFileByPath(path)) {
        continue;
      }
      try {
        // An empty frontmatter envelope prevents user text beginning with ---
        // from being interpreted as metadata. All fields are written by the API.
        file = await this.app.vault.create(path, `---\n---\n\n${input.content}\n`);
        break;
      } catch (error) {
        if (this.app.vault.getAbstractFileByPath(path)) {
          continue;
        }
        throw error;
      }
    }
    if (!file) {
      throw new Error('Could not find an available filename. Try a different first line.');
    }
    const entity: Entity = {
      id: input.id,
      type: input.type,
      title: file.basename,
      workspaceId: input.workspaceId,
      status: input.type === 'idea' ? 'inbox' : 'exploring',
      filePath: file.path,
      createdAt: input.createdAt,
      updatedAt: input.createdAt,
      properties: [],
      propertyIssues: [],
      relations: Object.freeze([...validatedRelations]),
      relationIssues: [],
      schemaValues: undefined,
    };
    try {
      await this.app.fileManager.processFrontMatter(
        file,
        (frontmatter: Record<string, unknown>) => {
          this.validateCreation(input);
          writeEntityFrontmatter(frontmatter, entity);
          if (entity.relations.length > 0) {
            frontmatter.bs_relations = entity.relations.map(serializeRelation);
          }
        },
      );
    } catch (error) {
      console.error('Thought Craft: frontmatter update failed.', error);
      throw new Error(
        `Your text is safe in ${file.path}, but its entity metadata could not be saved. Check the note before capturing again.`,
      );
    }
    // Supersede any reads of the temporary empty frontmatter. UI updates do not
    // wait for MetadataCache's asynchronous parse.
    this.invalidate(file.path);
    if (this.active && this.app.vault.getAbstractFileByPath(file.path) === file) {
      this.index.upsert({ ...entity, filePath: file.path, title: file.basename });
      // Reconcile any external edit that raced with the capture commit.
      void this.syncFile(file);
    }
    return entity;
  }

  setSchemaValue(
    entityId: string,
    expected: ResolvedSchemaField,
    value: PropertyValue | undefined,
  ): Promise<void> {
    return this.mutateMetadata(entityId, (frontmatter) => {
      const definition = this.registry.get(String(frontmatter.bs_type));
      const schema = definition?.properties.find(
        (property) => property.key === expected.schema.key,
      );
      if (!schema) {
        throw new Error('The property schema is unavailable.');
      }
      writeSchemaValue(frontmatter, expected, schema, value);
    });
  }

  addProperty(entityId: string, input: NewProperty): Promise<void> {
    return this.mutateMetadata(entityId, (frontmatter) => {
      addCustomProperty(frontmatter, input);
    });
  }

  updateProperty(entityId: string, property: CustomProperty, value: PropertyValue): Promise<void> {
    return this.mutateMetadata(entityId, (frontmatter) => {
      updateCustomProperty(frontmatter, property, value);
    });
  }

  removeProperty(entityId: string, property: CustomProperty): Promise<void> {
    return this.mutateMetadata(entityId, (frontmatter) => {
      removeCustomProperty(frontmatter, property);
    });
  }

  async refreshEntity(entityId: string): Promise<void> {
    const entity = this.index.requireEntity(entityId);
    const file = this.app.vault.getAbstractFileByPath(entity.filePath);
    if (!(file instanceof TFile)) {
      this.index.markUnavailable(entity.filePath);
      throw new Error('This entity note is no longer available.');
    }
    await this.syncFile(file, true);
  }

  addRelation(
    sourceEntityId: string,
    input: NewRelation,
    scope?: RelationWriteScope,
  ): Promise<void> {
    const relation: EntityRelation = {
      id: globalThis.crypto.randomUUID(),
      type: input.type,
      targetEntityId: input.targetEntityId.toLowerCase(),
      createdAt: new Date().toISOString(),
    };

    return this.mutateMetadata(
      sourceEntityId,
      (frontmatter) => {
        const source = entityFromFrontmatter(
          frontmatter,
          this.index.getById(sourceEntityId)?.filePath ?? 'Entity.md',
        );
        const conflict = this.index.describeConflict(relation.targetEntityId);
        if (conflict) throw new Error(conflict);
        const target = this.index.getById(relation.targetEntityId);
        if (
          !source ||
          !target ||
          !(this.app.vault.getAbstractFileByPath(target.filePath) instanceof TFile)
        ) {
          throw new Error('The target entity is no longer available.');
        }
        if (
          scope &&
          (source.workspaceId !== scope.workspaceId ||
            target.workspaceId !== scope.workspaceId ||
            source.type !== scope.sourceType ||
            target.type !== scope.targetType)
        ) {
          throw new Error(
            'The relation endpoints changed type or Workspace. Reopen them before linking.',
          );
        }
        this.relationTypes.validateNew(source, target, relation.type);
        addEntityRelation(frontmatter, sourceEntityId, relation);
      },
      true,
      async () => {
        // MetadataCache can lag behind a deletion or external edit. Read the actual
        // target inside the source queue, immediately before the source mutation.
        const conflict = this.index.describeConflict(relation.targetEntityId);
        if (conflict) throw new Error(conflict);
        const target = this.index.getById(relation.targetEntityId);
        const file = target ? this.app.vault.getAbstractFileByPath(target.filePath) : null;
        if (!(file instanceof TFile)) {
          if (target) this.index.markUnavailable(target.filePath);
          throw new Error('The target entity is no longer available.');
        }
        await this.syncFile(file, true);
      },
    );
  }

  removeRelation(sourceEntityId: string, relation: EntityRelation): Promise<void> {
    return this.mutateMetadata(sourceEntityId, (frontmatter) => {
      removeEntityRelation(frontmatter, relation);
    });
  }

  async renameEntity(entityId: string, title: string): Promise<void> {
    if (!title.trim()) throw new Error('Enter a name.');
    const entity = this.index.requireEntity(entityId);
    const file = this.app.vault.getAbstractFileByPath(entity.filePath);
    if (!(file instanceof TFile)) throw new Error('This note is no longer available.');
    const content = await this.app.vault.read(file);
    const info = getFrontMatterInfo(content);
    const current = entityFromFrontmatter(parseYaml(info.frontmatter), file.path);
    if (current?.id !== entityId)
      throw new Error('The note identity changed. Reopen it before renaming.');
    this.assertCurrentFile(entityId, file);
    const folder = file.parent?.path === '/' ? '' : (file.parent?.path ?? '');
    const path = normalizePath(`${folder ? folder + '/' : ''}${sanitizeFilename(title)}.md`);
    if (path !== file.path && this.app.vault.getAbstractFileByPath(path))
      throw new Error('A note with this name already exists.');
    if (path !== file.path) await this.app.fileManager.renameFile(file, path);
    await this.syncFile(file);
  }

  setStoryPlacement(
    entityId: string,
    expected: unknown,
    position: StoryPosition,
    workspaceId: string,
  ): Promise<void> {
    return this.mutateMetadata(
      entityId,
      (frontmatter) => {
        const type = frontmatter.bs_type;
        if (
          frontmatter.bs_workspace !== workspaceId ||
          !['scene', 'story-section'].includes(String(type))
        ) {
          throw new Error('The narrative entity changed type or Workspace.');
        }
        const workspace = this.workspaces.get(workspaceId);
        if (!workspace || workspace.retired || !workspace.enabledExperiences.includes('story')) {
          throw new Error('Story is unavailable in this Workspace.');
        }
        if (type === 'story-section' && (position.sectionId !== null || position.order === null)) {
          throw new Error('Story Sections need an order and cannot be nested.');
        }
        if (type === 'scene' && (position.sectionId === null) !== (position.order === null)) {
          throw new Error('A placed Scene needs a Section and an order.');
        }
        if (position.sectionId !== null) {
          const section = this.index.requireEntity(position.sectionId);
          if (
            section.type !== 'story-section' ||
            section.workspaceId !== workspaceId ||
            !(this.app.vault.getAbstractFileByPath(section.filePath) instanceof TFile)
          ) {
            throw new Error('Choose a Story Section in the same Workspace.');
          }
        }
        writeStoryPlacement(frontmatter, expected, position);
      },
      false,
    );
  }

  private mutateMetadata(
    entityId: string,
    mutate: (frontmatter: Record<string, unknown>) => void,
    updateTimestamp = true,
    prepare?: () => Promise<void>,
  ): Promise<void> {
    const previousWrite = this.metadataWrites.get(entityId) ?? Promise.resolve();
    const operation = previousWrite
      .catch(() => undefined)
      .then(async () => {
        if (!this.active) {
          throw new Error('Thought Craft is no longer active.');
        }

        const entity = this.index.requireEntity(entityId);
        const file = this.app.vault.getAbstractFileByPath(entity.filePath);

        if (!(file instanceof TFile)) {
          throw new Error('This note is no longer available.');
        }

        let writeFailure: unknown;
        let rejected = false;
        try {
          await prepare?.();
          await this.app.fileManager.processFrontMatter(
            file,
            (frontmatter: Record<string, unknown>) => {
              this.assertCurrentFile(entityId, file);
              const currentEntity = entityFromFrontmatter(frontmatter, file.path);

              if (currentEntity?.id !== entityId) {
                throw new Error(
                  'The note identity or metadata changed. Reopen the entity before editing this entity.',
                );
              }

              mutate(frontmatter);
              if (updateTimestamp) frontmatter.bs_updated = new Date().toISOString();
            },
          );
        } catch (failure) {
          rejected = true;
          writeFailure = failure;
        }
        try {
          // Refresh rejected edits too. A failed read must not turn an uncertain
          // persisted result into a successful UI acknowledgement.
          await this.syncFile(file, true);
        } catch (refreshFailure) {
          const reason = refreshFailure instanceof Error ? refreshFailure.message : 'Read failed.';
          const outcome = rejected
            ? `The operation failed: ${writeFailure instanceof Error ? writeFailure.message : 'Write rejected.'}`
            : 'Metadata may have been saved.';
          throw new Error(
            `${outcome} Could not refresh ${file.path}: ${reason} Reopen the note and review its current links before retrying.`,
          );
        }
        if (rejected) throw writeFailure;
      });

    this.metadataWrites.set(entityId, operation);

    const cleanUp = () => {
      if (this.metadataWrites.get(entityId) === operation) {
        this.metadataWrites.delete(entityId);
      }
    };

    void operation.then(cleanUp, cleanUp);
    return operation;
  }

  /** Use Obsidian's vault trash explicitly, even if permanent deletion is configured elsewhere. */
  trashEntity(entityId: string): Promise<void> {
    const previous = this.metadataWrites.get(entityId) ?? Promise.resolve();
    const operation = previous
      .catch(() => undefined)
      .then(async () => {
        if (!this.active) throw new Error('Thought Craft is no longer active.');
        const entity = this.index.requireEntity(entityId);
        const file = this.app.vault.getAbstractFileByPath(entity.filePath);
        if (!(file instanceof TFile)) throw new Error('This note is no longer available.');
        const content = await this.app.vault.read(file);
        const info = getFrontMatterInfo(content);
        const current = info.exists
          ? entityFromFrontmatter(parseYaml(info.frontmatter), file.path)
          : undefined;
        if (current?.id !== entityId)
          throw new Error('The note identity changed. Reopen it before moving it to trash.');
        this.assertCurrentFile(entityId, file);
        await this.app.vault.trash(file, false);
        this.removePath(file.path);
      });
    this.metadataWrites.set(entityId, operation);
    const cleanup = () => {
      if (this.metadataWrites.get(entityId) === operation) this.metadataWrites.delete(entityId);
    };
    void operation.then(cleanup, cleanup);
    return operation;
  }

  private assertCurrentFile(id: string, file: TFile): void {
    const current = this.index.requireEntity(id);
    if (
      current.filePath !== file.path ||
      this.app.vault.getAbstractFileByPath(file.path) !== file
    ) {
      throw new Error('The note identity changed. Reopen the entity before trying again.');
    }
  }

  private validateCreation(input: NewEntity): void {
    this.workspaces.validateCreation(input.workspaceId, input.type, this.registry);
    const validated: EntityRelation[] = [];
    for (const relation of input.relations) {
      validateRelation(relation);
      validateNewRelation(input.id, relation, validated);
      const target = this.index.requireEntity(relation.targetEntityId);
      this.relationTypes.validateNew(input, target, relation.type);
      validated.push(relation);
    }
  }

  private invalidate(path: string): void {
    this.revisions.set(path, ++this.clock);
    for (const key of this.revisions.keys()) {
      if (key.startsWith(`${path}/`)) {
        this.revisions.set(key, ++this.clock);
      }
    }
  }

  private async ensureFolder(path: string): Promise<void> {
    let current = '';
    for (const part of path.split('/')) {
      current = normalizePath(current ? `${current}/${part}` : part);
      const existing = this.app.vault.getAbstractFileByPath(current);
      if (existing instanceof TFolder) {
        continue;
      }
      if (existing) {
        throw new Error(
          `A file blocks the entity folder at ${current}. Choose another folder in settings.`,
        );
      }
      try {
        await this.app.vault.createFolder(current);
      } catch (error) {
        if (!(this.app.vault.getAbstractFileByPath(current) instanceof TFolder)) {
          throw error;
        }
      }
    }
  }
}
