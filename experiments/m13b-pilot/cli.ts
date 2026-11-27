import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { openFixture, recoverFixtureLock, seedFixture } from './fixture-store';
import { executeFixturePlan, prepareFixturePlan } from './workflow';
import { parseKeyChoices } from '../../src/infrastructure/data-model-v2/properties';

const root = resolve('.artifacts/m13b-fixtures');
const [action, name, flag, argument] = process.argv.slice(2);

if (
  action === 'seed' &&
  ['m3', 'm11', 'm66', 'conceptual', 'links'].includes(name ?? '') &&
  (flag === undefined || flag === '--create-v2') &&
  argument === undefined
) {
  const directory =
    name === 'links' ? resolve('tests/fixtures/m13b/links') : resolve('tests/fixtures/m13a', name!);
  const paths = (await readdir(directory, { recursive: true })).filter((path) =>
    path.endsWith('.md'),
  );
  const notes = await Promise.all(
    paths.map(async (path) => ({
      path,
      text: await readFile(join(directory, path), 'utf8'),
    })),
  );
  const configuration =
    name === 'links' ? null : await readFile(join(directory, 'data.json'), 'utf8');
  const session = await seedFixture(
    root,
    {
      notes,
      configuration,
      complete: true,
      propertyTypes: {
        note: 'text',
        motivation: 'text',
        role: 'text',
        cost: 'number',
        secret: 'checkbox',
        importance: 'number',
        meaning: 'text',
        effort: 'number',
        verified_note: 'text',
      },
    },
    flag === '--create-v2',
  );
  console.log(session.id, session.vault);
} else if (action === 'plan' && name && (flag === undefined || flag === '--choices')) {
  // Choices are supplied explicitly inline. The tool never loads an arbitrary vault.
  const choices = flag === '--choices' && argument ? parseKeyChoices(argument) : [];
  const session = await openFixture(root, name);
  const { plan, token } = await prepareFixturePlan(session, choices);
  console.log(join(session.control, 'plan.json'));
  console.log('Convertible notes:', plan.notes.filter(({ after }) => after !== undefined).length);
  console.log(
    'Blockers:',
    plan.blockers,
    plan.notes.flatMap(({ path, issues }) => issues.map((issue) => path + ': ' + issue)),
  );
  console.log('Plan SHA-256:', token);
} else if (
  action === 'unlock-interrupted' &&
  name &&
  flag === '--confirm' &&
  argument === 'owner-stopped'
) {
  await recoverFixtureLock(await openFixture(root, name));
  console.log('Interrupted fixture lock archived.');
} else if (
  (action === 'apply' || action === 'restore' || action === 'restore-copy') &&
  name &&
  flag === '--confirm' &&
  argument
) {
  const result = await executeFixturePlan(await openFixture(root, name), action, argument);
  console.log({ written: result.written, restoredCopy: result.restored?.vault });
} else {
  throw new Error(
    'Use seed <m3|m11|m66|conceptual|links> [--create-v2], plan <fixture-id> [--choices JSON], or apply|restore|restore-copy <fixture-id> --confirm <plan-sha256>.',
  );
}
