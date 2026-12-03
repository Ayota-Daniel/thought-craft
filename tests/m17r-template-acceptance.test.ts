/* SPDX-License-Identifier: MPL-2.0 */

/*
 * M17R regression tests for the template refinements:
 * text controls (P3-1), reserved folders (P3-2), variant labels (P2-6), catalogue removal
 * (P2-5), stale shared-type approvals (P1-2), unshown modals (P2-2) and build editions (P2-7).
 */

import { describe, expect, it } from 'vitest';
import { EntityTypeRegistry } from '../src/application/entity-type-registry';
import { RegistryWrites } from '../src/application/registry-writes';
import { WorkspaceRegistry } from '../src/application/workspace-registry';
import { TemplateInstallation, type TypeChoice } from '../src/application/template-installation';
import { sharedChangeContext, sharedChangeIsCurrent } from '../src/application/shared-type-change';
import { TemplateCatalog } from '../src/infrastructure/template-catalog';
import { readTemplate } from '../src/infrastructure/template-json';
import { openModal } from '../src/ui/shared/open-modal';
import { assertInstallableEdition, readBuildEdition } from '../scripts/build-edition.mjs';
import official from '../src/templates/official.json';

const game = readTemplate(
  JSON.stringify(official.find((template) => template.id === 'game-design')),
);

function vault() {
  const writes = new RegistryWrites();
  const types = new EntityTypeRegistry(undefined, async () => undefined, writes);
  const workspaces = new WorkspaceRegistry(
    undefined,
    'default',
    ['idea'],
    async () => undefined,
    writes,
  );
  const installer = new TemplateInstallation(types, workspaces, async () => undefined);
  return { types, workspaces, installer };
}

async function install(
  target: ReturnType<typeof vault>,
  id: string,
  choices = new Map<string, TypeChoice>(),
) {
  await target.installer.preview({ template: game, id, label: id, choices }).confirm();
}

/** Game Design with one field of its Item type replaced. */
function gameWithItem(change: Record<string, unknown>): string {
  const copy = JSON.parse(JSON.stringify(game)) as { types: Array<Record<string, unknown>> };
  const item = copy.types.find((type) => type.id === 'item')!;
  Object.assign(item, change);
  return JSON.stringify(copy);
}

describe('P3-1: template text', () => {
  it.each([
    ['right-to-left override', 'Item‮txt'],
    ['isolate', 'Item⁦x⁩'],
    ['line break in a label', 'Item\nSecond line'],
    ['escape character', 'Item\u001b[31m'],
  ])('refuses a %s in a label', (_name, label) => {
    expect(() => readTemplate(gameWithItem({ label }))).toThrow(/control or text-direction/);
  });

  it.each([
    ['Arabic', 'عنصر'],
    ['Hebrew with a right-to-left mark', 'פריט‏'],
    ['Japanese', 'アイテム'],
    ['accented Latin', 'Équipement'],
  ])('keeps %s labels', (_name, label) => {
    expect(readTemplate(gameWithItem({ label })).types).toContainEqual(
      expect.objectContaining({ id: 'item', label }),
    );
  });

  it('keeps line breaks in descriptions', () => {
    const copy = { ...JSON.parse(JSON.stringify(game)), description: 'First line.\nSecond line.' };
    expect(readTemplate(JSON.stringify(copy)).description).toContain('\n');
  });
});

describe('P3-2: reserved catalogue folder', () => {
  it.each(['Thoughtcraft/templates', 'thoughtcraft/Templates/community'])(
    'refuses the type folder %s in a template',
    (folderName) => {
      expect(() => readTemplate(gameWithItem({ folderName }))).toThrow(/reserved/);
    },
  );

  it('refuses a new or changed type folder, but keeps a saved one readable', async () => {
    const reserved = 'Thoughtcraft/templates/notes';
    const legacy = new EntityTypeRegistry([
      {
        id: 'quest',
        label: 'Quest',
        folderName: reserved,
        builtIn: false,
        retired: false,
        properties: [],
      },
    ]);
    expect(legacy.get('quest')?.folderName).toBe(reserved);
    await legacy.updateType('quest', { label: 'Mission' });
    expect(legacy.get('quest')?.folderName).toBe(reserved);

    const types = new EntityTypeRegistry();
    await expect(
      types.createCustomType({ id: 'loot', label: 'Loot', folderName: reserved }),
    ).rejects.toThrow(/reserved/);
    await expect(
      types.updateType('idea', { folderName: 'Thoughtcraft/templates' }),
    ).rejects.toThrow(/reserved/);
  });
});

describe('P2-6: variants are told apart', () => {
  it('names a variant after its template by default and keeps its stable ID', async () => {
    const target = vault();
    await install(target, 'first');
    const variant: TypeChoice = {
      mode: 'create',
      id: 'forge-item',
      label: 'Item — Forge',
      folderName: 'Forge/Items',
    };
    const choices = new Map<string, TypeChoice>(
      game.types.map(({ id }) => [id, id === 'item' ? variant : { mode: 'reuse' }]),
    );
    await install(target, 'second', choices);

    expect(target.types.get('forge-item')?.label).toBe('Item — Forge');
    expect(target.types.distinctLabel('item')).toBe('Item');
  });

  it('adds the type ID only where two active types share a label', async () => {
    const target = vault();
    await install(target, 'first');
    await target.types.createCustomType({ id: 'item-copy', label: 'Item', folderName: 'Copies' });

    expect(target.types.distinctLabel('item')).toBe('Item · item');
    expect(target.types.distinctLabel('item-copy')).toBe('Item · item-copy');
    expect(target.types.distinctLabel('quest')).toBe('Quest');
  });
});

