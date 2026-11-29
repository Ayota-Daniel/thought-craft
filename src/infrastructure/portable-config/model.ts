import { EntityTypeRegistry } from '../../application/entity-type-registry';
import { WorkspaceRegistry } from '../../application/workspace-registry';
import { migrateWorkspaces } from '../../settings/workspace-migration';
import { isUuid } from '../../shared/metadata-validation';
import { validateFolderPath } from '../../shared/note-path';
import { isRecord } from '../../shared/record';
import { isDeepStrictEqual } from '../data-model-v2/equality';
import { readYamlMapping } from '../data-model-v2/markdown';

export type ConfigFields = Record<string, unknown>;
const hasOwn = (record: ConfigFields, key: string) =>
  Object.prototype.hasOwnProperty.call(record, key);
export const portableMarker = '.thoughtcraft-m15-fixture.json';
export const projectFile = 'project.json';
export const defaultProjectPath = 'Thoughtcraft/' + projectFile;
export const journalPath = 'Thoughtcraft/m15-migration.json';
export const archivedProjectPath = 'Thoughtcraft/project-before-rollback.json';
const creativeKeys = ['entitiesFolder', 'entityTypes', 'workspaces', 'boards'] as const;

export interface ProjectPointer {
  path: string;
  id: string;
}
export interface PortableProject {
  kind: 'thoughtcraft-project';
  version: 1;
  id: string;
  creative: ConfigFields;
}

export function parseConfig(text: string, name: string): ConfigFields {
  try {
    const value: unknown = JSON.parse(text.replace(/^\uFEFF/, ''));
    if (!isRecord(value) || !isDeepStrictEqual(value, readYamlMapping(text))) {
      throw new Error('Invalid mapping');
    }
    return value;
  } catch {
    throw new Error(`${name} contains invalid, ambiguous or unsupported JSON.`);
  }
}

export function configText(fields: unknown): string {
  return JSON.stringify(fields, null, 2) + '\n';
}

export function validateProjectPath(path: unknown): string {
  if (typeof path !== 'string' || !path.endsWith('/' + projectFile)) {
    throw new Error('Choose a vault-relative folder containing project.json.');
  }
  const folder = path.slice(0, -(projectFile.length + 1));
  if (
    validateFolderPath(folder) !== folder ||
    folder.split('/').some((part) => part.startsWith('.'))
  ) {
    throw new Error('Choose a visible folder inside this vault.');
  }
  return path;
}

export function splitConfiguration(fields: ConfigFields) {
  const technical = { ...fields };
  const creative: ConfigFields = {};
  for (const key of creativeKeys) {
    if (hasOwn(technical, key)) {
      creative[key] = technical[key];
      delete technical[key];
    }
  }
  return { technical, creative };
}

export function readTechnical(text: string | null) {
  const fields = text === null ? {} : parseConfig(text, 'data.json');
  const version = fields.configVersion;
  if (version === 9) {
    const pointer = fields.portableProject;
    if (
      !isRecord(pointer) ||
      !isUuid(pointer.id) ||
      creativeKeys.some((key) => hasOwn(fields, key))
    ) {
      throw new Error('The portable pointer is invalid or conflicts with legacy creative fields.');
    }
    return { fields, pointer: { path: validateProjectPath(pointer.path), id: pointer.id } };
  }
  if (
    (version !== undefined &&
      (typeof version !== 'number' || !Number.isInteger(version) || version < 0 || version > 8)) ||
    hasOwn(fields, 'portableProject')
  ) {
    throw new Error('Unsupported or contradictory Thoughtcraft configuration.');
  }
  return { fields, pointer: undefined };
}

export function readProject(text: string): PortableProject {
  const fields = parseConfig(text, projectFile);
  if (fields.kind !== 'thoughtcraft-project' || fields.version !== 1 || !isUuid(fields.id)) {
    throw new Error('Unsupported Thoughtcraft portable project.');
  }
  const creative = fields.creative;
  if (
    !isRecord(creative) ||
    typeof creative.entitiesFolder !== 'string' ||
    validateFolderPath(creative.entitiesFolder) !== creative.entitiesFolder ||
    !Array.isArray(creative.entityTypes) ||
    !Array.isArray(creative.workspaces) ||
    !Array.isArray(creative.boards)
  ) {
    throw new Error('Incomplete or invalid creative configuration.');
  }
  return { ...fields, kind: fields.kind, version: fields.version, id: fields.id, creative };
}

export function prepareProject(original: ConfigFields, id: string) {
  const { creative } = splitConfiguration(original);
  const types = new EntityTypeRegistry(creative.entityTypes);
  const activeTypes = types.getActive().map((type) => type.id);
  const migrated = migrateWorkspaces(original, activeTypes);
  const workspaces = new WorkspaceRegistry(
    migrated.workspaces,
    migrated.activeWorkspaceId,
    activeTypes,
  );
  // Freeze historical defaults in the project. Keep unreadable rows for diagnosis.
  creative.entityTypes = [...types.getAll(), ...types.unreadableDefinitions];
  creative.workspaces = [...workspaces.getAll(), ...workspaces.unreadableDefinitions];
  if (creative.entitiesFolder === undefined) creative.entitiesFolder = 'Brainstorm/Ideas';
  if (creative.boards === undefined) creative.boards = [];
  const project = { kind: 'thoughtcraft-project', version: 1, id, creative } as const;
  return {
    project: readProject(configText(project)),
    activeWorkspaceId: workspaces.getActive().id,
  };
}

export function activatedTechnical(legacy: ConfigFields, pointer: ProjectPointer): string {
  const { technical } = splitConfiguration(legacy);
  const savedPointer = isRecord(technical.portableProject) ? technical.portableProject : {};
  const projected = {
    ...technical,
    configVersion: 9,
    portableProject: { ...savedPointer, ...pointer },
  };
  return configText(projected);
}
