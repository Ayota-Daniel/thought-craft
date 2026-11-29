import { mkdtemp, rm } from 'node:fs/promises';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { createEntity } from '../../src/application/create-entity';
import { createStoryFixture } from './fixtures';
import { openStoryDisk } from './runtime';

console.log(
  JSON.stringify({ node: process.version, cpu: cpus()[0]?.model, platform: process.platform }),
);
for (const id of ['historical-v1', 'portable-mixed'] as const) {
  for (let repetition = 1; repetition <= 3; repetition++) {
    const directory = await mkdtemp(join(tmpdir(), 'thoughtcraft-m16-benchmark-'));
    try {
      const { session, io } = await createStoryFixture(directory, id);
      const runtime = await openStoryDisk(session, io, id.startsWith('portable-'));
      const { repository, index, host, types, workspaces } = runtime;
      const add = (type: string, title: string) =>
        createEntity(
          { type, title, content: 'Story benchmark.' },
          'default',
          repository,
          types,
          workspaces,
        );
      await add('scene', 'Warm-up 1');
      await add('scene', 'Warm-up 2');
      await host.settle();
      const start = performance.now();
      for (let n = 1; n <= 497; n++) await add('scene', `M10 Scene ${n}`);
      for (let n = 1; n <= 98; n++) await add('plot-thread', `M10 Thread ${n}`);
      await host.settle();
      const elapsedMs = performance.now() - start;
      const all = index.getAll();
      const scenes = all.filter(({ type }) => type === 'scene').length;
      const threads = all.filter(({ type }) => type === 'plot-thread').length;
      if (scenes !== 500 || threads !== 100 || host.files.size !== 605) {
        throw new Error('The disk fixture did not reach 500 scenes, 100 threads and 605 files.');
      }
      console.log(JSON.stringify({ id, repetition, created: 595, elapsedMs, scenes, threads }));
      repository.dispose();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }
}
