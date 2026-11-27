import { TFile, type App } from 'obsidian';
import type { Entity } from '../../domain/entity';
import type { EntityIndex } from '../entity-index';
import { isDeepStrictEqual } from './equality';
import { verifiedWikiLink } from './relation-links';

export function projectObsidianLinks(app: App, index: EntityIndex, source: Entity) {
  const projections = source.relations.map((relation) => {
    const conflict = index.describeConflict(relation.targetEntityId);
    if (conflict) return { id: relation.id, issue: conflict };
    const target = index.getById(relation.targetEntityId);
    if (!index.canResolveLinks() || !target) {
      return { id: relation.id, issue: 'Native link unavailable. The UUID relation is preserved.' };
    }
    const file = app.vault.getAbstractFileByPath(target.filePath);
    if (!(file instanceof TFile)) return { id: relation.id, issue: 'Target note is unavailable.' };
    const text = app.metadataCache.fileToLinktext(file, source.filePath);
    const destination = app.metadataCache.getFirstLinkpathDest(text, source.filePath);
    const wikiLink = verifiedWikiLink(text, destination === file);
    return wikiLink
      ? { id: relation.id, wikiLink }
      : { id: relation.id, issue: 'The native link cannot be resolved uniquely from this note.' };
  });
  const links = [...new Set(projections.flatMap((projection) => projection.wikiLink ?? []))];
  const diverges =
    source.publishedLinks !== undefined &&
    (projections.some((projection) => projection.issue) ||
      !isDeepStrictEqual(source.publishedLinks, links));
  return { projections, diverges };
}

export type ObsidianLinkPreview = ReturnType<typeof projectObsidianLinks>;
