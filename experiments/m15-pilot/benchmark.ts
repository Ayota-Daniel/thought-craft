import { mkdtemp, rm } from 'node:fs/promises';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { WorkspaceBoardStore } from '../../src/application/workspace-board-store';
import { WorkspaceRegistry } from '../../src/application/workspace-registry';
import { EntityIndex } from '../../src/infrastructure/entity-index';
import { configText } from '../../src/infrastructure/portable-config/model';
import {
  ConfigurationStore,
  loadConfiguration,
} from '../../src/infrastructure/portable-config/persistence';
import {
  applyPortableMigration,
  planPortableMigration,
} from '../../src/infrastructure/portable-config/migration';
import { fixtureIO, seedPortableFixture, technicalPath } from './fixture-config';

const totalTrials = 5;
export async function benchmarkPortableConfiguration(): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), 'thoughtcraft-m15-bench-'));
  console.log(JSON.stringify({ node: process.version, machine: cpus()[0]?.model, totalTrials }));
  try {
    for (const positions of [100, 1000, 10000]) {
      const entries = Array.from({ length: positions }, (_, i) => [
        '38b95602-e0e2-4d07-bfc6-' + String(i).padStart(12, '0'),
        { x: i * 10, y: -i * 10 },
      ]);
      const configuration = configText({
        configVersion: 8,
        entitiesFolder: 'Project/Ideas',
        activeWorkspaceId: 'default',
        boards: [
          {
            workspaceId: 'default',
            nodes: Object.fromEntries(entries),
            groups: [],
            viewport: { x: 0, y: 0, zoom: 1 },
          },
        ],
      });
      for (const portable of [false, true]) {
        const fixture = await seedPortableFixture(root, {
          configuration,
          complete: true,
          notes: [],
        });
        const disk = fixtureIO(fixture);
        if (portable) {
          const plan = await planPortableMigration(disk, technicalPath);
          await applyPortableMigration(disk, technicalPath, plan, plan.sha256);
        }
        let writes = 0;
        let writtenBytes = 0;
        const io = {
          ...disk,
          async replace(path: string, old: string, next: string) {
            await disk.replace(path, old, next);
            writes++;
            writtenBytes += Buffer.byteLength(next);
          },
        };
        const workspace = new WorkspaceRegistry(undefined, 'default', ['idea']);
        const index = new EntityIndex();
        const samples = [];
        for (let trial = 0; trial < totalTrials + 1; trial++) {
          const beforeLoad = performance.now();
          const loaded = await loadConfiguration(io, technicalPath, true);
          const store = new ConfigurationStore(io, technicalPath, loaded);
          const boards = new WorkspaceBoardStore(
            loaded.data.boards,
            workspace,
            index,
            async (boards) => {
              await store.save({ boards });
            },
          );
          const loadMs = performance.now() - beforeLoad;
          const beforeWrite = performance.now();
          await boards.setViewport('default', { x: trial + 1, y: 10, zoom: 1 });
          const writeMs = performance.now() - beforeWrite;
          if (trial > 0) samples.push({ loadMs, writeMs, writes, writtenBytes });
          writes = 0;
          writtenBytes = 0;
        }
        console.log(JSON.stringify({ positions, portable, samples }));
      }
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
