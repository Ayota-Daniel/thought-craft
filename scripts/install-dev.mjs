import { copyFile, mkdir, readFile, stat } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertInstallableEdition } from './build-edition.mjs';

// Usage: npm run install:dev -- /absolute/path/to/test-vault [config-folder] [--allow-pilot]
const allowPilot = process.argv.includes('--allow-pilot');
const [vaultArg, configArg] = process.argv.slice(2).filter((arg) => arg !== '--allow-pilot');
if (!vaultArg) throw new Error('Usage: npm run install:dev -- /absolute/path/to/test-vault');
const source = fileURLToPath(new URL('../', import.meta.url));
const vault = resolve(vaultArg);
if (!(await stat(vault)).isDirectory())
  throw new Error('The test vault must be an existing directory.');
const configFolder = configArg ?? '.obsidian';
if (!configFolder || /[/\\]/.test(configFolder) || ['.', '..'].includes(configFolder)) {
  throw new Error('Pass the configuration folder name, not a path.');
}

// Packaging can leave any build in the working tree. An ordinary install must be standard.
const edition = assertInstallableEdition(
  await readFile(join(source, 'main.js'), 'utf8'),
  allowPilot,
);

const destination = join(vault, configFolder, 'plugins', 'thought-craft');
await mkdir(destination, { recursive: true });
for (const file of ['main.js', 'manifest.json', 'styles.css']) {
  await copyFile(join(source, file), join(destination, file));
}
console.log(
  `Installed ${edition.pilot ? 'PILOT' : 'standard'} development plugin in ${destination}`,
);
console.log('Open the test vault in Obsidian and enable Thought Craft under Community plugins.');
