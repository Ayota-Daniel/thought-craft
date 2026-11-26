import type { Entity } from '../../domain/entity';
import type { PlotDrag } from './use-plot-drag';
import type { LoomCell } from './plot-loom';
import { TypeTile } from '../shared/type-tile';
import { Icon } from '../shared/icon';
import { toneForIdentifier } from '../shared/type-presentation';

export function PlotSceneCard({
  entity,
  number,
  issue,
  threads = [],
  loom = [],
  highlighted = false,
  relationshipIssue = false,
  sectionId,
  selected,
  select,
  write,
  menu,
  drag,
}: {
  entity: Entity;
  number?: number;
  issue?: string;
  threads?: readonly Entity[];
  /** Cells for the selected threads' columns; empty when no thread is selected. */
  loom?: readonly LoomCell[];
  highlighted?: boolean;
  relationshipIssue?: boolean;
  sectionId: string | null;
  selected: boolean;
  select: () => void;
  write: () => void;
  menu: (button: HTMLButtonElement) => void;
  drag: PlotDrag;
}) {
  const target = { kind: 'scene' as const, sectionId, beforeId: entity.id };
  return (
    <li
      className={`tc-plot-scene${selected ? ' is-selected' : ''}${highlighted ? ' is-thread-highlighted' : ''}${drag.isOver(target) ? ' is-drag-over' : ''}`}
      data-entity-id={entity.id}
      {...drag.source({ kind: 'scene', id: entity.id })}
      {...(sectionId === null ? {} : drag.target(target))}
    >
      <span className="tc-plot-handle" aria-hidden="true">
        <Icon name="grip-vertical" />
      </span>
      {number !== undefined && (
        <span className="tc-plot-number" aria-hidden="true">
          {number}
        </span>
      )}
      <TypeTile typeId="scene" size="small" />
      <button
        className="tc-plot-title"
        aria-pressed={selected}
        onClick={select}
        onDoubleClick={write}
      >
        <span>{entity.title}</span>
        {threads.length > 0 && (
          <span
            className="tc-scene-threads"
            title={`Plot Threads: ${threads.map((thread) => thread.title).join(', ')}`}
          >
            <span className="tc-visually-hidden">
              Plot Threads: {threads.map((thread) => thread.title).join(', ')}
            </span>
            {threads.slice(0, 2).map((thread) => (
              <span key={thread.id} aria-hidden="true">
                <span className="tc-thread-dot" data-tc-tone={toneForIdentifier(thread.id)} />
                {thread.title}
              </span>
            ))}
            {threads.length > 2 && <span aria-hidden="true">+{threads.length - 2}</span>}
          </span>
        )}
        {relationshipIssue && (
          <span className="tc-plot-issue">
            Unavailable or invalid related links · inspect in Focus
          </span>
        )}
        {issue && <span className="tc-plot-issue">Unresolved placement · {issue}</span>}
      </button>
      <button className="tc-plot-write" aria-label={`Write ${entity.title}`} onClick={write}>
        <Icon name="pen-line" />
        Write
      </button>
      {loom.length > 0 && <PlotLoomCells cells={loom} />}
      <button
        className="tc-row-menu tc-icon-button"
        aria-label={`Actions for ${entity.title}`}
        onClick={(event) => menu(event.currentTarget)}
      >
        <Icon name="more-horizontal" />
      </button>
    </li>
  );
}

/**
 * Decorative columns for the selected threads. Membership is already announced
 * by the hidden "Plot Threads:" text in the title, so this stays aria-hidden.
 */
function PlotLoomCells({ cells }: { cells: readonly LoomCell[] }) {
  return (
    <span className="tc-loom" aria-hidden="true">
      {cells.map((cell) => {
        const classes = [
          'tc-loom-cell',
          cell.lineAbove ? 'has-line-above' : '',
          cell.lineBelow ? 'has-line-below' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <span
            key={cell.threadId}
            className={classes}
            data-tc-tone={cell.tone}
            title={cell.knot ? cell.title : undefined}
          >
            {cell.knot && <span className="tc-loom-knot" />}
          </span>
        );
      })}
    </span>
  );
}
