/* SPDX-License-Identifier: MPL-2.0 */

import type { Entity } from '../domain/entity';
import { sortEntities, type InboxSort } from './inbox-query';

export function queryCollection(
  entities: readonly Entity[],
  workspaceId: string,
  type: string,
  search = '',
  sort: InboxSort = 'updated',
): Entity[] {
  const titleSearch = search.trim().toLocaleLowerCase();
  return sortEntities(
    entities.filter(
      (entity) =>
        entity.workspaceId === workspaceId &&
        entity.type === type &&
        (!titleSearch || entity.title.toLocaleLowerCase().includes(titleSearch)),
    ),
    sort,
  );
}

export function countCollectionTypes(entities: readonly Entity[], workspaceId: string) {
  const counts = new Map<string, number>();
  for (const entity of entities) {
    if (entity.workspaceId === workspaceId)
      counts.set(entity.type, (counts.get(entity.type) ?? 0) + 1);
  }
  return counts;
}
