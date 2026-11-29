import type { Entity } from '../domain/entity';
import { titleFromPath } from '../shared/note-path';
import type { EntityRelation } from '../domain/entity-relation';

export interface OutgoingRelation {
  relation: EntityRelation;
  target: Entity | undefined;
}

export interface IncomingRelation {
  relation: EntityRelation;
  source: Entity;
}

function pathsAt(
  paths: ReadonlyMap<string, unknown> | ReadonlySet<string>,
  path: string,
  includeDescendants: boolean,
): string[] {
  if (!includeDescendants) return paths.has(path) ? [path] : [];
  const prefix = path + '/';
  return [...paths.keys()].filter(
    (candidate) => candidate === path || candidate.startsWith(prefix),
  );
}

interface NoteIdentity {
  ids: readonly string[];
  entity?: Entity;
}

/** Disposable projection. Every path claiming an ID participates in conflict detection. */
export class EntityIndex {
  private notesByPath = new Map<string, NoteIdentity>();
  private pathsById = new Map<string, Set<string>>();
  private sourcesByTarget = new Map<string, Set<string>>();
  private deletedIds = new Set<string>();
  private unreadable = new Set<string>();
  private listeners = new Set<() => void>();
  private inbox: readonly Entity[] | undefined;
  private ready = false;
  private scanning = false;

  getById(id: string): Entity | undefined {
    const paths = this.pathsById.get(id);
    if (paths?.size !== 1) return undefined;
    const path = paths.values().next().value!;
    return this.notesByPath.get(path)?.entity;
  }

  requireEntity(id: string): Entity {
    const conflict = this.describeConflict(id);
    if (conflict) throw new Error(conflict);
    if (this.scanning) throw new Error('Thoughtcraft is still checking note identities.');
    const entity = this.getById(id);
    if (!entity) throw new Error('This entity note is no longer available.');
    return entity;
  }

  describeConflict(id: string): string | undefined {
    const paths = this.pathsById.get(id);
    if (!paths || paths.size < 2) return undefined;
    return `Duplicate Thoughtcraft ID ${id}: ${[...paths].sort().join(', ')}. Review these notes in Obsidian before using this entity.`;
  }

  describeConflicts(): string[] {
    const conflicts: string[] = [];
    for (const id of this.pathsById.keys()) {
      const message = this.describeConflict(id);
      if (message) conflicts.push(message);
    }
    return conflicts;
  }

  isConfirmedDeleted(id: string): boolean {
    return this.deletedIds.has(id);
  }

  getByPath(path: string): Entity | undefined {
    return this.notesByPath.get(path)?.entity;
  }

  getAll(): readonly Entity[] {
    const available: Entity[] = [];
    for (const { entity } of this.notesByPath.values()) {
      if (entity && this.pathsById.get(entity.id)?.size === 1) available.push(entity);
    }
    return available;
  }

  *configurationReferences(): Iterable<Pick<Entity, 'type' | 'workspaceId'>> {
    for (const { entity } of this.notesByPath.values()) {
      if (entity) yield entity;
    }
  }

  getOutgoingRelations(entityId: string): readonly OutgoingRelation[] {
    const entity = this.getById(entityId);
    return (entity?.relations ?? []).map((relation) => ({
      relation,
      target: this.getById(relation.targetEntityId),
    }));
  }

  getIncomingRelations(entityId: string): readonly IncomingRelation[] {
    const incoming: IncomingRelation[] = [];

    for (const path of this.sourcesByTarget.get(entityId) ?? []) {
      const source = this.getByPath(path);
      // Track path claims even when their source UUID is currently ambiguous.
      if (!source || this.pathsById.get(source.id)?.size !== 1) continue;
      for (const relation of source.relations) {
        if (relation.targetEntityId === entityId) {
          incoming.push({ relation, source });
        }
      }
    }

    return incoming;
  }

  canResolveLinks(): boolean {
    return this.ready && this.unreadable.size === 0;
  }

  setReadFailure(path: string, failed: boolean): void {
    const before = this.canResolveLinks();
    if (failed) this.unreadable.add(path);
    else this.unreadable.delete(path);
    if (before !== this.canResolveLinks()) this.emit();
  }

  isReady(): boolean {
    return this.ready;
  }

  beginScan(): void {
    this.scanning = true;
    this.ready = false;
  }

  markReady(): void {
    this.scanning = false;
    this.ready = true;
    this.emit();
  }

