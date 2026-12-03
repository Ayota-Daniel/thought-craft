/* SPDX-License-Identifier: MPL-2.0 */

import { BUILD_EDITION } from './build-edition';
import { MODAL_NOT_SHOWN, openModal } from './ui/shared/open-modal';
import { RegistryWrites } from './application/registry-writes';
import { TemplateInstallation } from './application/template-installation';
import { TemplateCatalog } from './infrastructure/template-catalog';
import { TemplateManagerModal } from './ui/templates/template-manager';
import { CollectionsView, COLLECTIONS_VIEW_TYPE } from './ui/collections/collections-view';
import type { WorkspaceDefinition } from './domain/workspace';
import { PlotService } from './application/plot-service';
import { projectPlot } from './application/plot-query';
import { PlotDialog } from './ui/plot/plot-dialog';
import { StoryView, STORY_VIEW_TYPE } from './ui/story/story-view';
import { EntityCreateDialog } from './ui/shared/entity-create-dialog';
import {
  STORY_COLLECTIONS,
  storyEnabled,
  type StoryOrigin,
  type StorySection,
  type StoryType,
} from './application/story-query';
import { TrashEntitiesModal } from './ui/inbox/trash-entities-modal';
import { ThoughtcraftGuide } from './ui/guide/guide-modal';
import { prepareBrainstormContext } from './application/contextual-brainstorm';
import { WorkspaceBoardStore } from './application/workspace-board-store';
import { nextBoardPosition } from './domain/board';
import { BrainstormView, BRAINSTORM_VIEW_TYPE } from './ui/brainstorm/brainstorm-view';
import { WorkspaceRegistry } from './application/workspace-registry';
import { RelationTypeRegistry } from './application/relation-type-registry';
import { migrateWorkspaces } from './settings/workspace-migration';
import { WorkspaceManagerModal } from './ui/workspaces/workspace-manager-modal';
import type { EntityTypeDefinition } from './domain/entity-type';
import { EntityTypeRegistry } from './application/entity-type-registry';
import { TypeManagerModal } from './ui/types/type-manager-modal';
import { isRecord } from './shared/record';
import { Notice, Plugin, TFile } from 'obsidian';
import { captureIdea } from './application/capture-idea';
import { openEntity } from './application/open-entity';
import { EntityIndex } from './infrastructure/entity-index';
import { ObsidianEntityRepository } from './infrastructure/obsidian-entity-repository';
import { type BrainstormSettings, DEFAULT_SETTINGS, settingsFromData } from './settings/settings';
import { ThoughtCraftSettingsTab } from './settings/settings-tab';
import { QuickCaptureModal } from './ui/capture/quick-capture-modal';
import { InboxView, INBOX_VIEW_TYPE } from './ui/inbox/inbox-view';
import { FocusView, FOCUS_VIEW_TYPE } from './ui/focus/focus-view';
import { createEntity, createFrom } from './application/create-entity';

import { MigrationPreviewModal } from './ui/migration-preview-modal';
import { readFixtureMode, readVaultPreview } from './infrastructure/data-model-v2/obsidian-preview';
import { isDeepStrictEqual } from './infrastructure/data-model-v2/equality';
import {
  ConfigurationStore,
  loadConfiguration,
  type ConfigIO,
} from './infrastructure/portable-config/persistence';
import {
  allowPortablePilot,
  obsidianConfigurationIO,
} from './infrastructure/portable-config/obsidian';
import { PortableConfigurationModal } from './ui/portable-configuration-modal';

export default class ThoughtCraftPlugin extends Plugin {
  settings: BrainstormSettings = { ...DEFAULT_SETTINGS };
  /** Which pilot features this binary enables; read by the packaging and install scripts. */
  readonly buildEdition = BUILD_EDITION;
  readonly entityIndex = new EntityIndex();
  registry!: EntityTypeRegistry;
  workspaces!: WorkspaceRegistry;
  relationTypes!: RelationTypeRegistry;
  boards!: WorkspaceBoardStore;
  plot!: PlotService;
  private plotDialog: PlotDialog | null = null;
  private templates!: TemplateCatalog;
  private templateInstallation!: TemplateInstallation;
  private templateManager?: TemplateManagerModal;
  private workspaceManager: WorkspaceManagerModal | null = null;
  private configuration?: ConfigurationStore;
  private portableDialog?: PortableConfigurationModal;
  private typeManager: TypeManagerModal | null = null;
  private repository!: ObsidianEntityRepository;
  private disposed = false;
  private storyDialog: EntityCreateDialog | null = null;
  private storyTrash: TrashEntitiesModal | null = null;
  private captureModal: QuickCaptureModal | null = null;

