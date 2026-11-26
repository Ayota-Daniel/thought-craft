import type { Entity } from '../../domain/entity';
import { toneForIdentifier, type Tone } from '../shared/type-presentation';

/** The loom never shows more columns than this; extra selections are listed as a count. */
export const MAX_LOOM_COLUMNS = 6;

export interface LoomThread {
  id: string;
  title: string;
  tone: Tone;
  /** IDs of placed scenes associated with this thread, in narrative order. */
  sceneIds: readonly string[];
  /** IDs of unplaced scenes associated with this thread; they get knots but no lines. */
  unplacedSceneIds: readonly string[];
}

/**
 * One column cell beside a scene row.
 * - knot: the scene has a real association with the thread.
 * - lineAbove / lineBelow: the thread continues to an earlier / later associated scene.
 * A gap between two associations is only drawn as a line; it means nothing narratively.
 */
export interface LoomCell {
  threadId: string;
  title: string;
  tone: Tone;
  knot: boolean;
  lineAbove: boolean;
  lineBelow: boolean;
}

export function loomThread(
  entity: Entity,
  sceneIds: readonly string[],
  unplacedSceneIds: readonly string[] = [],
): LoomThread {
  return {
    id: entity.id,
    title: entity.title,
    tone: toneForIdentifier(entity.id),
    sceneIds,
    unplacedSceneIds,
  };
}

/** Cells for a scene outside the narrative order: knots only, never lines. */
export function unplacedLoomCells(sceneId: string, threads: readonly LoomThread[]): LoomCell[] {
  return threads.map((thread) => ({
    threadId: thread.id,
    title: thread.title,
    tone: thread.tone,
    knot: thread.unplacedSceneIds.includes(sceneId),
    lineAbove: false,
    lineBelow: false,
  }));
}

/**
 * Builds the cells of every placed scene for the visible loom columns.
 * `narrativeOrder` is the existing Plot sequence; nothing is reordered here.
 */
export function buildLoom(
  narrativeOrder: readonly Entity[],
  threads: readonly LoomThread[],
): Map<string, LoomCell[]> {
  const positions = new Map<string, number>();
  narrativeOrder.forEach((scene, index) => positions.set(scene.id, index));

  const ranges = threads.map((thread) => {
    const indexes = thread.sceneIds
      .map((id) => positions.get(id))
      .filter((index): index is number => index !== undefined);
    const members = new Set(thread.sceneIds);
    return {
      thread,
      members,
      first: indexes.length ? Math.min(...indexes) : -1,
      last: indexes.length ? Math.max(...indexes) : -1,
    };
  });

  const cells = new Map<string, LoomCell[]>();
  narrativeOrder.forEach((scene, index) => {
    const row = ranges.map(({ thread, members, first, last }) => {
      const withinRange = first !== -1 && index >= first && index <= last;
      return {
        threadId: thread.id,
        title: thread.title,
        tone: thread.tone,
        knot: members.has(scene.id),
        lineAbove: withinRange && index > first,
        lineBelow: withinRange && index < last,
      };
    });
    cells.set(scene.id, row);
  });
  return cells;
}
