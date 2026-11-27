import type { Vault, TFile } from 'obsidian';
import { readMarkdown } from './markdown';
import type { NativeClaim } from './properties';

export interface V2Pilot {
  createV2: boolean;
  propertyTypes: Readonly<Record<string, string>>;
}

export async function verifyNewKey(
  vault: Vault,
  claim: NativeClaim,
  pilot?: V2Pilot,
): Promise<void> {
  if (pilot?.propertyTypes[claim.key] !== claim.type) {
    throw new Error(
      `The native type for ${claim.key} is unverified. Creating a binding requires a compatible pilot catalogue.`,
    );
  }

  const files = vault.getMarkdownFiles();
  const paths = files
    .map(({ path }) => path)
    .sort()
    .join('\n');
  for (const file of files) {
    const path = file.path;
    const fields = readMarkdown(await vault.read(file)).fields;
    if (file.path !== path || vault.getAbstractFileByPath(path) !== file) {
      throw new Error('Vault changed during native key verification.');
    }
    for (const [key, value] of Object.entries(fields)) {
      if (key.toLowerCase() !== claim.key) continue;
      const type =
        typeof value === 'boolean' ? 'checkbox' : typeof value === 'string' ? 'text' : typeof value;
      if (type !== claim.type) {
        throw new Error(`Native property ${claim.key} has an incompatible value in ${path}.`);
      }
    }
  }
  if (
    paths !==
    vault
      .getMarkdownFiles()
      .map((file: TFile) => file.path)
      .sort()
      .join('\n')
  ) {
    throw new Error('Vault paths changed during native key verification.');
  }
}
