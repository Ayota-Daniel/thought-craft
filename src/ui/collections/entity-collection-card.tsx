/* SPDX-License-Identifier: MPL-2.0 */

import { Menu } from 'obsidian';
import type { MouseEvent } from 'react';
import type { Entity } from '../../domain/entity';
import { TypeTile } from '../shared/type-tile';
import { Icon } from '../shared/icon';

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

/**
 * One card of an entity collection. It shows only data already in the index
 * (type, title, update date, stored relations, board placement) and offers the
 * same three actions as the former collection rows.
 */
export function EntityCollectionCard({
  entity,
  typeLabel,
  onBoard,
  open,
  add,
  trash,
}: {
  entity: Entity;
  typeLabel: string;
  onBoard: boolean;
  open: () => void;
  add: () => void;
  trash: () => void;
}) {
  const outgoingLinks = entity.relations.length;

  function showMenu(event: MouseEvent<HTMLButtonElement>): void {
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
    <li className="tc-story-card" data-entity-id={entity.id}>
      <button type="button" className="tc-story-card-main" onClick={open}>
        <span className="tc-story-card-heading">
          <TypeTile typeId={entity.type} size="large" />
          <span className="tc-story-card-title">
            <span className="tc-row-title">{entity.title}</span>
            <span className="tc-row-type">{typeLabel}</span>
          </span>
        </span>
        <span className="tc-row-meta">
          <span>
            Updated{' '}
            <time dateTime={entity.updatedAt}>
              {dateFormatter.format(new Date(entity.updatedAt))}
            </time>
          </span>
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
      </button>
      <button
        type="button"
        className="tc-row-menu tc-icon-button"
        aria-label={`Actions for ${entity.title}`}
        onClick={showMenu}
      >
        <Icon name="more-horizontal" />
      </button>
    </li>
  );
}