  async onload(): Promise<void> {
    const vault = this.app.vault;
    const technicalPath = `${this.manifest.dir ?? `${vault.configDir}/plugins/${this.manifest.id}`}/data.json`;
    const io = obsidianConfigurationIO(vault, technicalPath);
    let data: Record<string, unknown>;
    try {
      const portablePilot = await allowPortablePilot(vault);
      if (portablePilot) this.registerPortableCommands(io, technicalPath);
      const loaded = await loadConfiguration(io, technicalPath, portablePilot);
      this.configuration = new ConfigurationStore(io, technicalPath, loaded);
      data = loaded.data;
    } catch (error) {
      new Notice(`Thoughtcraft configuration is unavailable. ${String(error)}`, 0);
      return;
    }
    this.settings = settingsFromData(data);
    const rawTypes = isRecord(data) ? data.entityTypes : undefined;
    const registryWrites = new RegistryWrites();
    this.registry = new EntityTypeRegistry(
      rawTypes,
      (types) => this.persistTypes(types),
      registryWrites,
    );
    if (this.registry.issues.length) {
      new Notice(
        'Some entity type definitions could not be read. Their configuration is preserved.',
      );
    }
    const migrated = migrateWorkspaces(
      data,
      this.registry.getActive().map((type) => type.id),
    );
    this.workspaces = new WorkspaceRegistry(
      migrated.workspaces,
      migrated.activeWorkspaceId,
      this.registry.getActive().map((type) => type.id),
      (configuration) => {
        const workspaces = [...configuration.workspaces, ...this.workspaces.unreadableDefinitions];
        if (!this.configuration?.portable) {
          return this.saveConfiguration({
            workspaces,
            activeWorkspaceId: configuration.activeWorkspaceId,
          });
        }
        if (!isDeepStrictEqual(configuration.workspaces, this.workspaces.getAll())) {
          // If the active Workspace is retired, the registry falls back locally.
          // The old technical choice remains harmless and falls back on reload too.
          return this.saveConfiguration({ workspaces });
        }
        return this.saveConfiguration({ activeWorkspaceId: configuration.activeWorkspaceId });
      },
      registryWrites,
    );
    this.templates = new TemplateCatalog(
      io,
      () => vault.getFiles().map(({ path }) => path),
      async (path) => {
        const file = vault.getAbstractFileByPath(path);
        if (!(file instanceof TFile)) throw new Error('The template file no longer exists.');
        // Respects the user's trash preference (system or vault .trash).
        await this.app.fileManager.trashFile(file);
      },
    );
    this.templateInstallation = new TemplateInstallation(
      this.registry,
      this.workspaces,
      (types, workspaces) => this.saveConfiguration({ entityTypes: types, workspaces }),
      () => {
        if (!this.entityIndex.canResolveLinks())
          throw new Error(
            'Wait for indexing and resolve unreadable notes before installing a template.',
          );
        return this.entityIndex.configurationReferences();
      },
    );
    this.relationTypes = new RelationTypeRegistry(this.workspaces, this.registry);
    this.boards = new WorkspaceBoardStore(
      isRecord(data) ? data.boards : undefined,
      this.workspaces,
      this.entityIndex,
      (boards) => this.saveConfiguration({ boards: [...boards, ...this.boards.unreadableBoards] }),
    );
    this.register(() => this.boards.dispose());
    this.register(
      this.entityIndex.subscribe(() => {
        void this.boards.cleanupDeletedEntities().catch((error: unknown) => {
          if (!this.disposed) {
            console.error('Thought Craft: board cleanup failed.', error);
            new Notice('The board layout could not be cleaned up. Missing entities remain hidden.');
          }
        });
      }),
    );
    if (this.boards.issues.length) {
      new Notice('Some board layouts could not be read. Their configuration is preserved.');
    }
    if (this.workspaces.issues.length) {
      new Notice('Some workspace definitions could not be read. Their configuration is preserved.');
    }
    if (!this.configuration.portable) {
      const ideaFolderName = this.settings.entitiesFolder.split('/').pop() ?? 'Ideas';
      if (this.registry.get('idea')?.folderName !== ideaFolderName) {
        await this.registry.updateType('idea', { folderName: ideaFolderName });
      }
      await this.saveConfiguration({
        ...this.settings,
        ...(data.boards !== undefined
          ? { boards: [...this.boards.getSavedBoards(), ...this.boards.unreadableBoards] }
          : {}),
        workspaces: [...this.workspaces.getAll(), ...this.workspaces.unreadableDefinitions],
        activeWorkspaceId: this.workspaces.getActive().id,
        entityTypes: [...this.registry.getAll(), ...this.registry.unreadableDefinitions],
      });
    }
    const pilot = await readFixtureMode(this.app.vault).catch((error: unknown) => {
      new Notice(error instanceof Error ? error.message : 'Invalid V2 fixture mode.');
      return undefined;
    });
    this.repository = new ObsidianEntityRepository(
      this.app,
      this.entityIndex,
      () => this.settings,
      this.registry,
      this.workspaces,
      this.relationTypes,
      (message) => new Notice(message, 12000),
      pilot,
      () => this.configuration!.assertNoteWritesAllowed(),
    );
    this.register(() => this.repository.dispose());
    this.plot = new PlotService(this.entityIndex, this.repository, this.workspaces, this.registry);
    this.registerView(INBOX_VIEW_TYPE, (leaf) => {
      const view = new InboxView(
        leaf,
        this.entityIndex,
        this.workspaces,
        this.registry,
        () => this.openWorkspaceManager(),
        () => this.openCapture(),
        () => {
          void this.showBrainstorm();
        },
        (id) => {
          void this.openEntityFocus(id);
        },
        this.boards,
        this.repository,
        () => {
          void this.showStory();
        },
        () => void this.showCollections(),
      );
      this.register(() => view.dispose());
      return view;
    });
    this.registerView(FOCUS_VIEW_TYPE, (leaf) => {
      const view = new FocusView(
        leaf,
        this.entityIndex,
        this.repository,
        () => {
          void this.showInbox();
        },
        (entityId) => {
          void this.openMarkdownNote(entityId);
        },
        (entityId) => {
          void this.openEntityFocus(entityId, view.getNavigationOrigin());
        },
        async (sourceEntityId, input) => {
          const created = await createFrom(
            sourceEntityId,
            input,
            this.entityIndex,
            this.repository,
            this.registry,
            this.workspaces,
          );
          await this.openEntityFocus(created.id, view.getNavigationOrigin());
        },
        this.registry,
        (typeId) => this.openTypeManager(typeId),
        this.workspaces,
        this.relationTypes,
        this.boards,
        (id) => {
          void this.openInBrainstorm(id);
        },
        (id) => {
          void this.brainstormAround(id);
        },
      );
      this.register(() => view.disposeFocus());
      return view;
    });
    this.registerView(BRAINSTORM_VIEW_TYPE, (leaf) => {
      const view = new BrainstormView(
        leaf,
        {
          index: this.entityIndex,
          types: this.registry,
          workspaces: this.workspaces,
          relations: this.relationTypes,
          boards: this.boards,
          writer: this.repository,
        },
        {
          openFocus: (id) => {
            void this.openEntityFocus(id);
          },
          showStory: () => {
            void this.showStory();
          },
          showCollections: () => void this.showCollections(),
          showInbox: () => {
            void this.showInbox();
          },
          manageWorkspaces: () => this.openWorkspaceManager(),
          capture: () => this.openCapture(),
        },
      );
      this.register(() => view.disposeBoard());
      return view;
    });
    this.registerView(STORY_VIEW_TYPE, (leaf) => {
      const view = new StoryView(
        leaf,
        {
          index: this.entityIndex,
          types: this.registry,
          workspaces: this.workspaces,
          relations: this.relationTypes,
          boards: this.boards,
          writer: this.repository,
        },
        {
          inbox: () => {
            void this.showInbox();
          },
          brainstorm: () => {
            void this.showBrainstorm();
          },
          manageWorkspaces: () => this.openWorkspaceManager(),
          capture: () => this.openCapture(),
          collections: () => void this.showCollections(),
          manageTypes: (id) => this.openTypeManager(id),
          open: (id, origin) => {
            void this.openEntityFocus(id, origin);
          },
          write: (id) => {
            void this.openMarkdownNote(id);
          },
          create: (type, origin) => this.openStoryCreation(type, origin),
          add: (id) => {
            const entity = this.entityIndex.getById(id);
            if (!entity) return;
            void this.boards.addEntities(entity.workspaceId, [id]).catch((error: unknown) => {
              new Notice(error instanceof Error ? error.message : 'Could not add to Brainstorm.');
            });
          },
          trash: (id) => this.trashStoryEntity(id),
          modifiedAt: (entity) => {
            const file = this.app.vault.getAbstractFileByPath(entity.filePath);
            return file instanceof TFile ? file.stat.mtime : undefined;
          },
          guide: () => new ThoughtcraftGuide(this.app, 'Story').open(),
          plotGuide: () => new ThoughtcraftGuide(this.app, 'Plot').open(),
          threadGuide: () => new ThoughtcraftGuide(this.app, 'Plot Threads').open(),
          createPlot: (type, origin, sectionId) => this.openStoryCreation(type, origin, sectionId),
          renameSection: (id) => this.openPlotDialog(id, false),
          chooseSection: (id) => this.openPlotDialog(id, true),
        },
        this.plot,
      );
      this.register(() => view.disposeStory());
      return view;
    });
    this.registerView(COLLECTIONS_VIEW_TYPE, (leaf) => {
      const view = new CollectionsView(
        leaf,
        {
          index: this.entityIndex,
          types: this.registry,
          workspaces: this.workspaces,
          relations: this.relationTypes,
          boards: this.boards,
          writer: this.repository,
        },
        {
          inbox: () => void this.showInbox(),
          brainstorm: () => void this.showBrainstorm(),
          story: () => void this.showStory(),
          collections: () => undefined,
          manageWorkspaces: () => this.openWorkspaceManager(),
          manageTypes: (id) => this.openTypeManager(id),
          capture: () => this.openCapture(),
          create: (workspaceId, collectionId) =>
            this.openCollectionCreation(workspaceId, collectionId),
          open: (id) => void this.openEntityFocus(id),
          add: (id) => void this.openInBrainstorm(id),
          trash: (id) => this.trashStoryEntity(id),
        },
      );
      this.register(() => view.disposeCollections());
      return view;
    });
    this.addCommand({
      id: 'manage-templates',
      name: 'Manage workspace templates',
      callback: () => this.openTemplates(),
    });
    this.addCommand({
      id: 'open-collections',
      name: 'Open collections',
      checkCallback: (checking) => {
        const available = Boolean(this.workspaces.getActive().collections?.length);
        if (available && !checking) void this.showCollections();
        return available;
      },
    });
    this.addCommand({
      id: 'open-story',
      name: 'Open Story',
      checkCallback: (checking) => {
        const enabled = storyEnabled(this.workspaces.getActive());
        if (enabled && !checking) void this.showStory();
        return enabled;
      },
    });
    this.addCommand({
      id: 'create-scene',
      name: 'Create Scene',
      checkCallback: (checking) => {
        const workspace = this.workspaces.getActive();
        const enabled =
          storyEnabled(workspace) &&
          this.workspaces
            .getAvailableEntityTypes(workspace.id, this.registry)
            .some((type) => type.id === 'scene');
        if (enabled && !checking) {
          this.openStoryCreation('scene', { workspaceId: workspace.id, section: 'scene' });
        }
        return enabled;
      },
    });
    this.addCommand({
      id: 'open-guide',
      name: 'Open Thoughtcraft Guide',
      callback: () => new ThoughtcraftGuide(this.app).open(),
    });
    this.addCommand({
      id: 'open-brainstorm',
      name: 'Open brainstorm',
      callback: () => {
        void this.showBrainstorm();
      },
    });
    this.addCommand({
      id: 'manage-workspaces',
      name: 'Manage workspaces',
      callback: () => this.openWorkspaceManager(),
    });
    this.addCommand({
      id: 'manage-entity-types',
      name: 'Manage entity types',
      callback: () => this.openTypeManager(),
    });
    this.addCommand({
      id: 'capture-idea',
      name: 'Capture idea',
      callback: () => this.openCapture(),
    });
    this.addCommand({
      id: 'open-inbox',
      name: 'Open inbox',
      callback: () => {
        void this.showInbox();
      },
    });
    this.addCommand({
      id: 'report-conflicting-note-ids',
      name: 'Show conflicting note IDs',
      callback: () => {
        const conflicts = this.entityIndex.describeConflicts();
        new Notice(
          conflicts.join('\n\n') || 'No conflicting note IDs found.',
          conflicts.length ? 0 : 4000,
        );
      },
    });
    this.addCommand({
      id: 'preview-data-model-v2',
      name: 'Preview Data Model V2 migration',
      callback: () => {
        if (this.configuration?.portable) {
          new Notice(
            'V2 note migration requires its own legacy pilot snapshot. Portable configuration does not convert notes.',
          );
          return;
        }
        new MigrationPreviewModal(this.app, () =>
          readVaultPreview(this.app.vault, this.manifest.id, pilot, this.manifest.dir),
        ).open();
      },
    });
    this.addRibbonIcon('inbox', 'Thoughtcraft inbox', () => {
      void this.showInbox();
    });
    this.addSettingTab(new ThoughtCraftSettingsTab(this.app, this));

    this.app.workspace.onLayoutReady(() => {
      if (this.disposed) {
        return;
      }
      // Registration after layout-ready ignores create events for existing files
      // during vault initialization. The initial scan handles those files once.
      this.registerEvent(
        this.app.vault.on('create', (file) => {
          if (file instanceof TFile) {
            void this.repository.syncFile(file);
          }
        }),
      );
      this.registerEvent(
        this.app.vault.on('modify', (file) => {
          if (file instanceof TFile) {
            void this.repository.syncFile(file);
          }
        }),
      );
      this.registerEvent(
        this.app.vault.on('delete', (file) =>
          this.repository.removePath(file.path, !(file instanceof TFile)),
        ),
      );
      this.registerEvent(
        this.app.vault.on('rename', (file, oldPath) =>
          this.repository.renamePath(oldPath, file.path),
        ),
      );
      void this.repository.rebuild().catch((error: unknown) => {
        console.error('Thought Craft: index rebuild failed.', error);
        new Notice(
          'Thought Craft could not finish reading the vault. Re-enable the plugin to retry.',
        );
      });
    });
  }

