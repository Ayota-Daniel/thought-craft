import { Menu } from 'obsidian';
import type { Entity } from '../../domain/entity';
import { memo, type MouseEvent } from 'react';
import { TypeTile } from '../shared/type-tile';
import { Icon } from '../shared/icon';

const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function InboxRow({
  entity,
  selected,
  selectable = true,
  typeLabel,
  onBoard = false,
  select,
  open,
  add,
  trash,
}: {
  entity: Entity;
  selected: boolean;
  selectable?: boolean;
  typeLabel: string;
  /** Whether the card is placed on the active Workspace's Brainstorm board. */
  onBoard?: boolean;
  select: (range: boolean) => void;
  open: () => void;
  add: () => void;
  trash: () => void;
}) {
  function rowClick(event: MouseEvent): void {
    const extendsSelection = event.ctrlKey || event.metaKey || event.shiftKey;
    if (selectable && extendsSelection) {
      event.preventDefault();
      select(event.shiftKey);
    } else {
      open();
    }
  }

  function menu(event: MouseEvent): void {
    const menu = new Menu();
    menu.addItem((item) => item.setTitle('Open').setIcon('file-text').onClick(open));
    menu.addItem((item) =>
      item.setTitle('Add to Brainstorm').setIcon('layout-dashboard').onClick(add),
    );
    menu.addSeparator();
    menu.addItem((item) => item.setTitle('Move to trash').setIcon('trash').onClick(trash));
    const bounds = event.currentTarget.getBoundingClientRect();
    menu.showAtPosition({ x: bounds.left, y: bounds.bottom });
  }

  return (
    <li className={`tc-inbox-item${selected ? ' is-selected' : ''}`} data-entity-id={entity.id}>
      {selectable && (
        <input
          type="checkbox"
          checked={selected}
          aria-label={`Select ${entity.title}`}
          onChange={() => select(false)}
        />
      )}
      <button className="tc-inbox-row" onClick={rowClick}>
        <RowContent entity={entity} typeLabel={typeLabel} onBoard={onBoard} />
      </button>
      <button
        className="tc-row-menu tc-icon-button"
        aria-label={`Actions for ${entity.title}`}
        onClick={menu}
      >
        <Icon name="more-horizontal" />
      </button>
    </li>
  );
}

// Actions and selection change independently from the immutable entity snapshot.
const RowContent = memo(function RowContent({
  entity,
  typeLabel,
  onBoard,
}: {
  entity: Entity;
  typeLabel: string;
  onBoard: boolean;
}) {
  const outgoingLinks = entity.relations.length;
  return (
    <>
      <TypeTile typeId={entity.type} />
      <span className="tc-row-main">
        <span className="tc-row-title">{entity.title}</span>
        <span className="tc-row-meta">
          <span className="tc-row-type">{typeLabel}</span>
          {onBoard && (
            <span className="tc-row-badge">
              <Icon name="layout-dashboard" />
              On Brainstorm
            </span>
          )}
          {outgoingLinks > 0 && (
            <span className="tc-row-badge" title="Relations stored in this note">
              <Icon name="link" />
              {outgoingLinks} outgoing {outgoingLinks === 1 ? 'link' : 'links'}
            </span>
          )}
        </span>
      </span>
      <time
        dateTime={entity.updatedAt}
        title={`Created: ${entity.createdAt}\nUpdated: ${entity.updatedAt}`}
      >
        {formatter.format(new Date(entity.updatedAt))}
      </time>
    </>
  );
});
