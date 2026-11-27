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

interface NoteIdentity {
  id: string;
  entity?: Entity;
}

/** Disposable projection. Every path claiming an ID participates in conflict detection. */
export class EntityIndex {
  private notesByPath = new Map<string, NoteIdentity>();
  private pathsById = new Map<string, Set<string>>();
  private deletedIds = new Set<string>();
  private listeners = new Set<() => void>();
  private inbox: readonly Entity[] = Object.freeze([]);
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
    for (const { id, entity } of this.notesByPath.values()) {
      if (entity && this.pathsById.get(id)?.size === 1) available.push(entity);
    }
    return available;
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

    // M2 favors a direct scan over maintaining a second relationship index.
    for (const source of this.getAll()) {
      for (const relation of source.relations) {
        if (relation.targetEntityId === entityId) {
          incoming.push({ relation, source });
        }
      }
    }

    return incoming;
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

  getInbox = (): readonly Entity[] => this.inbox;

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
      Object.keys(entity).every((key) => {
        const field = key as keyof Entity;
        return previous[field] === entity[field];
      })
    ) {
      return;
    }

    this.setNote(entity.filePath, { id: entity.id, entity: Object.freeze({ ...entity }) });
    this.emit();
  }

  markUnavailable(path: string, knownId = this.notesByPath.get(path)?.id): void {
    if (!knownId) return;
    const previous = this.notesByPath.get(path);
    if (previous?.id === knownId && !previous.entity) return;
    this.setNote(path, { id: knownId });
    this.emit();
  }

  forgetPath(path: string): void {
    // Removing metadata from a readable note is not a vault deletion.
    if (this.detachNote(path)) this.emit();
  }

  removePath(path: string): void {
    let changed = false;
    for (const [candidate, note] of this.notesByPath) {
      if (candidate !== path && !candidate.startsWith(path + '/')) continue;
      this.detachNote(candidate);
      if (!this.pathsById.has(note.id)) this.deletedIds.add(note.id);
      changed = true;
    }
    if (changed) this.emit();
  }

  renamePath(oldPath: string, newPath: string): void {
    const moved = [...this.notesByPath].filter(
      ([path]) => path === oldPath || path.startsWith(oldPath + '/'),
    );
    for (const [path, note] of moved) {
      this.detachNote(path);
      const filePath = newPath + path.slice(oldPath.length);
      if (!/\.md$/i.test(filePath)) continue;
      const entity = note.entity
        ? Object.freeze({ ...note.entity, filePath, title: titleFromPath(filePath) })
        : undefined;
      this.setNote(filePath, { id: note.id, entity });
    }
    if (moved.length) this.emit();
  }

  private setNote(path: string, note: NoteIdentity): void {
    const previous = this.notesByPath.get(path);
    if (previous && previous.id !== note.id) this.detachNote(path);
    this.notesByPath.set(path, note);

    let paths = this.pathsById.get(note.id);
    if (!paths) {
      paths = new Set();
      this.pathsById.set(note.id, paths);
    }
    paths.add(path);
    this.deletedIds.delete(note.id);
  }

  private detachNote(path: string): boolean {
    const note = this.notesByPath.get(path);
    if (!note) return false;
    this.notesByPath.delete(path);
    const paths = this.pathsById.get(note.id)!;
    paths.delete(path);
    if (!paths.size) this.pathsById.delete(note.id);
    return true;
  }

  private emit(): void {
    const inboxEntities = this.getAll()
      .filter((entity) => entity.type === 'idea' && entity.status === 'inbox')
      .sort((first, second) => {
        const dateDifference = Date.parse(second.createdAt) - Date.parse(first.createdAt);
        return dateDifference || first.id.localeCompare(second.id);
      });

    this.inbox = Object.freeze(inboxEntities);

    for (const listener of this.listeners) {
      listener();
    }
  }
}