  onunload(): void {
    this.disposed = true;
    this.plotDialog?.close();
    this.storyDialog?.close();
    this.storyTrash?.close();
    this.captureModal?.close();
    this.typeManager?.close();
    this.workspaceManager?.close();
    this.templateManager?.close();
    this.portableDialog?.close();
  }

  async updateSettings(settings: BrainstormSettings): Promise<void> {
    if (this.configuration?.portable) {
      const folderName = settings.entitiesFolder.split('/').pop() ?? 'Ideas';
      await this.registry.updateType('idea', { folderName }, (types) =>
        this.persistTypes(types, settings.entitiesFolder),
      );
      return;
    }
    await this.saveConfiguration(settings);
    const folderName = this.settings.entitiesFolder.split('/').pop() ?? 'Ideas';
    if (this.registry.get('idea')?.folderName !== folderName) {
      await this.registry.updateType('idea', { folderName });
    }
  }

  openWorkspaceManager(): void {
    if (this.workspaceManager) {
      return;
    }
    this.workspaceManager = new WorkspaceManagerModal(
      this.app,
      this.workspaces,
      this.registry,
      () => {
        this.workspaceManager = null;
      },
      (workspace) => this.openTemplates(workspace),
    );
    if (!openModal(this.workspaceManager)) {
      this.workspaceManager = null;
      new Notice(MODAL_NOT_SHOWN);
    }
  }

