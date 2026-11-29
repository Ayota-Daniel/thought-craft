import type { ConfigIO } from './persistence';
import {
  activatedTechnical,
  archivedProjectPath,
  configText,
  defaultProjectPath,
  journalPath,
  parseConfig,
  prepareProject,
  readProject,
  readTechnical,
  splitConfiguration,
  validateProjectPath,
} from './model';

interface MigrationContents {
  version: 1;
  original: string | null;
  project: string;
  activation: string;
}
export interface PortableMigration extends MigrationContents {
  sha256: string;
}

export async function digest(text: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function sealed(contents: MigrationContents): Promise<PortableMigration> {
  return { ...contents, sha256: await digest(configText(contents)) };
}

async function expectedPlan(original: string | null, id: string): Promise<PortableMigration> {
  const { fields, pointer } = readTechnical(original);
  if (pointer) throw new Error('This configuration already points to a portable project.');
  const { project, activeWorkspaceId } = prepareProject(fields, id);
  return sealed({
    version: 1,
    original,
    project: configText(project),
    activation: activatedTechnical(
      { ...fields, activeWorkspaceId },
      { id, path: defaultProjectPath },
    ),
  });
}

export async function readMigrationJournal(text: string): Promise<PortableMigration> {
  // The large payloads are stored as strings. Only the envelope needs parsing at this point.
  const value = parseConfig(text, 'migration journal');
  if (
    value.version !== 1 ||
    (value.original !== null && typeof value.original !== 'string') ||
    typeof value.project !== 'string' ||
    typeof value.activation !== 'string' ||
    typeof value.sha256 !== 'string'
  ) {
    throw new Error('Invalid migration journal.');
  }
  const expected = await expectedPlan(value.original, readProject(value.project).id);
  if (configText(expected) !== text)
    throw new Error('Migration journal or backup differs from the verified plan.');
  return expected;
}

export async function planPortableMigration(
  io: ConfigIO,
  technicalPath: string,
  newId = globalThis.crypto.randomUUID(),
): Promise<PortableMigration> {
  const journal = await io.read(journalPath);
  if (journal !== null) return readMigrationJournal(journal);
  if ((await io.read(defaultProjectPath)) !== null || (await io.candidates()).length) {
    throw new Error('A portable project already exists. Select it explicitly.');
  }
  return expectedPlan(await io.read(technicalPath), newId);
}

async function expectText(io: ConfigIO, path: string, expected: string | null): Promise<void> {
  if ((await io.read(path)) !== expected)
    throw new Error(`${path} changed or failed verification.`);
}

async function commitActivation(
  io: ConfigIO,
  technicalPath: string,
  before: string | null,
  after: string,
): Promise<void> {
  await expectText(io, technicalPath, before);
  if (before === null) await io.create(technicalPath, after);
  else await io.replace(technicalPath, before, after);
  await expectText(io, technicalPath, after);
}

export async function applyPortableMigration(
  io: ConfigIO,
  technicalPath: string,
  plan: PortableMigration,
  confirmation: string,
): Promise<void> {
  if (plan.sha256 !== confirmation) throw new Error('Confirm the prepared migration digest.');
  const journalText = configText(plan);
  await readMigrationJournal(journalText);
  await expectText(io, archivedProjectPath, null);
  const technical = await io.read(technicalPath);
  const project = await io.read(defaultProjectPath);
  const journal = await io.read(journalPath);
  if (technical === plan.activation && project === plan.project && journal === journalText) return;
  if (
    technical !== plan.original ||
    (journal !== null && journal !== journalText) ||
    (project !== null && (journal === null || project !== plan.project))
  ) {
    throw new Error(
      'The configuration, backup or destination changed. Preserve the files and review the conflict.',
    );
  }
  if (journal === null) {
    if ((await io.candidates()).length)
      throw new Error('A portable project appeared after planning.');
    await io.create(journalPath, journalText);
  }
  await expectText(io, journalPath, journalText);
  await expectText(io, technicalPath, plan.original);
  if (project === null) await io.create(defaultProjectPath, plan.project);
  await expectText(io, defaultProjectPath, plan.project);
  await expectText(io, journalPath, journalText);
  if ((await io.candidates()).some((path) => path !== defaultProjectPath)) {
    throw new Error('Another portable project appeared before activation.');
  }
  await commitActivation(io, technicalPath, plan.original, plan.activation);
}

export async function restorePortableMigration(
  io: ConfigIO,
  technicalPath: string,
  confirmation: string,
): Promise<void> {
  const journalText = await io.read(journalPath);
  if (journalText === null) throw new Error('No verified migration journal.');
  const plan = await readMigrationJournal(journalText);
  if (plan.sha256 !== confirmation) throw new Error('Confirm the original migration digest.');
  if (plan.original === null)
    throw new Error('Restore into a separate copy when the original data.json was absent.');
  const technical = await io.read(technicalPath);
  const archived = await io.read(archivedProjectPath);
  const project = await io.read(defaultProjectPath);
  if (technical === plan.original && archived === plan.project && project === null) return;
  if (
    (technical !== plan.activation && technical !== plan.original) ||
    (archived === null ? project !== plan.project : archived !== plan.project || project !== null)
  ) {
    throw new Error('The files changed after migration. Restore the backup into a separate copy.');
  }
  if (archived === null) await io.move(defaultProjectPath, archivedProjectPath, plan.project);
  await expectText(io, defaultProjectPath, null);
  await expectText(io, archivedProjectPath, plan.project);
  await expectText(io, journalPath, journalText);
  if (technical !== plan.original)
    await commitActivation(io, technicalPath, technical, plan.original);
}

export async function inspectPortableSelection(io: ConfigIO, technicalPath: string, path: string) {
  validateProjectPath(path);
  const text = await io.read(path);
  if (text === null) throw new Error(`No portable project at ${path}.`);
  const project = readProject(text);
  const original = await io.read(technicalPath);
  const { fields, pointer } = readTechnical(original);
  if (pointer) {
    if (
      pointer.id !== project.id ||
      pointer.path === path ||
      (await io.read(pointer.path)) !== null
    ) {
      throw new Error('Relocation requires the same project and a missing original path.');
    }
  } else {
    const creative = splitConfiguration(fields).creative;
    if (Object.keys(creative).length || (await io.read(journalPath)) !== null) {
      throw new Error('This vault already has creative configuration or a pending migration.');
    }
  }
  for (const other of await io.candidates()) {
    if (other === path) continue;
    const candidate = await io.read(other);
    if (candidate !== null && readProject(candidate).id === project.id) {
      throw new Error('More than one file claims this portable project ID.');
    }
  }
  return {
    path,
    project,
    original,
    text,
    activation: activatedTechnical(fields, { path, id: project.id }),
  };
}

export async function selectPortableProject(
  io: ConfigIO,
  technicalPath: string,
  selection: Awaited<ReturnType<typeof inspectPortableSelection>>,
): Promise<void> {
  const latest = await inspectPortableSelection(io, technicalPath, selection.path);
  if (latest.text !== selection.text || latest.original !== selection.original) {
    throw new Error('Portable selection changed since preview.');
  }
  await expectText(io, selection.path, selection.text);
  await commitActivation(io, technicalPath, selection.original, selection.activation);
}
