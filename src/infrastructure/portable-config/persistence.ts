import { isDeepStrictEqual } from '../data-model-v2/equality';
import { readMigrationJournal } from './migration';
import { preserveBoardFields } from './board-fields';
import {
  archivedProjectPath,
  configText,
  defaultProjectPath,
  journalPath,
  readProject,
  readTechnical,
  splitConfiguration,
  type ConfigFields,
  type PortableProject,
  type ProjectPointer,
} from './model';

export interface ConfigIO {
  read(path: string): Promise<string | null>;
  create(path: string, text: string): Promise<void>;
  replace(path: string, before: string, after: string): Promise<void>;
  move(from: string, to: string, expected: string): Promise<void>;
  candidates(): Promise<readonly string[]>;
}
type Changes = ConfigFields | ((existing: ConfigFields) => ConfigFields);

export interface LoadedConfiguration {
  data: ConfigFields;
  technical: string | null;
  pointer?: ProjectPointer;
  project?: PortableProject;
  projectText?: string;
}

export async function loadConfiguration(
  io: ConfigIO,
  technicalPath: string,
  pilot: boolean,
): Promise<LoadedConfiguration> {
  const technical = await io.read(technicalPath);
  const { fields, pointer } = readTechnical(technical);
  if (pointer) {
    if (!pilot)
      throw new Error('This vault uses a portable project. Open it with the isolated M15 pilot.');
    const projectText = await io.read(pointer.path);
    if (projectText === null) throw new Error(`Portable project unavailable at ${pointer.path}.`);
    const project = readProject(projectText);
    if (project.id !== pointer.id)
      throw new Error('Portable project identity differs from data.json.');
    return {
      data: { ...fields, ...splitConfiguration(project.creative).creative, configVersion: 8 },
      project,
      technical,
      projectText,
      pointer,
    };
  }
  const candidate = await io.read(defaultProjectPath);
  const journal = await io.read(journalPath);
  const archived = journal === null ? null : await io.read(archivedProjectPath);
  if (candidate !== null || (journal !== null && archived === null)) {
    throw new Error(
      'A portable project or interrupted migration needs explicit selection or recovery.',
    );
  }
  if (journal !== null && (await readMigrationJournal(journal)).project !== archived) {
    throw new Error('Portable recovery archive differs from the migration journal.');
  }
  if (
    (pilot || Object.keys(splitConfiguration(fields).creative).length === 0) &&
    (await io.candidates()).some((path) => path !== defaultProjectPath)
  ) {
    throw new Error('Select a portable project explicitly before opening Thoughtcraft.');
  }
  return { data: fields, technical };
}

/** The same queue serializes registry, board, preference and pilot commands. */
export class ConfigurationStore {
  private writes = Promise.resolve();
  private suspended = false;

  constructor(
    private io: ConfigIO,
    private technicalPath: string,
    private current: LoadedConfiguration,
  ) {}

  get portable(): boolean {
    return Boolean(this.current.pointer);
  }

  async assertCurrent(): Promise<void> {
    if (this.suspended)
      throw new Error('Reload Thoughtcraft after completing portable configuration recovery.');
    await this.verifyCurrent();
    if (this.suspended) throw new Error('The configuration is being changed. Reload Thoughtcraft.');
  }

  async assertNoteWritesAllowed(): Promise<void> {
    if (this.portable || this.suspended) await this.assertCurrent();
  }

  private async verifyCurrent(): Promise<void> {
    const state = this.current;
    const [technical, portable] = await Promise.all([
      this.io.read(this.technicalPath),
      state.pointer ? this.io.read(state.pointer.path) : undefined,
    ]);
    if (technical !== state.technical || portable !== state.projectText) {
      throw new Error(
        'Thoughtcraft configuration changed or is unavailable. Reload before editing.',
      );
    }
  }

  transition(work: () => Promise<void>): Promise<void> {
    return this.enqueue(async () => {
      this.suspended = true;
      await work();
    });
  }

  save(changes: Changes): Promise<ConfigFields> {
    return this.enqueue(async () => {
      await this.assertCurrent();
      const delta = typeof changes === 'function' ? changes(this.current.data) : changes;
      if ('portableProject' in delta || 'configVersion' in delta) {
        throw new Error('Use an explicit portable configuration transition to change the source.');
      }
      const data: ConfigFields = { ...this.current.data, ...delta, configVersion: 8 };
      if (Object.prototype.hasOwnProperty.call(delta, 'boards')) {
        data.boards = preserveBoardFields(this.current.data.boards, delta.boards);
      }
      if (this.current.pointer) return this.savePortable(data);
      if (!isDeepStrictEqual(this.current.data, data) || this.current.technical === null) {
        const text = configText(data);
        await this.write(this.technicalPath, this.current.technical, text);
        this.current = { data, technical: text };
      }
      return this.current.data;
    });
  }

  private async savePortable(data: ConfigFields): Promise<ConfigFields> {
    const { pointer, project, projectText } = this.current;
    const before = splitConfiguration(this.current.data);
    const next = splitConfiguration(data);
    const technicalChanged = !isDeepStrictEqual(before.technical, next.technical);
    const creativeChanged = !isDeepStrictEqual(before.creative, next.creative);
    if (technicalChanged && creativeChanged) {
      throw new Error(
        'This operation would change two configuration files. Save each intent separately.',
      );
    }
    if (technicalChanged) {
      const text = configText({ ...next.technical, configVersion: 9 });
      await this.write(this.technicalPath, this.current.technical, text);
      if ((await this.io.read(pointer!.path)) !== projectText) {
        throw new Error(
          'The portable project changed during the technical save. Reload Thoughtcraft.',
        );
      }
      this.current = { ...this.current, data, technical: text };
    } else if (creativeChanged) {
      const updated = { ...project!, creative: { ...project!.creative, ...next.creative } };
      const text = configText(updated);
      await this.write(pointer!.path, projectText!, text);
      if ((await this.io.read(this.technicalPath)) !== this.current.technical) {
        throw new Error('The active project pointer changed during the save. Reload Thoughtcraft.');
      }
      this.current = { ...this.current, data, project: updated, projectText: text };
    }
    return this.current.data;
  }

  private async write(path: string, previous: string | null, text: string): Promise<void> {
    if (previous === null) await this.io.create(path, text);
    else await this.io.replace(path, previous, text);
    // Publish only after a read-back. On failure the prior snapshot still gates retries.
    if ((await this.io.read(path)) !== text)
      throw new Error('Configuration write could not be verified.');
  }

  private enqueue<T>(work: () => Promise<T>): Promise<T> {
    const operation = this.writes.then(work);
    this.writes = operation.then(
      () => undefined,
      () => undefined,
    );
    return operation;
  }
}
