import { join } from 'node:path';
import { lstat } from 'node:fs/promises';
import { EntityTypeRegistry } from '../../src/application/entity-type-registry';
import {
  backupFromPlan,
  checkResume,
  isMarkdownPath,
  planMigration,
  type MigrationBackup,
  type MigrationPlan,
} from '../../src/infrastructure/data-model-v2/migration';
import { isDeepStrictEqual } from '../../src/infrastructure/data-model-v2/equality';
import { readMarkdown } from '../../src/infrastructure/data-model-v2/markdown';
import {
  parseKeyChoices,
  readNativeProperties,
  type PropertyKeyChoice,
} from '../../src/infrastructure/data-model-v2/properties';
import {
  assertExactPath,
  atomicFixtureWrite,
  lockFixture,
  readFixture,
  readUtf8,
  seedFixture,
  sha256,
  type FixtureSession,
} from './fixture-store';

interface FixturePlan extends MigrationPlan {
  choices: readonly PropertyKeyChoice[];
}

interface Journal {
  fixtureId: string;
  planHash: string;
  configurationHash: string | null;
  notes: { path: string; uuid: string; before: string; after: string }[];
}

const planName = 'plan.json';
const backupName = 'originals.json';
const journalName = 'journal.json';

async function readControl(session: FixtureSession, name: string): Promise<string | null> {
  const path = join(session.control, name);
  try {
    await assertExactPath(path);
    return await readUtf8(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

function describeJournal(session: FixtureSession, rawPlan: string, plan: MigrationPlan): Journal {
  return {
    fixtureId: session.id,
    planHash: sha256(rawPlan),
    configurationHash: plan.configuration === null ? null : sha256(plan.configuration),
    notes: plan.notes.flatMap(({ path, before, after }) =>
      after !== undefined && before !== null
        ? [
            {
              path,
              uuid: String(readMarkdown(after).fields.tc_id),
              before: sha256(before),
              after: sha256(after),
            },
          ]
        : [],
    ),
  };
}

export async function prepareFixturePlan(
  session: FixtureSession,
  choices: readonly PropertyKeyChoice[] = [],
): Promise<{ plan: MigrationPlan; token: string }> {
  return lockFixture(session, async () => {
    if (await readControl(session, journalName))
      throw new Error('The fixture already has a migration journal.');
    const snapshot = await readFixture(session);
    const plan: FixturePlan = { ...planMigration(snapshot, choices), choices };
    const text = JSON.stringify(plan, null, 2) + '\n';
    await atomicFixtureWrite(
      join(session.control, planName),
      text,
      await readControl(session, planName),
    );
    return { plan, token: sha256(text) };
  });
}

function assertFixturePlan(plan: FixturePlan): void {
  const choices = parseKeyChoices(JSON.stringify(plan.choices));
  const expected = planMigration(
    {
      notes: plan.notes.map(({ path, before: text }) => ({ path, text })),
      configuration: plan.configuration,
      propertyTypes: plan.propertyTypes,
      complete: true,
    },
    choices,
  );
  if (!isDeepStrictEqual(plan, JSON.parse(JSON.stringify({ ...expected, choices })))) {
    throw new Error('Plan content does not match the verified conversion. Generate a new plan.');
  }
  const blocker = plan.blockers[0];
  if (blocker) throw new Error(blocker);
  const affected = plan.notes.find((note) => note.issues.length);
  if (affected) throw new Error(`${affected.path}: ${affected.issues.join(' ')}`);
  const configuration = plan.configuration ? JSON.parse(plan.configuration) : {};
  const registry = new EntityTypeRegistry(configuration.entityTypes);
  for (const row of plan.notes) {
    if (!isMarkdownPath(row.path)) throw new Error('Unsafe planned path.');
    const text = row.after ?? row.before;
    if (text === null) continue;
    const { fields } = readMarkdown(text);
    if (fields.tc_data_version !== 2) continue;
    const type = registry.get(String(fields.tc_type));
    const { claims } = readNativeProperties(fields, type);
    for (const claim of claims) {
      if (row.after !== undefined && plan.propertyTypes?.[claim.key] !== claim.type) {
        throw new Error(`No verified fixture type for ${claim.key}.`);
      }
    }
    for (const [key, mapped] of Object.entries(fields.tc_schema_keys ?? {})) {
      const definition = type?.properties.find((property) => property.key === key);
      if (!definition || mapped !== (definition.markdownKey ?? definition.key)) {
        throw new Error(
          `Confirm the binding for ${String(fields.tc_type)}/${key} in the fixture schema before planning.`,
        );
      }
    }
  }
}

function checkBackup(plan: MigrationPlan, raw: string): MigrationBackup {
  const backup: MigrationBackup = JSON.parse(raw);
  if (!isDeepStrictEqual(backup, backupFromPlan(plan))) {
    throw new Error('Backup is missing original bytes or has been changed.');
  }
  return backup;
}

type Direction = 'apply' | 'restore' | 'restore-copy';

interface FixtureFaults {
  beforeBackup?: () => void;
  beforeWrite?: (path: string) => Promise<void>;
  afterWrite?: (path: string) => void;
}

export async function executeFixturePlan(
  session: FixtureSession,
  direction: Direction,
  token: string,
  faults?: FixtureFaults,
): Promise<{ written: string[]; restored?: FixtureSession }> {
  return lockFixture(session, async () => {
    const rawPlan = await readControl(session, planName);
    if (!rawPlan || sha256(rawPlan) !== token)
      throw new Error('Explicit confirmation of the current plan SHA-256 is required.');
    const plan: FixturePlan = JSON.parse(rawPlan);
    assertFixturePlan(plan);
    const journal = describeJournal(session, rawPlan, plan);
    const expectedJournal = JSON.stringify(journal, null, 2) + '\n';
    const onDiskJournal = await readControl(session, journalName);
    let backupRaw = await readControl(session, backupName);

    if (onDiskJournal !== null && onDiskJournal !== expectedJournal) {
      throw new Error('Journal does not match this fixture and plan.');
    }
    if (onDiskJournal === null && direction !== 'apply') {
      throw new Error('No verified migration journal to restore.');
    }
    if (onDiskJournal !== null && backupRaw === null)
      throw new Error('Migration backup is missing.');

    if (onDiskJournal === null) {
      const original = backupFromPlan(plan);
      const initial = checkResume(plan, await readFixture(session), original);
      if (initial.blockers.length || initial.applied.length) {
        throw new Error(initial.blockers[0] ?? 'Found converted notes without a journal.');
      }
      faults?.beforeBackup?.();
      if (backupRaw === null) {
        const text = JSON.stringify(original, null, 2) + '\n';
        await atomicFixtureWrite(join(session.control, backupName), text, null);
        backupRaw = await readControl(session, backupName);
      }
      if (backupRaw === null) throw new Error('Could not verify the fixture backup.');
      checkBackup(plan, backupRaw);
      await atomicFixtureWrite(join(session.control, journalName), expectedJournal, null);
    }

    const backup = checkBackup(plan, backupRaw!);
    if (direction === 'restore-copy') {
      const restored = await seedFixture(join(session.control, 'restored'), {
        notes: plan.notes.map(({ path, before: text }) => ({ path, text })),
        configuration: backup.configuration,
        propertyTypes: plan.propertyTypes,
        complete: true,
      });
      return { written: [], restored };
    }

    const written: string[] = [];
    for (const row of plan.notes) {
      if (row.after === undefined || row.before === null) continue;
      await faults?.beforeWrite?.(row.path);
      const diskBackup = await readControl(session, backupName);
      const diskJournal = await readControl(session, journalName);
      if (
        diskBackup !== backupRaw ||
        diskJournal !== expectedJournal ||
        (await readControl(session, planName)) !== rawPlan
      ) {
        throw new Error('Plan, backup or journal changed during the operation.');
      }
      const state = checkResume(plan, await readFixture(session), backup);
      if (state.blockers.length) throw new Error(state.blockers[0]);
      const paths = direction === 'apply' ? state.pending : state.applied;
      if (!paths.includes(row.path)) continue;

      const path = join(session.vault, row.path);
      await assertExactPath(path);
      if (!(await lstat(path)).isFile()) throw new Error('Target is not a fixture note.');
      const from = direction === 'apply' ? row.before : row.after;
      const to = direction === 'apply' ? row.after : row.before;
      await atomicFixtureWrite(path, to, from);
      if ((await readUtf8(path)) !== to) throw new Error(`Unexpected result at ${row.path}.`);
      written.push(row.path);
      faults?.afterWrite?.(row.path);
    }
    const final = checkResume(plan, await readFixture(session), backup);
    if (final.blockers.length || (direction === 'apply' ? final.pending : final.applied).length) {
      throw new Error(final.blockers[0] ?? 'Some fixture notes did not reach the expected state.');
    }
    return { written };
  });
}
