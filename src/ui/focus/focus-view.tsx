import { projectObsidianLinks } from '../../infrastructure/data-model-v2/obsidian-links';
import { STORY_COLLECTIONS, storyEnabled, type StoryOrigin } from '../../application/story-query';
import type { WorkspaceBoardStore } from '../../application/workspace-board-store';
import type { WorkspaceRegistry } from '../../application/workspace-registry';
import type { RelationTypeRegistry } from '../../application/relation-type-registry';
import {
  Component,
  getFrontMatterInfo,
  ItemView,
  MarkdownRenderer,
  setIcon,
  TFile,
  type ViewStateResult,
  type WorkspaceLeaf,
} from 'obsidian';
import { createRoot, type Root } from 'react-dom/client';
import type { EntityPropertyWriter } from '../../application/entity-properties';
import type { Entity } from '../../domain/entity';
import type { EntityIndex } from '../../infrastructure/entity-index';
import { isRecord } from '../../shared/record';
import { AddPropertyModal } from './add-property-modal';
import { PropertyInspector } from './property-inspector';
import { ENTITY_TYPES } from '../../domain/entity-type';
import { typeIcon, typeTone } from '../shared/type-presentation';
import type { EntityTypeRegistry } from '../../application/entity-type-registry';
import type { EntitySchemaValueWriter } from '../../application/entity-schema-values';
import type { EntityRelationWriter } from '../../application/entity-relations';
import type { CreateFromInput } from '../../application/create-entity';
import { AddRelationModal } from './add-relation-modal';
import { CreateFromModal } from './create-from-modal';
import { Relationships } from './relationships';

export const FOCUS_VIEW_TYPE = 'thought-craft-focus';

export class FocusView extends ItemView {
  private unsubscribeTypes: (() => void) | null = null;
  private unsubscribeWorkspaces: (() => void) | null = null;
  private workspaceLabelEl: HTMLElement | null = null;
  private unsubscribeBoards: (() => void) | null = null;
  private boardButtonEl: HTMLButtonElement | null = null;
  private contextButtonEl: HTMLButtonElement | null = null;
  private navigationOrigin: StoryOrigin | undefined;
  private navigateBack: (() => void) | undefined;
  private backLabel: HTMLElement | null = null;
  private entityId: string | null = null;
  private headingEl: HTMLElement | null = null;
  private bodyEl: HTMLElement | null = null;
  private inspectorRoot: Root | null = null;
  private markdownComponent: Component | null = null;
  private unsubscribe: (() => void) | null = null;
  private propertyModal: AddPropertyModal | null = null;
  private renderVersion = 0;
  private typeLabelEl: HTMLElement | null = null;
  private typeIconEl: HTMLElement | null = null;
  private relationModal: AddRelationModal | null = null;
  private createModal: CreateFromModal | null = null;

  constructor(
    leaf: WorkspaceLeaf,
    private index: EntityIndex,
    private propertyWriter: EntityPropertyWriter & EntityRelationWriter & EntitySchemaValueWriter,
    private showInbox: () => void,
    private openMarkdown: (entityId: string) => void,
    private openFocus: (entityId: string) => void,
    private createFromEntity: (sourceEntityId: string, input: CreateFromInput) => Promise<void>,
    private registry: EntityTypeRegistry,
    private manageType: (typeId: string) => void,
    private workspaces: WorkspaceRegistry,
    private relationTypes: RelationTypeRegistry,
    private boards: WorkspaceBoardStore,
    private openInBoard: (entityId: string) => void,
    private brainstormAround: (entityId: string) => void,
  ) {
    super(leaf);
  }

  getNavigationOrigin(): StoryOrigin | undefined {
    return this.navigationOrigin;
  }

  setNavigationOrigin(origin: StoryOrigin | undefined, back: () => void): void {
    this.navigationOrigin = origin;
    this.navigateBack = origin ? back : undefined;
    this.updateBackLabel();
  }

  private updateBackLabel(): void {
    const origin = this.navigationOrigin;
    const workspace = origin ? this.workspaces.get(origin.workspaceId) : undefined;
    if (!origin || !workspace || !storyEnabled(workspace)) {
      this.backLabel?.setText('Back to inbox');
      return;
    }
    const section =
      origin.section === 'plot'
        ? 'Plot'
        : (STORY_COLLECTIONS.find((item) => item.id === origin.section)?.label ?? 'Overview');
    this.backLabel?.setText(`Back to Story · ${section}`);
  }

  getViewType(): string {
    return FOCUS_VIEW_TYPE;
  }

  getDisplayText(): string {
    return 'Thoughtcraft card';
  }

  getIcon(): string {
    const entity = this.entityId ? this.index.getById(this.entityId) : undefined;
    return ENTITY_TYPES[entity?.type ?? 'idea']?.icon ?? 'file-text';
  }

  getState(): Record<string, unknown> {
    return { entityId: this.entityId };
  }

  async setState(state: unknown, result: ViewStateResult): Promise<void> {
    this.entityId = isRecord(state) && typeof state.entityId === 'string' ? state.entityId : null;
    await super.setState(state, result);
    await this.refreshEntity();
  }