  private openTemplates(workspace = this.workspaces.getActive()): void {
    if (this.templateManager) return;
    this.workspaceManager?.close();
    this.templateManager = new TemplateManagerModal(
      this.app,
      {
        catalogue: this.templates,
        installation: this.templateInstallation,
        types: this.registry,
        workspaces: this.workspaces,
        workspace,
        openWorkspace: (id) => this.openCreatedWorkspace(id),
      },
      () => {
        this.templateManager = undefined;
      },
    );
    if (!openModal(this.templateManager)) {
      this.templateManager = undefined;
      new Notice(MODAL_NOT_SHOWN);
    }
  }

  /**
   * Selects a Workspace created from a template and shows its main view. Selection is a
   * separate write from the installation, so a failure here leaves the Workspace created.
   */
  private async openCreatedWorkspace(id: string): Promise<void> {
    await this.workspaces.setActive(id);
    this.templateManager?.close();
    const workspace = this.workspaces.get(id);
    if (workspace?.collections?.length) {
      await this.showCollections();
    } else if (workspace?.enabledExperiences.includes('story')) {
      await this.showStory();
    } else {
      await this.showInbox();
    }
  }

  private async showCollections(): Promise<void> {
    try {
      const leaf =
        this.app.workspace.getLeavesOfType(COLLECTIONS_VIEW_TYPE)[0] ??
        this.app.workspace.getLeaf('tab');
      if (leaf.view.getViewType() !== COLLECTIONS_VIEW_TYPE)
        await leaf.setViewState({ type: COLLECTIONS_VIEW_TYPE, active: true });
      await this.app.workspace.revealLeaf(leaf);
    } catch (error) {
      new Notice(error instanceof Error ? error.message : 'Could not open collections.');
    }
  }

