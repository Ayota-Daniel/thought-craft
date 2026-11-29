import { EntityTypeRegistry } from '../../src/application/entity-type-registry';
import { RelationTypeRegistry } from '../../src/application/relation-type-registry';
import { WorkspaceRegistry } from '../../src/application/workspace-registry';
import { WorkspaceBoardStore } from '../../src/application/workspace-board-store';
import { PlotService } from '../../src/application/plot-service';
import { ObsidianEntityRepository } from '../../src/infrastructure/obsidian-entity-repository';
import { EntityIndex } from '../../src/infrastructure/entity-index';
import { settingsFromData } from '../../src/settings/settings';
import { isDeepStrictEqual } from '../../src/infrastructure/data-model-v2/equality';
import {
  ConfigurationStore,
  loadConfiguration,
  type ConfigIO,
} from '../../src/infrastructure/portable-config/persistence';
import { technicalPath } from '../m15-pilot/fixture-config';
import { readFixture, type FixtureSession } from '../m13b-pilot/fixture-store';
import { createDiskHost } from './disk-host';

export async function openStoryDisk(session: FixtureSession, io: ConfigIO, pilot: boolean) {
  const snapshot = await readFixture(session);
  const loaded = await loadConfiguration(io, technicalPath, pilot);
  const data = loaded.data;
  const configuration = new ConfigurationStore(io, technicalPath, loaded);
  const types = new EntityTypeRegistry(data.entityTypes, async (entityTypes) => {
    await configuration.save({ entityTypes });
  });
  const defaultTypes = types.getActive().map(({ id }) => id);
  const workspaces = new WorkspaceRegistry(
    data.workspaces,
    data.activeWorkspaceId,
    defaultTypes,
    async ({ workspaces: definitions, activeWorkspaceId }) => {
      if (!configuration.portable)
        await configuration.save({ workspaces: definitions, activeWorkspaceId });
      else if (!isDeepStrictEqual(definitions, workspaces.getAll())) {
        await configuration.save({ workspaces: definitions });
      } else await configuration.save({ activeWorkspaceId });
    },
  );
  const index = new EntityIndex();
  const boards = new WorkspaceBoardStore(data.boards, workspaces, index, async (boards) => {
    await configuration.save({ boards });
  });
  const host = createDiskHost(
    session.vault,
    snapshot.notes.map(({ path }) => path),
  );
  const repository = new ObsidianEntityRepository(
    host.app,
    index,
    () => settingsFromData(data),
    types,
    workspaces,
    new RelationTypeRegistry(workspaces, types),
    undefined,
    undefined,
    () => configuration.assertNoteWritesAllowed(),
  );
  const plot = new PlotService(index, repository, workspaces, types);
  await repository.rebuild();
  return { configuration, host, index, types, workspaces, boards, repository, plot };
}