  async onOpen(): Promise<void> {
    this.contentEl.empty();
    this.contentEl.addClass('tc-focus');

    const toolbar = this.contentEl.createDiv({ cls: 'tc-focus-toolbar' });
    const backButton = toolbar.createEl('button', {
      cls: 'tc-focus-back',
      attr: { type: 'button' },
    });
    const backIcon = backButton.createSpan({ attr: { 'aria-hidden': 'true' } });
    setIcon(backIcon, 'arrow-left');
    this.backLabel = backButton.createSpan({ text: 'Back to inbox' });
    backButton.addEventListener('click', () => (this.navigateBack ?? this.showInbox)());
    this.updateBackLabel();

    const actions = toolbar.createDiv({ cls: 'tc-focus-actions' });
    const createButton = actions.createEl('button', {
      text: 'Create from…',
      cls: 'tc-focus-create',
      attr: { type: 'button' },
    });
    createButton.addEventListener('click', () => this.showCreateDialog());
    const markdownButton = actions.createEl('button', {
      cls: 'tc-focus-open-markdown',
      attr: { type: 'button' },
    });
    const markdownIcon = markdownButton.createSpan({ attr: { 'aria-hidden': 'true' } });
    setIcon(markdownIcon, 'file-pen-line');
    markdownButton.createSpan({ text: 'Open Markdown note' });
    markdownButton.addEventListener('click', () => {
      if (this.entityId) {
        this.openMarkdown(this.entityId);
      }
    });

    const layout = this.contentEl.createDiv({ cls: 'tc-focus-layout' });
    const content = layout.createEl('article', { cls: 'tc-focus-main' });

    // Type and Workspace come first, then the title, then the card actions.
    const identityRow = content.createDiv({ cls: 'tc-focus-identity' });
    this.typeIconEl = identityRow.createSpan({
      cls: 'tc-type-tile tc-type-tile-small',
      attr: { 'aria-hidden': 'true' },
    });
    this.typeLabelEl = identityRow.createSpan({ cls: 'tc-eyebrow tc-focus-type' });
    this.workspaceLabelEl = identityRow.createSpan({ cls: 'tc-focus-workspace' });

    this.headingEl = content.createEl('h1');

    const workspaceRow = content.createDiv({ cls: 'tc-focus-workspace-row' });
    this.contextButtonEl = workspaceRow.createEl('button', {
      text: 'Explore around',
      cls: 'tc-focus-context mod-cta',
      attr: { type: 'button' },
    });
    this.contextButtonEl.addEventListener('click', () => {
      if (this.entityId) {
        this.brainstormAround(this.entityId);
      }
    });
    this.boardButtonEl = workspaceRow.createEl('button', {
      text: 'Add to Brainstorm',
      attr: { type: 'button' },
    });
    this.boardButtonEl.addEventListener('click', () => {
      if (this.entityId) {
        this.openInBoard(this.entityId);
      }
    });
    this.bodyEl = content.createDiv({ cls: 'tc-focus-markdown' });

    const inspector = layout.createEl('aside', {
      cls: 'tc-focus-inspector',
      attr: { 'aria-label': 'Entity properties' },
    });
    this.inspectorRoot = createRoot(inspector);
    this.unsubscribeBoards = this.boards.subscribe(() => {
      void this.refreshEntity();
    });
    this.unsubscribeWorkspaces = this.workspaces.subscribe(() => {
      void this.refreshEntity();
    });
    this.unsubscribeTypes = this.registry.subscribe(() => {
      void this.refreshEntity();
    });
    this.unsubscribe = this.index.subscribe(() => {
      void this.refreshEntity();
    });

    this.registerEvent(
      this.app.vault.on('modify', (file) => {
        const entity = this.entityId ? this.index.getById(this.entityId) : undefined;
        if (entity?.filePath === file.path) {
          void this.refreshEntity();
        }
      }),
    );

    await this.refreshEntity();
  }

  async onClose(): Promise<void> {
    this.disposeFocus();
  }

  disposeFocus(): void {
    this.renderVersion += 1;
    this.unsubscribeBoards?.();
    this.unsubscribeBoards = null;
    this.boardButtonEl = null;
    this.contextButtonEl = null;
    this.unsubscribeWorkspaces?.();
    this.unsubscribeWorkspaces = null;
    this.workspaceLabelEl = null;
    this.unsubscribeTypes?.();
    this.unsubscribeTypes = null;
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.propertyModal?.close();
    this.relationModal?.close();
    this.createModal?.close();
    this.inspectorRoot?.unmount();
    this.inspectorRoot = null;
    this.markdownComponent?.unload();
    this.markdownComponent = null;
    this.bodyEl = null;
    this.headingEl = null;
    this.typeLabelEl = null;
    this.typeIconEl = null;
  }