  private openCollectionCreation(workspaceId: string, collectionId: string): void {
    if (this.storyDialog) return;
    const workspace: WorkspaceDefinition | undefined = this.workspaces.get(workspaceId);
    const collection = workspace?.collections?.find(({ id }) => id === collectionId);
    if (!workspace || !collection) return;
    this.storyDialog = new EntityCreateDialog(
      this.app,
      collection.typeId,
      this.registry.label(collection.typeId),
      workspace.label,
      async (input) => {
        const current = this.workspaces
          .get(workspaceId)
          ?.collections?.find(({ id }) => id === collectionId);
        if (current?.typeId !== collection.typeId) throw new Error('This collection has changed.');
        await createEntity(input, workspaceId, this.repository, this.registry, this.workspaces);
      },
      () => {
        this.storyDialog = null;
      },
      false,
    );
    if (!openModal(this.storyDialog)) {
      this.storyDialog = null;
      new Notice(MODAL_NOT_SHOWN);
    }
  }

  openTypeManager(typeId?: string): void {
    if (this.typeManager) {
      return;
    }
    this.typeManager = new TypeManagerModal(
      this.app,
      this.registry,
      this.workspaces,
      typeId,
      () => {
        this.typeManager = null;
      },
    );
    if (!openModal(this.typeManager)) {
      this.typeManager = null;
      new Notice(MODAL_NOT_SHOWN);
    }
  }

