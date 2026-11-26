import type { Entity } from '../../domain/entity';
import type { InboxSort } from '../../application/inbox-query';

export interface InboxGroup {
  /** Visible heading; empty when the list is shown without headings. */
  label: string;
  entities: Entity[];
}

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const monthFormatter = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });

/** Month labels are reused: the Inbox regroups its page on every index change. */
const monthLabels = new Map<string, string>();

function monthLabel(timestamp: number): string {
  const date = new Date(timestamp);
  const key = `${date.getFullYear()}-${date.getMonth()}`;
  let label = monthLabels.get(key);
  if (label === undefined) {
    label = monthFormatter.format(date);
    monthLabels.set(key, label);
  }
  return label;
}

function calendarDay(timestamp: number): number {
  const date = new Date(timestamp);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_IN_MS;
}

function dateUsedBySort(entity: Entity, sort: InboxSort): string {
  return sort === 'updated' ? entity.updatedAt : entity.createdAt;
}

/** Human label for a date relative to today, coarse enough to keep groups short. */
export function dayGroupLabel(isoDate: string, now: number): string {
  const timestamp = Date.parse(isoDate);
  if (Number.isNaN(timestamp)) {
    return 'Unknown date';
  }

  const daysAgo = calendarDay(now) - calendarDay(timestamp);
  if (daysAgo < 0) return 'Upcoming';
  if (daysAgo === 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  if (daysAgo <= 7) return 'Previous 7 days';
  return monthLabel(timestamp);
}

/**
 * Splits an already sorted page into consecutive date groups. Only date sorts
 * are grouped; alphabetical sorts keep a single list. Order is never changed.
 */
export function groupInboxPage(
  entities: readonly Entity[],
  sort: InboxSort,
  now = Date.now(),
): InboxGroup[] {
  const groupsByDate = sort === 'newest' || sort === 'oldest' || sort === 'updated';
  if (!groupsByDate) {
    return [{ label: '', entities: [...entities] }];
  }

  const groups: InboxGroup[] = [];
  for (const entity of entities) {
    const label = dayGroupLabel(dateUsedBySort(entity, sort), now);
    const current = groups[groups.length - 1];

    if (current && current.label === label) {
      current.entities.push(entity);
    } else {
      groups.push({ label, entities: [entity] });
    }
  }
  return groups;
}
