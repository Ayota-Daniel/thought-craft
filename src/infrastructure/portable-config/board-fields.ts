import { isRecord } from '../../shared/record';

function withOriginal(original: unknown, next: unknown): unknown {
  return isRecord(original) && isRecord(next) ? { ...original, ...next } : next;
}

function matchRecords(original: unknown[], key: string) {
  return new Map(
    original.flatMap((row) =>
      isRecord(row) && typeof row[key] === 'string' ? [[row[key], row] as const] : [],
    ),
  );
}

/** Board projections know geometry. Preserve foreign fields on records that still exist. */
export function preserveBoardFields(previous: unknown, proposed: unknown): unknown {
  if (!Array.isArray(previous) || !Array.isArray(proposed)) return proposed;
  const retained = new Set(proposed);
  const originals = new Set(previous);
  // The registry passes unreadable rows through by reference, including duplicate IDs.
  const boards = matchRecords(
    previous.filter((row) => !retained.has(row)),
    'workspaceId',
  );
  return proposed.map((row: unknown) => {
    if (originals.has(row)) return row;
    if (!isRecord(row) || typeof row.workspaceId !== 'string') return row;
    const before = boards.get(row.workspaceId);
    if (!before || !isRecord(before.nodes) || !isRecord(row.nodes)) return row;
    const positions = new Map(
      Object.entries(before.nodes).map(([id, value]) => [id.toLowerCase(), value]),
    );
    const nodes = Object.fromEntries(
      Object.entries(row.nodes).map(([id, value]) => [
        id,
        withOriginal(positions.get(id.toLowerCase()), value),
      ]),
    );
    const groups = matchRecords(Array.isArray(before.groups) ? before.groups : [], 'id');
    return {
      ...before,
      ...row,
      nodes,
      viewport: withOriginal(before.viewport, row.viewport),
      groups: Array.isArray(row.groups)
        ? row.groups.map((group: unknown) =>
            isRecord(group) && typeof group.id === 'string'
              ? withOriginal(groups.get(group.id), group)
              : group,
          )
        : row.groups,
    };
  });
}