  private async persistTypes(
    types: readonly EntityTypeDefinition[],
    captureFolder?: string,
  ): Promise<void> {
    const idea = types.find((type) => type.id === 'idea');
    const ideaFolderChanged = idea?.folderName !== this.registry.get('idea')?.folderName;
    await this.saveConfiguration((existing) => {
      const changes: Record<string, unknown> = {
        entityTypes: [...types, ...this.registry.unreadableDefinitions],
      };
      if (captureFolder !== undefined) changes.entitiesFolder = captureFolder;
      else if (idea && ideaFolderChanged) {
        const parts = settingsFromData(existing).entitiesFolder.split('/');
        parts.pop();
        parts.push(idea.folderName);
        changes.entitiesFolder = parts.join('/');
      }
      return changes;
    });
  }

  private async saveConfiguration(
    changes:
      | Record<string, unknown>
      | BrainstormSettings
      | ((existing: Record<string, unknown>) => Record<string, unknown>),
  ): Promise<void> {
    const data = await this.configuration!.save(
      typeof changes === 'function' ? changes : { ...changes },
    );
    this.settings = settingsFromData(data);
  }

  private registerPortableCommands(io: ConfigIO, technicalPath: string): void {
    const commands = [
      { mode: 'migrate', name: 'Prepare or resume portable configuration migration' },
      { mode: 'select', name: 'Select or relocate a portable project' },
      { mode: 'restore', name: 'Restore the original portable migration configuration' },
    ] as const;
    for (const { mode, name } of commands) {
      this.addCommand({
        id: `portable-configuration-${mode}`,
        name,
        callback: () => {
          this.portableDialog?.close();
          this.portableDialog = new PortableConfigurationModal(
            this.app,
            mode,
            io,
            technicalPath,
            (work) => (this.configuration ? this.configuration.transition(work) : work()),
          );
          if (!openModal(this.portableDialog)) {
            this.portableDialog = undefined;
            new Notice(MODAL_NOT_SHOWN);
          }
        },
      });
    }
  }