describe('P1-2: approvals of shared type changes', () => {
  async function sharedItem() {
    const target = vault();
    await install(target, 'first');
    const reuseAll = new Map<string, TypeChoice>(
      game.types.map(({ id }) => [id, { mode: 'reuse' }]),
    );
    await install(target, 'second', reuseAll);
    return target;
  }

  it('stays current when nothing relevant changed, including edits of other types', async () => {
    const { types, workspaces } = await sharedItem();
    const context = sharedChangeContext(types, workspaces, 'item');
    await types.updateType('quest', { label: 'Mission' });
    expect(sharedChangeIsCurrent(context, types, workspaces)).toBe(true);
  });

  it('becomes stale when the definition changes elsewhere', async () => {
    const { types, workspaces } = await sharedItem();
    const context = sharedChangeContext(types, workspaces, 'item');
    await types.updateType('item', { label: 'Loot' });
    expect(sharedChangeIsCurrent(context, types, workspaces)).toBe(false);
  });

  it('becomes stale when the Workspaces using the type change', async () => {
    const { types, workspaces } = await sharedItem();
    const context = sharedChangeContext(types, workspaces, 'item');
    await workspaces.update('second', { retired: true });
    expect(sharedChangeIsCurrent(context, types, workspaces)).toBe(false);
  });
});

describe('P2-5: removing a local template', () => {
  function catalogue() {
    const files = new Map<string, string>();
    const trashed: string[] = [];
    const io = {
      async read(path: string) {
        return files.get(path) ?? null;
      },
      async create(path: string, text: string) {
        files.set(path, text);
      },
      async replace(path: string, _before: string, after: string) {
        files.set(path, after);
      },
    };
    const trash = async (path: string) => {
      trashed.push(path);
      files.delete(path);
    };
    return { files, trashed, catalogue: new TemplateCatalog(io, () => files.keys(), trash) };
  }

  async function importCommunity(target: ReturnType<typeof catalogue>) {
    const shared = readTemplate(JSON.stringify({ ...game, id: 'shared-game', name: 'Shared' }));
    await (await target.catalogue.prepare(shared, 'Community')).confirm();
    const { entries } = await target.catalogue.list();
    return entries.find(({ template }) => template.id === 'shared-game')!;
  }

  it('moves only the listed file to the trash', async () => {
    const target = catalogue();
    const entry = await importCommunity(target);
    target.files.set('Notes/keep.md', 'note');
    await target.catalogue.prepareRemoval(entry).confirm();

    expect(target.trashed).toEqual(['Thoughtcraft/templates/community/template-shared-game.json']);
    expect(target.files.get('Notes/keep.md')).toBe('note');
    const { entries } = await target.catalogue.list();
    expect(entries.some(({ template }) => template.id === 'shared-game')).toBe(false);
  });

  it('refuses official templates', async () => {
    const target = catalogue();
    const { entries } = await target.catalogue.list();
    const story = entries.find(({ template }) => template.id === 'story')!;
    expect(() => target.catalogue.prepareRemoval(story)).toThrow(/Official/);
  });

  it('blocks when the file changed after it was listed', async () => {
    const target = catalogue();
    const entry = await importCommunity(target);
    const removal = target.catalogue.prepareRemoval(entry);
    target.files.set(entry.file!.path, entry.file!.raw + '\n');

    await expect(removal.confirm()).rejects.toThrow(/changed/);
    expect(target.trashed).toEqual([]);
  });
});

describe('P2-2: a modal Obsidian does not show', () => {
  it('reports it, so the caller can forget the modal and accept the next command', () => {
    let opened = 0;
    const hidden = { containerEl: { isConnected: false }, open: () => opened++ };
    const shown = { containerEl: { isConnected: true }, open: () => opened++ };

    expect(openModal(hidden as never)).toBe(false);
    expect(openModal(shown as never)).toBe(true);
    expect(opened).toBe(2);
  });
});

describe('P2-7: build editions', () => {
  const standard = 'x;thoughtcraft-edition:v2-pilot=false;portable-pilot=false;y';
  const pilot = 'x;thoughtcraft-edition:v2-pilot=true;portable-pilot=true;y';

  it('reads the flags compiled into a bundle', () => {
    expect(readBuildEdition(standard)).toEqual({
      v2Pilot: false,
      portablePilot: false,
      pilot: false,
    });
    expect(readBuildEdition(pilot).pilot).toBe(true);
    expect(() => readBuildEdition('no marker')).toThrow(/edition marker/);
  });

  it('refuses a pilot for an ordinary install unless it was requested', () => {
    expect(assertInstallableEdition(standard, false).pilot).toBe(false);
    expect(() => assertInstallableEdition(pilot, false)).toThrow(/pilot build/);
    expect(assertInstallableEdition(pilot, true).pilot).toBe(true);
  });
});