  private async refreshEntity(): Promise<void> {
    this.updateBackLabel();
    if (!this.headingEl || !this.bodyEl || !this.inspectorRoot) {
      return;
    }

    const version = ++this.renderVersion;
    const entity = this.entityId ? this.index.getById(this.entityId) : undefined;

    if (!entity) {
      this.headingEl.setText(this.index.isReady() ? 'Entity unavailable' : 'Reading your vault…');
      const conflict = this.entityId ? this.index.describeConflict(this.entityId) : undefined;
      this.bodyEl.setText(
        conflict ??
          (this.index.isReady()
            ? 'The note may be temporarily unreadable, deleted, or have invalid Thoughtcraft metadata.'
            : 'Your entity will appear once the Markdown index is ready.'),
      );
      this.workspaceLabelEl?.setText('');
      if (this.boardButtonEl) {
        this.boardButtonEl.disabled = true;
        if (this.contextButtonEl) {
          this.contextButtonEl.disabled = true;
        }
      }
      this.inspectorRoot.render(null);
      this.markdownComponent?.unload();
      this.markdownComponent = null;
      return;
    }

    const retired = this.workspaces.get(entity.workspaceId)?.retired;
    this.workspaceLabelEl?.setText(
      `Workspace · ${this.workspaces.label(entity.workspaceId)}${retired ? ' · Retired' : ''}`,
    );
    if (this.boardButtonEl) {
      const workspace = this.workspaces.get(entity.workspaceId);
      this.boardButtonEl.disabled = !workspace || workspace.retired;
      if (this.contextButtonEl) {
        this.contextButtonEl.disabled = this.boardButtonEl.disabled;
      }
      this.boardButtonEl.setText(
        this.boards.getBoard(entity.workspaceId).nodes[entity.id]
          ? 'Open in Brainstorm'
          : 'Add to Brainstorm',
      );
      this.boardButtonEl.title = `Open the Brainstorm board for ${this.workspaces.label(entity.workspaceId)}`;
    }
    this.headingEl.setText(entity.title);
    this.typeLabelEl?.setText(this.registry.label(entity.type));
    if (this.typeIconEl) {
      this.typeIconEl.dataset.tcTone = typeTone(entity.type);
      setIcon(this.typeIconEl, typeIcon(entity.type));
    }
    this.inspectorRoot.render(
      <PropertyInspector
        key={entity.id}
        entity={entity}
        writer={this.propertyWriter}
        registry={this.registry}
        manageType={() => this.manageType(entity.type)}
        addProperty={() => this.showPropertyDialog(entity)}
      >
        <Relationships
          entity={entity}
          registry={this.registry}
          relationTypes={this.relationTypes}
          outgoing={this.index.getOutgoingRelations(entity.id)}
          incoming={this.index.getIncomingRelations(entity.id)}
          nativeLinks={projectObsidianLinks(this.app, this.index, entity)}
          writer={this.propertyWriter}
          addRelation={() => this.showRelationDialog(entity)}
          openEntity={this.openFocus}
        />
      </PropertyInspector>,
    );

    await this.renderMarkdown(entity, version);
  }

  private async renderMarkdown(entity: Entity, version: number): Promise<void> {
    const file = this.app.vault.getAbstractFileByPath(entity.filePath);
    if (!(file instanceof TFile) || !this.bodyEl) {
      return;
    }

    let component: Component | null = null;

    try {
      const markdown = await this.app.vault.read(file);
      if (version !== this.renderVersion || !this.bodyEl) {
        return;
      }

      const frontmatter = getFrontMatterInfo(markdown);
      const body = markdown.slice(frontmatter.contentStart);
      const renderedBody = this.bodyEl.ownerDocument.createElement('div');
      renderedBody.classList.add('markdown-rendered');
      component = new Component();
      component.load();

      await MarkdownRenderer.render(this.app, body, renderedBody, file.path, component);

      if (version !== this.renderVersion || !this.bodyEl) {
        component.unload();
        return;
      }

      this.markdownComponent?.unload();
      this.markdownComponent = component;
      this.bodyEl.replaceChildren(renderedBody);
    } catch (error) {
      component?.unload();
      if (version === this.renderVersion && this.bodyEl) {
        this.bodyEl.setText(error instanceof Error ? error.message : 'Could not read this note.');
      }
    }
  }

  private showPropertyDialog(entity: Entity): void {
    if (this.propertyModal) {
      return;
    }

    this.propertyModal = new AddPropertyModal(
      this.app,
      (input) => this.propertyWriter.addProperty(entity.id, input),
      () => {
        this.propertyModal = null;
      },
      entity.storage === 'v2',
    );
    this.propertyModal.open();
  }

  private showRelationDialog(entity: Entity): void {
    if (this.relationModal) {
      return;
    }

    this.relationModal = new AddRelationModal(
      this.app,
      entity.id,
      this.index,
      this.registry,
      this.workspaces,
      this.relationTypes,
      (input) => this.propertyWriter.addRelation(entity.id, input),
      () => {
        this.relationModal = null;
      },
    );
    this.relationModal.open();
  }

  private showCreateDialog(): void {
    const entity = this.entityId ? this.index.getById(this.entityId) : undefined;
    if (!entity || this.createModal) {
      return;
    }

    this.createModal = new CreateFromModal(
      this.app,
      entity,
      this.registry,
      this.workspaces,
      (input) => this.createFromEntity(entity.id, input),
      () => {
        this.createModal = null;
      },
    );
    this.createModal.open();
  }
}