  private openCapture(): void {
    if (this.disposed || this.captureModal) {
      return;
    }
    const workspace = this.workspaces.getActive();
    this.captureModal = new QuickCaptureModal(
      this.app,
      workspace.label,
      async (content) => {
        await captureIdea(content, workspace.id, this.repository);
        new Notice('Idea captured.');
        void this.showInbox();
      },
      () => {
        this.captureModal = null;
      },
    );
    if (!openModal(this.captureModal)) {
      this.captureModal = null;
      new Notice(MODAL_NOT_SHOWN);
    }
  }

  private async brainstormAround(entityId: string): Promise<void> {
    try {
      await prepareBrainstormContext(entityId, {
        index: this.entityIndex,
        boards: this.boards,
        workspaces: this.workspaces,
      });
      await this.showBrainstorm();
      const view = this.app.workspace.getLeavesOfType(BRAINSTORM_VIEW_TYPE)[0]?.view;
      if (view instanceof BrainstormView) {
        view.enterContext(entityId);
      }
    } catch (error) {
      new Notice(error instanceof Error ? error.message : 'Could not open contextual Brainstorm.');
    }
  }

  private async openInBrainstorm(entityId: string): Promise<void> {
    try {
      const entity = this.entityIndex.getById(entityId);
      if (!entity) {
        throw new Error('This entity is no longer available.');
      }
      const workspace = this.workspaces.get(entity.workspaceId);
      if (!workspace || workspace.retired) {
        throw new Error('Restore or configure this Workspace before using its board.');
      }
      if (!this.boards.getBoard(workspace.id).nodes[entityId]) {
        await this.boards.addEntity(
          workspace.id,
          entityId,
          nextBoardPosition(this.boards.getBoard(workspace.id)),
        );
      }
      await this.workspaces.setActive(workspace.id);
      await this.showBrainstorm();
    } catch (error) {
      new Notice(error instanceof Error ? error.message : 'Could not open Brainstorm.');
    }
  }

  private async showStory(section?: StorySection): Promise<void> {
    try {
      if (!storyEnabled(this.workspaces.getActive())) {
        await this.showInbox();
        return;
      }
      const leaf =
        this.app.workspace.getLeavesOfType(STORY_VIEW_TYPE)[0] ?? this.app.workspace.getLeaf('tab');
      if (leaf.view.getViewType() !== STORY_VIEW_TYPE) {
        await leaf.setViewState({ type: STORY_VIEW_TYPE, active: true });
      }
      if (section && leaf.view instanceof StoryView) leaf.view.navigate(section);
      await this.app.workspace.revealLeaf(leaf);
    } catch (error) {
      new Notice(error instanceof Error ? error.message : 'Could not open Story.');
    }
  }

  private async returnToStory(origin?: StoryOrigin): Promise<void> {
    const workspace = origin ? this.workspaces.get(origin.workspaceId) : undefined;
    if (!workspace || !storyEnabled(workspace)) {
      await this.showInbox();
      return;
    }
    try {
      await this.workspaces.setActive(workspace.id);
      await this.showStory(origin?.section);
    } catch (error) {
      new Notice(error instanceof Error ? error.message : 'Could not return to Story.');
    }
  }

  private openStoryCreation(
    type: StoryType | 'story-section',
    origin: StoryOrigin,
    sectionId: string | null = null,
  ): void {
    if (this.storyDialog) return;
    const workspace = this.workspaces.get(origin.workspaceId);
    if (!workspace || !storyEnabled(workspace)) return;
    const label =
      type === 'story-section'
        ? 'Story Section'
        : STORY_COLLECTIONS.find((item) => item.id === type)!.singular;
    this.storyDialog = new EntityCreateDialog(
      this.app,
      type,
      label,
      workspace.label,
      async (input) => {
        const current = this.workspaces.get(workspace.id);
        if (!current || !storyEnabled(current))
          throw new Error('Story is no longer enabled in this Workspace.');
        const entity =
          origin.section === 'plot' && (input.type === 'scene' || input.type === 'story-section')
            ? await this.plot.create(workspace.id, input, sectionId)
            : await createEntity(
                input,
                workspace.id,
                this.repository,
                this.registry,
                this.workspaces,
              );
        if (type === 'scene') await this.openMarkdownNote(entity.id);
        else if (type !== 'story-section') await this.openEntityFocus(entity.id, origin);
      },
      () => {
        this.storyDialog = null;
      },
    );
    if (!openModal(this.storyDialog)) {
      this.storyDialog = null;
      new Notice(MODAL_NOT_SHOWN);
    }
  }

