/* SPDX-License-Identifier: MPL-2.0 */

import { ItemView, type WorkspaceLeaf } from 'obsidian';
import { createRoot, type Root } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { countCollectionTypes } from '../../application/collection-query';
import type { BoardServices } from '../brainstorm/board-services';
import { EntityCollection } from './entity-collection';
import { ViewBar, type ViewBarNavigation } from '../shared/view-bar';
import { useWorkspaceRevision } from '../workspaces/use-workspace-revision';

export const COLLECTIONS_VIEW_TYPE = 'thought-craft-collections';

interface Commands extends ViewBarNavigation {
  manageWorkspaces: () => void;
  manageTypes: (typeId: string) => void;
  capture: () => void;
  create: (workspaceId: string, collectionId: string) => void;
  open: (id: string) => void;
  add: (id: string) => void;
  trash: (id: string) => void;
}

export class CollectionsView extends ItemView {
  private root?: Root;

  constructor(
    leaf: WorkspaceLeaf,
    private services: BoardServices,
    private commands: Commands,
  ) {
    super(leaf);
  }

  getViewType() {
    return COLLECTIONS_VIEW_TYPE;
  }
  getDisplayText() {
    return 'Thoughtcraft collections';
  }
  getIcon() {
    return 'layout-list';
  }

  async onOpen() {
    this.contentEl.empty();
    this.contentEl.addClass('tc-inbox-container');
    this.root = createRoot(this.contentEl);
    this.root.render(<CollectionsApp services={this.services} commands={this.commands} />);
  }

  async onClose() {
    this.disposeCollections();
  }

  disposeCollections() {
    this.root?.unmount();
    this.root = undefined;
  }
}

function CollectionsApp({ services, commands }: { services: BoardServices; commands: Commands }) {
  useWorkspaceRevision(services.workspaces);
  const workspace = services.workspaces.getActive();
  const [sections, setSections] = useState<Record<string, string>>({});
  const current = workspace.collections?.find(({ id }) => id === sections[workspace.id]);
  const [revision, refresh] = useState(0);
  const [entities, setEntities] = useState(() => services.index.getAll());

  useEffect(() => {
    const read = () => setEntities(services.index.getAll());
    const unsubscribe = services.index.subscribe(read);
    read();
    return unsubscribe;
  }, [services.index]);

  useEffect(() => {
    const redraw = () => refresh((value) => value + 1);
    const stopTypes = services.types.subscribe(redraw);
    const stopBoards = services.boards.subscribe(redraw);
    redraw();
    return () => {
      stopTypes();
      stopBoards();
    };
  }, [services.boards, services.types]);
  const counts = current ? undefined : countCollectionTypes(entities, workspace.id);
  const type = current ? services.types.get(current.typeId) : undefined;
  function navigate(id: string): void {
    setSections((previous) => ({ ...previous, [workspace.id]: id }));
  }

  return (
    <div className="tc-story-app" id="tc-collections-panel" data-revision={revision}>
      <ViewBar
        active="Collections"
        workspaces={services.workspaces}
        manageWorkspaces={commands.manageWorkspaces}
        navigation={{
          ...commands,
          story: workspace.enabledExperiences.includes('story') ? commands.story : undefined,
        }}
        capture={commands.capture}
        canCapture={workspace.enabledEntityTypeIds.includes('idea')}
      />
      <nav className="tc-story-navigation" aria-label="Collections">
        <button
          type="button"
          aria-current={!current ? 'page' : undefined}
          onClick={() => navigate('')}
        >
          Overview
        </button>
        {workspace.collections?.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-current={id === current?.id ? 'page' : undefined}
            onClick={() => navigate(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      {current ? (
        <EntityCollection
          key={workspace.id + '/' + current.id}
          entities={entities}
          workspaceId={workspace.id}
          type={current.typeId}
          typeLabel={type?.label ?? current.typeId}
          collection={{ ...current, singular: type?.label ?? current.label }}
          disabledMessage="Enable this entity type in Manage workspaces to create notes here."
          available={type !== undefined && !type.retired}
          enabled={workspace.enabledEntityTypeIds.includes(current.typeId)}
          create={() => commands.create(workspace.id, current.id)}
          open={commands.open}
          add={commands.add}
          trash={commands.trash}
          manageTypes={() => commands.manageTypes(current.typeId)}
          isOnBoard={(id) => Boolean(services.boards.getBoard(workspace.id).nodes[id])}
        />
      ) : (
        <section className="tc-story-material" aria-label="Collections overview">
          <h2>{workspace.label}</h2>
          {workspace.introduction && <p>{workspace.introduction}</p>}
          {workspace.collections?.length ? (
            <ul>
              {workspace.collections.map(({ id, label, typeId }) => (
                <li key={id}>
                  <button
                    className="tc-story-material-tile"
                    onClick={() => navigate(id)}
                    type="button"
                  >
                    <span>{label}</span>{' '}
                    <span className="tc-count">{counts?.get(typeId) ?? 0}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>No collections configured. Use Manage workspaces to add one.</p>
          )}
        </section>
      )}
    </div>
  );
}
