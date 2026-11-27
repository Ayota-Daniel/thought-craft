import { isDeepStrictEqual } from './equality';
import { EntityTypeRegistry } from '../../application/entity-type-registry';
import { isRecord } from '../../shared/record';
import { inspectNote, type NoteInspection, type NoteSnapshot } from './note';
import { readYamlMapping } from './markdown';
import type { NativeType, PropertyKeyChoice } from './properties';

export interface VaultSnapshot {
  notes: readonly NoteSnapshot[];
  // null means the plugin configuration file is confirmed absent.
  configuration: string | null;
  propertyTypes?: Readonly<Record<string, string>>;
  complete: boolean;
}

export interface PlannedNote {
  path: string;
  state: NoteInspection['state'];
  before: string | null;
  issues: readonly string[];
  after?: string;
}

export interface MigrationPlan {
  version: 2;
  notes: readonly PlannedNote[];
  configuration: string | null;
  propertyTypes?: Readonly<Record<string, string>>;
  blockers: readonly string[];
}

export function isMarkdownPath(path: string): boolean {
  return (
    /\.md$/i.test(path) &&
    !path.includes('\\') &&
    path.split('/').every((part) => part && part !== '.' && part !== '..')
  );
}

function readRegistry(configuration: string | null): EntityTypeRegistry {
  if (configuration === null) return new EntityTypeRegistry();
  const data: unknown = JSON.parse(configuration);
  if (!isRecord(data) || !isDeepStrictEqual(data, readYamlMapping(configuration))) {
    throw new Error('data.json must be an unambiguous mapping.');
  }
  const version = data.configVersion;
  if (
    version !== undefined &&
    (typeof version !== 'number' || !Number.isInteger(version) || version < 0 || version > 8)
  ) {
    throw new Error('Unsupported configuration version.');
  }
  const registry = new EntityTypeRegistry(data.entityTypes);
  if (registry.issues.length) throw new Error(registry.issues.join(' '));
  return registry;
}

function storageType(value: unknown): NativeType | 'unknown' {
  if (typeof value === 'string') return 'text';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'boolean') return 'checkbox';
  return 'unknown';
}

export function planMigration(
  snapshot: VaultSnapshot,
  choices: readonly PropertyKeyChoice[] = [],
): MigrationPlan {
  const blockers: string[] = [];
  const claimedPaths = new Map<string, string[]>();
  const usage = new Map<string, Set<NativeType | 'unknown'>>();
  const paths = new Set<string>();
  let registry: EntityTypeRegistry | undefined;

  if (!snapshot.complete) blockers.push('Vault inventory is incomplete.');
  try {
    registry = readRegistry(snapshot.configuration);
  } catch (error) {
    blockers.push(
      `Configuration unreadable: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  function recordUsage(key: string, type: NativeType | 'unknown'): void {
    const lower = key.toLowerCase();
    let types = usage.get(lower);
    if (!types) {
      types = new Set();
      usage.set(lower, types);
    }
    types.add(type);
  }

  for (const [key, type] of Object.entries(snapshot.propertyTypes ?? {})) {
    const supported = type === 'text' || type === 'number' || type === 'checkbox';
    recordUsage(key, supported ? type : 'unknown');
  }

  const inspections = snapshot.notes.map((note) => {
    if (!isMarkdownPath(note.path) || paths.has(note.path))
      blockers.push(`Invalid or duplicate path: ${note.path}`);
    paths.add(note.path);

    const inspection = inspectNote(note, { getType: (id) => registry?.get(id), choices });
    if (inspection.state === 'unavailable' || inspection.state === 'invalid') {
      blockers.push(`Cannot verify note identities at ${note.path}.`);
    }
    for (const id of inspection.claims) {
      const existing = claimedPaths.get(id) ?? [];
      claimedPaths.set(id, [...existing, note.path]);
    }
    for (const [key, value] of Object.entries(inspection.markdown?.fields ?? {})) {
      recordUsage(key, storageType(value));
    }
    for (const { key, type } of inspection.nativeClaims ?? []) recordUsage(key, type);
    return inspection;
  });

  const notes: PlannedNote[] = snapshot.notes.map((note, index) => {
    const inspection = inspections[index]!;
    const issues = inspection.issue ? [inspection.issue] : [];
    for (const id of inspection.claims) {
      const paths = claimedPaths.get(id)!;
      if (paths.length > 1) issues.push(`Duplicate UUID ${id}: ${paths.join(', ')}.`);
    }
    for (const { key } of inspection.nativeClaims ?? []) {
      const types = usage.get(key.toLowerCase())!;
      if (types.size > 1)
        issues.push(
          `Incompatible vault-wide types for ${key}: ${[...types].sort().join(', ')}. Consider ${key}_2 if it is free.`,
        );
    }
    const planned: PlannedNote = {
      path: note.path,
      state: inspection.state,
      before: note.text,
      issues,
    };
    if (inspection.preview !== undefined && !issues.length) planned.after = inspection.preview;
    return planned;
  });

  return {
    version: 2,
    configuration: snapshot.configuration,
    propertyTypes: snapshot.propertyTypes && { ...snapshot.propertyTypes },
    notes,
    blockers,
  };
}

export interface MigrationBackup {
  configuration: string | null;
  originals: readonly { path: string; text: string }[];
}

export function backupFromPlan(plan: MigrationPlan): MigrationBackup {
  return {
    configuration: plan.configuration,
    originals: plan.notes.flatMap(({ path, before, after }) =>
      before !== null && after !== undefined ? [{ path, text: before }] : [],
    ),
  };
}

/** Compares the full read set before resuming. It never applies the returned operations. */
export function checkResume(plan: MigrationPlan, live: VaultSnapshot, backup: MigrationBackup) {
  const blockers = [...plan.blockers];
  if (!live.complete) blockers.push('Live inventory is incomplete.');
  if (plan.configuration !== live.configuration || plan.configuration !== backup.configuration) {
    blockers.push('Configuration changed or backup does not match.');
  }

  if (!isDeepStrictEqual(plan.propertyTypes ?? {}, live.propertyTypes ?? {})) {
    blockers.push('Native property types changed.');
  }

  const liveByPath = new Map(live.notes.map(({ path, text }) => [path, text]));
  if (liveByPath.size !== live.notes.length || liveByPath.size !== plan.notes.length) {
    blockers.push('Vault paths changed.');
  }

  const savedOriginals = new Map(backup.originals.map(({ path, text }) => [path, text]));
  const pending: string[] = [];
  const applied: string[] = [];
  for (const note of plan.notes) {
    const current = liveByPath.get(note.path);
    if (note.after !== undefined && savedOriginals.get(note.path) !== note.before) {
      blockers.push(`Missing or mismatched backup: ${note.path}.`);
    }
    if (current === note.before) {
      if (note.after !== undefined) pending.push(note.path);
    } else if (note.after !== undefined && current === note.after) {
      applied.push(note.path);
    } else {
      blockers.push(`Note moved, disappeared, or changed: ${note.path}.`);
    }
  }

  return { blockers, pending: blockers.length ? [] : pending, applied };
}
