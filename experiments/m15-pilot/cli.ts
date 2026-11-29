import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { benchmarkPortableConfiguration } from './benchmark';
import {
  lockFixture,
  openFixture,
  readFixture,
  recoverFixtureLock,
} from '../m13b-pilot/fixture-store';
import {
  configText,
  defaultProjectPath,
  journalPath,
} from '../../src/infrastructure/portable-config/model';
import { loadConfiguration } from '../../src/infrastructure/portable-config/persistence';
import {
  applyPortableMigration,
  digest,
  inspectPortableSelection,
  planPortableMigration,
  readMigrationJournal,
  restorePortableMigration,
  selectPortableProject,
} from '../../src/infrastructure/portable-config/migration';
import {
  fixtureIO,
  seedPortableFixture,
  technicalPath,
  verifyPortableFixture,
} from './fixture-config';

const root = resolve('.artifacts/m15-fixtures');
const [action, name, flag, confirmation] = process.argv.slice(2);
if (action === 'benchmark') {
  await benchmarkPortableConfiguration();
} else if (
  action === 'seed' &&
  ['empty', 'm11', 'm66', 'config-v3', 'config-v7'].includes(name ?? '')
) {
  const directory = resolve('tests/fixtures/m13a', name!);
  const paths =
    name === 'empty'
      ? []
      : (await readdir(directory, { recursive: true })).filter((path) => path.endsWith('.md'));
  const notes = await Promise.all(
    paths.map(async (path) => ({
      path,
      text: await readFile(join(directory, path), 'utf8'),
    })),
  );
  const fixture = await seedPortableFixture(
    root,
    {
      notes,
      configuration: name === 'empty' ? null : await readFile(join(directory, 'data.json'), 'utf8'),
      complete: true,
      propertyTypes: { role: 'text', note: 'text', importance: 'number' },
    },
    flag === '--create-v2',
  );
  console.log(fixture.id, fixture.vault);
} else if (name) {
  const fixture = await openFixture(root, name);
  await verifyPortableFixture(fixture);
  const io = fixtureIO(fixture);
  const planFile = join(fixture.control, 'm15-plan.json');
  if (action === 'unlock-interrupted' && flag === '--confirm' && confirmation === 'owner-stopped') {
    await recoverFixtureLock(fixture);
  } else {
    await lockFixture(fixture, async () => {
      if (action === 'plan') {
        const plan = await planPortableMigration(io, technicalPath);
        await writeFile(planFile, configText(plan));
        console.log('Plan', planFile, defaultProjectPath);
        console.log('Plan SHA-256:', plan.sha256);
      } else if (action === 'apply' && flag === '--confirm' && confirmation) {
        const plan = await readMigrationJournal(await readFile(planFile, 'utf8'));
        await applyPortableMigration(io, technicalPath, plan, confirmation);
        console.log('Verified portable activation.');
      } else if (action === 'state') {
        const state = await loadConfiguration(io, technicalPath, true);
        console.log(state.pointer ?? 'Legacy configuration', Object.keys(state.data));
      } else if (action === 'select' && flag) {
        const selection = await inspectPortableSelection(io, technicalPath, flag);
        const token = await digest(
          configText({
            path: selection.path,
            project: selection.text,
            original: selection.original,
          }),
        );
        if (!confirmation) console.log('Selection SHA-256:', token);
        else {
          if (token !== confirmation) throw new Error('Confirm the current selection SHA-256.');
          await selectPortableProject(io, technicalPath, selection);
          console.log('Verified portable selection.');
        }
      } else if (action === 'restore' && flag === '--confirm' && confirmation) {
        await restorePortableMigration(io, technicalPath, confirmation);
        console.log('Original configuration restored and verified.');
      } else if (action === 'restore-copy' && flag === '--confirm' && confirmation) {
        const text = await io.read(journalPath);
        if (text === null) throw new Error('No verified backup.');
        const plan = await readMigrationJournal(text);
        if (plan.sha256 !== confirmation)
          throw new Error('Confirm the original migration SHA-256.');
        const source = await readFixture(fixture);
        const copy = await seedPortableFixture(root, { ...source, configuration: plan.original });
        console.log(copy.id, copy.vault);
      } else if (action === 'transfer' && ['full', 'config-only'].includes(flag ?? '')) {
        const state = await loadConfiguration(io, technicalPath, true);
        if (!state.projectText) throw new Error('The active project is not portable.');
        const source = await readFixture(fixture);
        const copy = await seedPortableFixture(root, {
          ...source,
          configuration: null,
          notes: flag === 'full' ? source.notes : [],
        });
        await fixtureIO(copy).create(defaultProjectPath, state.projectText);
        console.log(copy.id, copy.vault);
      } else {
        throw new Error('Unknown M15 fixture command.');
      }
    });
  }
} else {
  throw new Error(
    'Use seed, plan, apply, state, select, restore, restore-copy, transfer, benchmark or unlock-interrupted.',
  );
}
