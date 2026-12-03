/* SPDX-License-Identifier: MPL-2.0 */

import { RegistryWrites } from '../application/registry-writes';
import type { TemplateDefinition } from '../domain/template';
import { isDeepStrictEqual } from './data-model-v2/equality';
import type { ConfigIO } from './portable-config/persistence';
import official from '../templates/official.json';
import { readTemplate, templateText } from './template-json';

export const templatesDirectory = 'Thoughtcraft/templates';
const officialTemplates = official.map((value) => readTemplate(JSON.stringify(value)));

export interface TemplateEntry {
  template: TemplateDefinition;
  source: 'Official' | 'Personal' | 'Community';
  /** Local entries only: the file and the exact text that was listed. */
  file?: { path: string; raw: string };
}

function filename(id: string, source: 'Personal' | 'Community'): string {
  return `${templatesDirectory}/${source.toLowerCase()}/template-${id}.json`;
}

export class TemplateCatalog {
  private writes = new RegistryWrites();

  constructor(
    private io: Pick<ConfigIO, 'read' | 'create' | 'replace'>,
    private listPaths: () => Iterable<string>,
    /** Moves a catalogue file to the vault trash, following the user's trash setting. */
    private trash?: (path: string) => Promise<void>,
  ) {}

  async list(): Promise<{ entries: TemplateEntry[]; issues: string[] }> {
    const entries: TemplateEntry[] = officialTemplates.map((template) => ({
      template: readTemplate(JSON.stringify(template)),
      source: 'Official',
    }));
    const issues: string[] = [];
    const duplicates = new Set<string>();
    const paths = [...new Set(this.listPaths())]
      .filter((path) =>
        /^Thoughtcraft\/templates\/(personal|community)\/template-[a-z][a-z0-9_-]{0,71}\.json$/.test(
          path,
        ),
      )
      .sort();
    for (const path of paths) {
      try {
        const stored = await this.readLocal(path);
        if (stored) {
          const id = stored.entry.template.id;
          if (entries.some((entry) => entry.template.id === id)) duplicates.add(id);
          entries.push(stored.entry);
        }
      } catch (error) {
        issues.push(`${path}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    for (const id of duplicates)
      issues.push(`Duplicate catalogue ID ${id}. Review the files before importing.`);
    return { entries: entries.filter(({ template }) => !duplicates.has(template.id)), issues };
  }

  async prepare(
    template: TemplateDefinition,
    source: Exclude<TemplateEntry['source'], 'Official'>,
  ) {
    const text = templateText(template);
    const incoming = readTemplate(text);
    if (officialTemplates.some((item) => item.id === incoming.id)) {
      throw new Error('Official template IDs are reserved. Choose another template ID.');
    }
    const path = filename(incoming.id, source);
    const otherPath = filename(incoming.id, source === 'Personal' ? 'Community' : 'Personal');
    if ((await this.io.read(otherPath)) !== null)
      throw new Error(
        'That ID already exists in the other local catalogue. Choose a different ID.',
      );
    const existing = await this.readLocal(path);
    if (existing && incoming.version <= existing.entry.template.version) {
      throw new Error(
        isDeepStrictEqual(existing.entry.template, incoming)
          ? 'This template version is already in the catalogue.'
          : 'That template ID already exists. Use a higher content version or a different ID.',
      );
    }
    return {
      previousVersion: existing?.entry.template.version,
      confirm: () =>
        this.writes.run(async () => {
          const current = await this.readLocal(path);
          if (current?.raw !== existing?.raw || (await this.io.read(otherPath)) !== null)
            throw new Error('Catalogue changed. Review a new preview.');
          if (existing) await this.io.replace(path, existing.raw, text);
          else await this.io.create(path, text);
          if ((await this.io.read(path)) !== text)
            throw new Error('Catalogue write could not be verified.');
        }),
    };
  }

  /**
   * Prepares removing one local entry. Confirmation moves only that file to the trash,
   * and only if it still holds the text that was listed. Workspaces and notes are untouched.
   */
  prepareRemoval(entry: TemplateEntry): { path: string; confirm: () => Promise<void> } {
    const listed = entry.file;
    if (entry.source === 'Official' || !listed) {
      throw new Error('Official templates are part of Thoughtcraft and cannot be removed.');
    }
    const trash = this.trash;
    if (!trash) throw new Error('This vault cannot move catalogue files to the trash.');
    return {
      path: listed.path,
      confirm: () =>
        this.writes.run(async () => {
          const current = await this.io.read(listed.path);
          if (current !== listed.raw) {
            throw new Error('The template file changed or disappeared. Review the catalogue again.');
          }
          await trash(listed.path);
          if ((await this.io.read(listed.path)) !== null) {
            throw new Error('The template file could not be moved to the trash.');
          }
        }),
    };
  }

  private async readLocal(
    path: string,
  ): Promise<{ raw: string; entry: TemplateEntry } | undefined> {
    const raw = await this.io.read(path);
    if (raw === null) return undefined;
    const template = readTemplate(raw);
    const source = path.startsWith(templatesDirectory + '/personal/') ? 'Personal' : 'Community';
    if (
      path !== filename(template.id, source) ||
      officialTemplates.some((item) => item.id === template.id)
    ) {
      throw new Error('The file name must match the template ID and cannot claim an official ID.');
    }
    // Files are self-contained templates. Origin is optional and never trusted as official.
    return { raw, entry: { template, source, file: { path, raw } } };
  }
}