  getInbox = (): readonly Entity[] => {
    this.inbox ??= Object.freeze(
      this.getAll()
        .filter((entity) => entity.type === 'idea' && entity.status === 'inbox')
        .sort((first, second) => {
          const dateDifference = Date.parse(second.createdAt) - Date.parse(first.createdAt);
          return dateDifference || first.id.localeCompare(second.id);
        }),
    );
    return this.inbox;
  };

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  };

  upsert(entity: Entity): void {
    const previous = this.getByPath(entity.filePath);
    if (
      previous &&
      Object.keys(previous).length === Object.keys(entity).length &&
      Object.keys(entity).every((key) => {
        const field = key as keyof Entity;
        return previous[field] === entity[field];
      })
    ) {
      return;
    }

    this.setNote(entity.filePath, { ids: [entity.id], entity: Object.freeze({ ...entity }) });
    this.emit();
  }

  markUnavailable(path: string, known?: string | readonly string[]): void {
    const previous = this.notesByPath.get(path);
    const ids = typeof known === 'string' ? [known] : (known ?? previous?.ids ?? []);
    if (!ids.length) return;
    if (
      previous &&
      !previous.entity &&
      ids.length === previous.ids.length &&
      ids.every((id) => previous.ids.includes(id))
    )
      return;
    this.setNote(path, { ids });
    this.emit();
  }

  forgetPath(path: string): void {
    // Removing metadata from a readable note is not a vault deletion.
    if (this.detachNote(path)) this.emit();
  }

  removePath(path: string, includeDescendants = true): void {
    const before = this.canResolveLinks();
    for (const candidate of pathsAt(this.unreadable, path, includeDescendants)) {
      this.unreadable.delete(candidate);
    }
    let changed = before !== this.canResolveLinks();
    for (const candidate of pathsAt(this.notesByPath, path, includeDescendants)) {
      const note = this.detachNote(candidate)!;
      const [id] = note.ids;
      if (id && note.ids.length === 1 && !this.pathsById.has(id)) this.deletedIds.add(id);
      changed = true;
    }
    if (changed) this.emit();
  }

  renamePath(oldPath: string, newPath: string, includeDescendants = true): void {
    const unreadable = pathsAt(this.unreadable, oldPath, includeDescendants);
    for (const path of unreadable) {
      this.unreadable.delete(path);
      const target = newPath + path.slice(oldPath.length);
      if (/\.md$/i.test(target)) this.unreadable.add(target);
    }
    const moved = pathsAt(this.notesByPath, oldPath, includeDescendants);
    for (const path of moved) {
      const note = this.detachNote(path);
      const filePath = newPath + path.slice(oldPath.length);
      if (!note || !/\.md$/i.test(filePath)) continue;
      const entity = note.entity
        ? Object.freeze({ ...note.entity, filePath, title: titleFromPath(filePath) })
        : undefined;
      this.setNote(filePath, { ids: note.ids, entity });
    }
    if (moved.length || unreadable.length) this.emit();
  }

  private setNote(path: string, note: NoteIdentity): void {
    this.detachNote(path);
    this.notesByPath.set(path, note);
    for (const id of note.ids) {
      let paths = this.pathsById.get(id);
      if (!paths) {
        paths = new Set();
        this.pathsById.set(id, paths);
      }
      paths.add(path);
      this.deletedIds.delete(id);
    }
    for (const { targetEntityId } of note.entity?.relations ?? []) {
      let sources = this.sourcesByTarget.get(targetEntityId);
      if (!sources) {
        sources = new Set();
        this.sourcesByTarget.set(targetEntityId, sources);
      }
      sources.add(path);
    }
  }

  private detachNote(path: string): NoteIdentity | undefined {
    const note = this.notesByPath.get(path);
    if (!note) return undefined;
    this.notesByPath.delete(path);
    for (const id of note.ids) {
      const paths = this.pathsById.get(id)!;
      paths.delete(path);
      if (!paths.size) this.pathsById.delete(id);
    }
    for (const { targetEntityId } of note.entity?.relations ?? []) {
      const sources = this.sourcesByTarget.get(targetEntityId);
      sources?.delete(path);
      if (sources?.size === 0) this.sourcesByTarget.delete(targetEntityId);
    }
    return note;
  }

  private emit(): void {
    this.inbox = undefined;
    // The scan updates identities synchronously. Views observe the completed inventory.
    if (this.scanning) return;
    for (const listener of this.listeners) {
      listener();
    }
  }
}
