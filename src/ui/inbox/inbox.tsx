import { useWorkspaceRevision } from '../workspaces/use-workspace-revision';
import { paginateInbox, type InboxPageSize } from '../../application/inbox-pagination';
import { InboxPagination } from './inbox-pagination';
import type { WorkspaceRegistry } from '../../application/workspace-registry';
import type { EntityTypeRegistry } from '../../application/entity-type-registry';
import type { WorkspaceBoardStore } from '../../application/workspace-board-store';
import { ViewBar } from '../shared/view-bar';
import { Icon } from '../shared/icon';
import { groupInboxPage } from './inbox-groups';
import { useEffect, useRef, useState } from 'react';
import type { EntityIndex } from '../../infrastructure/entity-index';
import {
  queryInbox,
  inboxCandidates,
  EMPTY_INBOX_FILTERS,
  type InboxFilters,
  type InboxSort,
} from '../../application/inbox-query';
import { visibleSelection, toggleSelection, selectRange } from '../../application/entity-selection';
import { InboxControls } from './inbox-controls';
import { InboxRow } from './inbox-row';

export interface InboxProps {
  workspaces: WorkspaceRegistry;
  types: EntityTypeRegistry;
  boards: WorkspaceBoardStore;
  manageWorkspaces: () => void;
  index: EntityIndex;
  capture: () => void;
  showBrainstorm: () => void;
  showStory: () => void;
  showCollections?: () => void;
  open: (id: string) => void;
  add: (ids: readonly string[]) => Promise<void>;
  trash: (ids: readonly string[]) => void;
  guide: () => void;
}

