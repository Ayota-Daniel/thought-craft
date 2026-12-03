import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import {
  assertExactPath,
  openFixture,
  readFixture,
  sha256,
  type FixtureSession,
} from '../m13b-pilot/fixture-store';
import { fixtureIO, verifyPortableFixture } from '../m15-pilot/fixture-config';
import {
  archivedProjectPath,
  defaultProjectPath,
  journalPath,
  readTechnical,
} from '../../src/infrastructure/portable-config/model';
import { allCases, createStoryFixture, standardCases, volumeCase, type CaseId } from './fixtures';

const fixtureRoot = resolve('.artifacts/m15-fixtures');
const reportRoot = resolve('.artifacts/m16-recette');
const assets = ['main.js', 'manifest.json', 'styles.css'] as const;
const [action, arg, oneCase] = process.argv.slice(2);

function verifyArchive(location: string, edition: string) {
  const prefix = process.env.THOUGHTCRAFT_RECIPE_ARCHIVES ?? 'Thoughtcraft-M16';
  if (!['Thoughtcraft-M16', 'Thoughtcraft-M17B', 'Thoughtcraft-M17R'].includes(prefix)) {
    throw new Error('Unsupported recipe archive prefix.');
  }
  const filename = join(location, `${prefix}-${edition}.zip`);
  const members = execFileSync('unzip', ['-Z1', filename], { encoding: 'utf8' })
    .trim()
    .split('\n')
    .sort();
  if (
    members.join('\n') !==
    assets
      .map((name) => `thought-craft/${name}`)
      .sort()
      .join('\n')
  ) {
    throw new Error(`Unexpected archive contents in ${filename}.`);
  }
  const files = Object.fromEntries(
    assets.map((name) => [
      name,
      execFileSync('unzip', ['-p', filename, 'thought-craft/' + name], {
        maxBuffer: 10 * 1024 ** 2,
      }),
    ]),
  );
  if (JSON.parse(files['manifest.json']!.toString('utf8')).id !== 'thought-craft') {
    throw new Error('Plugin ID does not match Thoughtcraft.');
  }
  return files;
}

async function snapshot(session: FixtureSession) {
  const data = await readFixture(session);
  const io = fixtureIO(session);
  let projectPath = defaultProjectPath;
  let diagnostic: string | undefined;
  try {
    projectPath = readTechnical(data.configuration).pointer?.path ?? defaultProjectPath;
  } catch (error) {
    diagnostic = String(error);
  }
  const hashFile = async (path: string) => {
    try {
      const content = await io.read(path);
      return content === null ? null : sha256(content);
    } catch (error) {
      return { error: String(error) };
    }
  };
  return {
    noteHashes: Object.fromEntries(
      data.notes.map(({ path, text }) => [path, text === null ? null : sha256(text)]),
    ),
    configuration: data.configuration === null ? null : sha256(data.configuration),
    projectPath,
    project: await hashFile(projectPath),
    journal: await hashFile(journalPath),
    rollback: await hashFile(archivedProjectPath),
    diagnostic,
  };
}

function changes(before: Record<string, string | null>, after: Record<string, string | null>) {
  return {
    added: Object.keys(after).filter((path) => !(path in before)),
    removed: Object.keys(before).filter((path) => !(path in after)),
    modified: Object.keys(before).filter((path) => path in after && before[path] !== after[path]),
  };
}

type Evidence = {
  id: string;
  vault: string;
  edition: 'test' | 'pilot';
  before: Awaited<ReturnType<typeof snapshot>>;
};

if (action === 'prepare' && arg && (!oneCase || oneCase === '--volume')) {
  const location = resolve(arg);
  const variants = {
    test: verifyArchive(location, 'test'),
    pilot: verifyArchive(location, 'pilot'),
  };
  await mkdir(reportRoot, { recursive: true });
  const directory = await mkdtemp(join(reportRoot, 'run-'));
  const cases: Record<string, Evidence> = {};
  const selected = oneCase === '--volume' ? allCases : standardCases;
  for (const id of selected) {
    const { session } = await createStoryFixture(fixtureRoot, id);
    const edition = ['first-workspace', 'historical-v1', 'historical-mixed', volumeCase].includes(
      id,
    )
      ? 'test'
      : 'pilot';
    const configDir = join(session.vault, '.obsidian');
    const plugin = join(configDir, 'plugins/thought-craft');
    await mkdir(plugin, { recursive: true });
    for (const name of assets)
      await writeFile(join(plugin, name), variants[edition][name]!, { flag: 'wx' });
    await writeFile(join(configDir, 'community-plugins.json'), '["thought-craft"]\n', {
      flag: 'wx',
    });
    cases[id] = { id: session.id, vault: session.vault, edition, before: await snapshot(session) };
    console.log(id, edition, session.vault);
  }
  await writeFile(join(directory, 'run.json'), JSON.stringify(cases, null, 2) + '\n');
  await writeFile(
    join(directory, 'recette.md'),
    [
      '# Recette native Thoughtcraft M16',
      '',
      'Obsidian et système utilisés',
      '',
      ...selected.flatMap((id) => [
        `## ${id}`,
        '',
        'Parcours réussis, anomalies, gestes exacts et captures',
        '',
      ]),
    ].join('\n'),
  );
  console.log('Run ID:', basename(directory));
} else if (action === 'collect' && arg && /^run-[a-zA-Z0-9]{6}$/.test(arg)) {
  const directory = join(reportRoot, arg);
  await assertExactPath(directory);
  const cases: Record<string, Evidence> = JSON.parse(
    await readFile(join(directory, 'run.json'), 'utf8'),
  );
  const selected = oneCase ? [oneCase as CaseId] : allCases.filter((id) => cases[id]);
  for (const id of selected) {
    const entry = cases[id];
    if (!allCases.includes(id) || !entry) throw new Error(`Unknown fixture case ${id}.`);
    const fixture = await openFixture(fixtureRoot, entry.id);
    await verifyPortableFixture(fixture);
    const after = await snapshot(fixture);
    const result = {
      case: id,
      edition: entry.edition,
      before: entry.before,
      after,
      notes: changes(entry.before.noteHashes, after.noteHashes),
    };
    await writeFile(
      join(directory, id + '-' + Date.now() + '.json'),
      JSON.stringify(result, null, 2) + '\n',
      { flag: 'wx' },
    );
    console.log(id, result.notes);
  }
} else {
  throw new Error('Use prepare <M16 ZIP directory> [--volume] or collect <run-ID> [fixture case].');
}
