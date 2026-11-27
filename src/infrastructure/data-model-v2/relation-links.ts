import { isDeepStrictEqual } from './equality';
import type { EntityRelation } from '../../domain/entity-relation';
import { isMarkdownPath } from './migration';

export interface LinkTarget {
  // Ordinary notes participate in path resolution without claiming an ID.
  id?: string;
  path: string;
  readable: boolean;
}

export interface LinkInventory {
  targets: readonly LinkTarget[];
  complete: boolean;
}

export interface LinkProjection {
  relationId: string;
  state: 'resolved' | 'ambiguous' | 'unavailable' | 'missing' | 'unknown' | 'unrepresentable';
  paths: readonly string[];
  wikiLink?: string;
}

function simpleWikiLink(path: string, inventory: LinkInventory): string | undefined {
  if (!isMarkdownPath(path) || path !== path.trim() || /[#[\]|^\r\n]/.test(path)) {
    return undefined;
  }
  if (
    !path.includes('/') &&
    inventory.targets.some(
      (target) =>
        target.path !== path && target.path.split('/').pop()?.toLowerCase() === path.toLowerCase(),
    )
  ) {
    return undefined;
  }
  return `[[${path}]]`;
}

export function projectRelationLinks(
  relations: readonly EntityRelation[],
  inventory: LinkInventory,
): LinkProjection[] {
  return relations.map((relation) => {
    const candidates = inventory.targets.filter(
      (target) => target.id?.toLowerCase() === relation.targetEntityId.toLowerCase(),
    );
    const paths = candidates.map((target) => target.path).sort();
    const relationId = relation.id;
    if (candidates.length > 1) return { relationId, paths, state: 'ambiguous' };
    const target = candidates[0];
    if (target && !target.readable) return { relationId, paths, state: 'unavailable' };
    if (!inventory.complete) return { relationId, paths, state: 'unknown' };
    if (!target) return { relationId, paths, state: 'missing' };
    const wikiLink = simpleWikiLink(target.path, inventory);
    if (!wikiLink) return { relationId, paths, state: 'unrepresentable' };
    return { relationId, paths, state: 'resolved', wikiLink };
  });
}

/** A proposal only. An existing list requires a verifiable last-published value. */
export function proposeManagedLinks(
  projected: readonly LinkProjection[],
  current: unknown,
  lastPublished?: readonly string[],
): { values?: string[]; issue?: string } {
  if (projected.some((link) => link.state !== 'resolved' || !link.wikiLink)) {
    return { issue: 'Unresolved target. Keep the published list and every UUID relation.' };
  }
  if (!isDeepStrictEqual(current, lastPublished)) {
    return {
      issue: 'Existing links changed or ownership cannot be verified. Keep the list for review.',
    };
  }
  return { values: [...new Set(projected.map((link) => link.wikiLink!))] };
}

/** Format only the link that the host resolved back to the same file. */
export function verifiedWikiLink(linkText: string, verified: boolean): string | undefined {
  if (!verified || !linkText.trim() || /[#[\]|^\r\n]/.test(linkText)) return undefined;
  return `[[${linkText}]]`;
}