export function Inbox(props: InboxProps) {
  const { index, workspaces, types, boards } = props;
  const [, refresh] = useState(0);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<InboxFilters>(EMPTY_INBOX_FILTERS);
  const [sort, setSort] = useState<InboxSort>('newest');
  const [pageSize, setPageSize] = useState<InboxPageSize>(50);
  const [requestedPage, setRequestedPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const anchor = useRef<string | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const unsubscribe = [index, types, boards].map((service) =>
      service.subscribe(() => refresh((n) => n + 1)),
    );
    return () => unsubscribe.forEach((stop) => stop());
  }, [index, types, boards]);
  useWorkspaceRevision(workspaces);
  const active = workspaces.getActive();
  useEffect(() => {
    setRequestedPage(1);
    setSelected([]);
    anchor.current = null;
  }, [active.id]);
  const all = index.getAll();
  const sortedEntities = queryInbox(
    all,
    active.id,
    search,
    filters,
    sort,
    boards.getBoard(active.id),
    types,
  );
  // Scope/search/filter/sort finish before slicing the current visible page.
  const pagination = paginateInbox(sortedEntities, requestedPage, pageSize);
  const entities = pagination.items;
  const totalCandidates = inboxCandidates(all, active.id).length;
  const ids = entities.map((entity) => entity.id);
  const safeSelection = visibleSelection(selected, ids);
  const selectionKey = ids.join(',');
  useEffect(() => {
    setRequestedPage(pagination.page);
  }, [pagination.page]);
  function clearSelection(): void {
    setSelected([]);
    anchor.current = null;
  }
  function changeQuery(change: () => void): void {
    change();
    setRequestedPage(1);
    clearSelection();
  }
  function changePage(page: number): void {
    clearSelection();
    setRequestedPage(page);
    resultsRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  useEffect(() => {
    setSelected((current) => {
      const remaining = visibleSelection(current, selectionKey.split(','));
      return remaining.length === current.length ? current : remaining;
    });
  }, [selectionKey, active.id]);
  const canCapture = workspaces
    .getAvailableEntityTypes(active.id, types)
    .some((type) => type.id === 'idea');
  function clear(): void {
    changeQuery(() => {
      setSearch('');
      setFilters(EMPTY_INBOX_FILTERS);
    });
  }
  function select(id: string, range: boolean): void {
    setSelected((current) =>
      range
        ? selectRange(current, ids, anchor.current, id)
        : toggleSelection(visibleSelection(current, ids), id),
    );
    anchor.current = id;
  }
  function add(ids: readonly string[]): void {
    if (pending) return;
    setPending(true);
    setError('');
    void props
      .add(ids)
      .then(() => setSelected([]))
      .catch((failure: unknown) =>
        setError(failure instanceof Error ? failure.message : 'Could not add this selection.'),
      )
      .finally(() => setPending(false));
  }
  const availableTypes = [
    ...new Set(inboxCandidates(all, active.id).map((entity) => entity.type)),
  ].map((id) => ({ id, label: types.distinctLabel(id) }));
  const board = boards.getBoard(active.id);
  const hasCandidates = totalCandidates > 0;
  const groups = groupInboxPage(entities, sort);
  return (
    <div
      className="tc-inbox tc-surface"
      id="tc-inbox-panel"
      role="tabpanel"
      aria-labelledby="tc-inbox-inbox-tab"
    >
      <ViewBar
        active="Inbox"
        workspaces={workspaces}
        manageWorkspaces={props.manageWorkspaces}
        navigation={{
          inbox: () => undefined,
          brainstorm: props.showBrainstorm,
          collections: active.collections?.length ? props.showCollections : undefined,
          story: active.enabledExperiences.includes('story') ? props.showStory : undefined,
        }}
        guide={props.guide}
        capture={props.capture}
        canCapture={canCapture}
      />
      <div className="tc-page">
        <header className="tc-page-header tc-inbox-header">
          <div>
            <span className="tc-eyebrow">Thoughtcraft</span>
            <h1>
              Inbox <span className="tc-count">{totalCandidates}</span>
            </h1>
            <p>A place for thoughts before their next step.</p>
          </div>
        </header>
        <InboxControls
          search={search}
          setSearch={(value) => changeQuery(() => setSearch(value))}
          filters={filters}
          setFilters={(value) => changeQuery(() => setFilters(value))}
          sort={sort}
          setSort={(value) => changeQuery(() => setSort(value))}
          types={availableTypes}
          clear={clear}
          empty={entities.length === 0}
        />
        <div className="tc-inbox-result-summary" ref={resultsRef}>
          {pagination.total > 0 && (
            <label>
              <input
                type="checkbox"
                aria-label="Select this page"
                checked={safeSelection.length === ids.length}
                onChange={(event) => {
                  setSelected(event.target.checked ? [...ids] : []);
                  anchor.current = null;
                }}
              />
              Select this page
            </label>
          )}
          {pagination.total !== totalCandidates && (
            <span role="status">{pagination.total} results</span>
          )}
        </div>
        {error && (
          <p className="tc-error" role="alert">
            {error}
          </p>
        )}
        {entities.length === 0 ? (
          hasCandidates ? (
            <section className="tc-empty">
              <Icon name="search-x" className="tc-empty-icon" />
              <h2>No entities match these filters.</h2>
              <p>Clear your search or filters to see every card again.</p>
              <button onClick={clear}>Clear filters</button>
            </section>
          ) : (
            <InboxWelcome
              workspaceLabel={active.label}
              canCapture={canCapture}
              capture={props.capture}
              showBrainstorm={props.showBrainstorm}
              manageWorkspaces={props.manageWorkspaces}
            />
          )
        ) : (
          <div className="tc-inbox-list">
            {groups.map((group) => (
              <section
                key={group.label || 'all'}
                className="tc-inbox-group"
                aria-label={group.label || undefined}
              >
                {group.label && <h2 className="tc-inbox-group-label">{group.label}</h2>}
                <ul>
                  {group.entities.map((entity) => (
                    <InboxRow
                      key={entity.id}
                      entity={entity}
                      selected={safeSelection.includes(entity.id)}
                      typeLabel={types.label(entity.type)}
                      onBoard={Boolean(board.nodes[entity.id])}
                      select={(range) => select(entity.id, range)}
                      open={() => props.open(entity.id)}
                      add={() => add([entity.id])}
                      trash={() => props.trash([entity.id])}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
        <InboxPagination
          {...pagination}
          pageSize={pageSize}
          changePage={changePage}
          changeSize={(size) => {
            setPageSize(size);
            setRequestedPage(1);
            clearSelection();
          }}
        />
        <footer className="tc-inbox-footer">
          <Icon name="file-text" />
          Entities stay in your vault as ordinary Markdown notes.
        </footer>
      </div>
      {safeSelection.length > 0 && (
        <div
          className="tc-inbox-batch tc-selection-bar"
          role="region"
          aria-label="Selected entity actions"
        >
          <span role="status">{safeSelection.length} selected</span>
          <button disabled={pending} onClick={() => add(safeSelection)}>
            <Icon name="layout-dashboard" />
            Add to Brainstorm
          </button>
          <button
            className="tc-button-danger"
            disabled={pending}
            onClick={() => props.trash(safeSelection)}
          >
            <Icon name="trash-2" />
            Move to trash
          </button>
          <button className="tc-button-quiet" onClick={clearSelection}>
            Clear selection
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Shown when the active Workspace has no cards yet. It is computed from the
 * existing index each time and stores nothing; every button is an existing
 * action, so it can never offer something the plugin cannot do.
 */
function InboxWelcome({
  workspaceLabel,
  canCapture,
  capture,
  showBrainstorm,
  manageWorkspaces,
}: {
  workspaceLabel: string;
  canCapture: boolean;
  capture: () => void;
  showBrainstorm: () => void;
  manageWorkspaces: () => void;
}) {
  return (
    <section className="tc-empty tc-welcome" aria-labelledby="tc-welcome-title">
      <h2 id="tc-welcome-title">No ideas in {workspaceLabel} yet.</h2>
      <p className="tc-welcome-slogan">
        Give shape to ideas, whatever they may be, with complete freedom.
      </p>
      <p>
        {canCapture
          ? 'Capture freely. Explore connections. Add structure whenever you need it.'
          : 'Idea is disabled in this workspace. Enable it in Manage workspaces to capture here.'}
      </p>
      <ol className="tc-welcome-steps">
        <li>
          <Icon name="plus" />
          <div>
            <strong>Capture freely</strong>
            <span>Write a thought as it comes. No type, property or structure is required.</span>
            <button className="mod-cta" disabled={!canCapture} onClick={capture}>
              Capture your first idea
            </button>
          </div>
        </li>
        <li>
          <Icon name="layout-dashboard" />
          <div>
            <strong>Explore connections</strong>
            <span>Place cards on Brainstorm and link them when a relation appears.</span>
            <button onClick={showBrainstorm}>Open Brainstorm</button>
          </div>
        </li>
        <li>
          <Icon name="settings-2" />
          <div>
            <strong>Add structure when you need it</strong>
            <span>Enable card types or Story for this Workspace, only if they help.</span>
            <button onClick={manageWorkspaces}>Set up this Workspace</button>
          </div>
        </li>
      </ol>
    </section>
  );
}