  private openPlotDialog(entityId: string, moveScene: boolean): void {
    if (this.plotDialog) return;
    const entity = this.entityIndex.getById(entityId);
    if (!entity) return;
    const sections = projectPlot(this.entityIndex, entity.workspaceId).sections.map(
      ({ entity }) => ({ id: entity.id, title: entity.title }),
    );
    this.plotDialog = new PlotDialog(
      this.app,
      moveScene ? `Move ${entity.title} to section` : 'Rename Story Section',
      moveScene ? (entity.story?.sectionId ?? '') : entity.title,
      async (value) => {
        if (moveScene) await this.plot.moveScene(entity.workspaceId, entityId, value);
        else await this.repository.renameEntity(entityId, value);
      },
      () => {
        this.plotDialog = null;
      },
      moveScene ? sections : undefined,
    );
    if (!openModal(this.plotDialog)) {
      this.plotDialog = null;
      new Notice(MODAL_NOT_SHOWN);
    }
  }

  private trashStoryEntity(id: string): void {
    if (this.storyTrash) return;
    const entity = this.entityIndex.getById(id);
    if (!entity) return;
    this.storyTrash = new TrashEntitiesModal(
      this.app,
      entity.workspaceId,
      [id],
      this.entityIndex,
      this.repository,
      this.boards,
      () => {
        this.storyTrash = null;
      },
    );
    if (!openModal(this.storyTrash)) {
      this.storyTrash = null;
      new Notice(MODAL_NOT_SHOWN);
    }
  }

  private async showBrainstorm(): Promise<void> {
    try {
      const leaf =
        this.app.workspace.getLeavesOfType(BRAINSTORM_VIEW_TYPE)[0] ??
        this.app.workspace.getLeaf('tab');
      if (leaf.view.getViewType() !== BRAINSTORM_VIEW_TYPE) {
        await leaf.setViewState({ type: BRAINSTORM_VIEW_TYPE, active: true });
      }
      await this.app.workspace.revealLeaf(leaf);
    } catch (error) {
      new Notice(error instanceof Error ? error.message : 'Could not open Brainstorm.');
    }
  }

  private async showInbox(): Promise<void> {
    try {
      const leaf =
        this.app.workspace.getLeavesOfType(INBOX_VIEW_TYPE)[0] ?? this.app.workspace.getLeaf('tab');
      if (leaf.view.getViewType() !== INBOX_VIEW_TYPE) {
        await leaf.setViewState({ type: INBOX_VIEW_TYPE, active: true });
      }
      await this.app.workspace.revealLeaf(leaf);
    } catch (error) {
      console.error('Thought Craft: could not open inbox.', error);
      new Notice('Could not open the inbox. Try the Open inbox command.');
    }
  }

  private async openEntityFocus(id: string, origin?: StoryOrigin): Promise<void> {
    try {
      this.entityIndex.requireEntity(id);

      const existingLeaf = this.app.workspace.getLeavesOfType(FOCUS_VIEW_TYPE).find((leaf) => {
        return leaf.view.getState().entityId === id;
      });
      const leaf = existingLeaf ?? this.app.workspace.getLeaf('tab');

      await leaf.setViewState({
        type: FOCUS_VIEW_TYPE,
        state: { entityId: id },
        active: true,
      });
      if (leaf.view instanceof FocusView) {
        leaf.view.setNavigationOrigin(origin, () => {
          void this.returnToStory(origin);
        });
      }
      await this.app.workspace.revealLeaf(leaf);
    } catch (error) {
      new Notice(error instanceof Error ? error.message : 'Could not open this entity.');
    }
  }

  private async openMarkdownNote(id: string): Promise<void> {
    try {
      const lookup = { getById: (id: string) => this.entityIndex.requireEntity(id) };
      await openEntity(id, lookup, async (path) => {
        const file = this.app.vault.getAbstractFileByPath(path);
        if (!(file instanceof TFile)) {
          throw new Error('This note no longer exists.');
        }
        await this.app.workspace.getLeaf('tab').openFile(file);
      });
    } catch (error) {
      new Notice(error instanceof Error ? error.message : 'Could not open this entity.');
    }
  }
}
