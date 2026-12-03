/* SPDX-License-Identifier: MPL-2.0 */

/*
 * Regression tests for the two P1 findings of the M17C review:
 * - P1-1: a Workspace saved as a template must install in a vault whose built-in types differ.
 * - P1-2: the Workspaces reached by an edit of a global type must be discoverable.
 */

import { describe, expect, it } from 'vitest';
import { EntityTypeRegistry } from '../src/application/entity-type-registry';
import { RegistryWrites } from '../src/application/registry-writes';
import { WorkspaceRegistry } from '../src/application/workspace-registry';
import { TemplateInstallation, type TypeChoice } from '../src/application/template-installation';
import { customizedBuiltinTypes, templateFromWorkspace } from '../src/application/template-export';
import { readTemplate, templateText } from '../src/infrastructure/template-json';
import official from '../src/templates/official.json';

function officialTemplate(id: string) {
  return readTemplate(JSON.stringify(official.find((template) => template.id === id)));
}

const game = officialTemplate('game-design');
const story = officialTemplate('story');

/** One in-memory vault: both registries share the queue used by template installation. */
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
  template: ReturnType<typeof readTemplate>,
  id: string,
  choices = new Map<string, TypeChoice>(),
) {
  await target.installer.preview({ template, id, label: id, choices }).confirm();
  return target.workspaces.get(id)!;
}

/** Saves a Workspace as a template and reads it back as a shared JSON file would be. */
function saveAndShare(source: ReturnType<typeof vault>, workspaceId: string) {
  const workspace = source.workspaces.get(workspaceId)!;
  const exported = templateFromWorkspace(workspace, source.types, {
    id: 'shared-copy',
    name: 'Shared copy',
  });
  return readTemplate(templateText(exported));
}

describe('P1-1: saved templates reference built-in types', () => {
  it('exports built-in types as references and custom types in full', async () => {
    const source = vault();
    await install(source, game, 'forge');
    const shared = saveAndShare(source, 'forge');

    expect(shared.types.find(({ id }) => id === 'idea')).toEqual({
      id: 'idea',
      useBuiltin: true,
    });
    expect(shared.types.find(({ id }) => id === 'item')).toMatchObject({
      label: 'Item',
      folderName: 'Items',
    });
  });

  it('installs where the Idea folder follows another capture folder', async () => {
    const source = vault();
    await install(source, game, 'forge');
    const shared = saveAndShare(source, 'forge');

    const destination = vault();
    await destination.types.updateType('idea', { folderName: 'Inbox' });
    const installed = await install(destination, shared, 'forge');

    expect(installed.enabledEntityTypeIds).toContain('idea');
    expect(destination.types.get('idea')?.folderName).toBe('Inbox');
  });

  it('installs elsewhere after the source vault customised Idea, without copying that schema', async () => {
    const source = vault();
    await source.types.addProperty('idea', {
      key: 'mood',
      label: 'Mood',
      type: 'text',
      retired: false,
    });
    await install(source, game, 'forge');
    const shared = saveAndShare(source, 'forge');

    const destination = vault();
    await install(destination, shared, 'forge');

    expect(destination.types.get('idea')?.properties).toEqual([]);
  });

  it('keeps a saved Story Workspace installable with its capability', async () => {
    const source = vault();
    await install(source, story, 'novel');
    const shared = saveAndShare(source, 'novel');

    const destination = vault();
    await destination.types.updateType('scene', { folderName: 'Chapters' });
    const installed = await install(destination, shared, 'novel');

    expect(installed.enabledExperiences).toEqual(['story']);
    expect(shared.types.every((type) => 'useBuiltin' in type)).toBe(true);
  });

  it('names the built-in customisations that stay behind in the source vault', async () => {
    const source = vault();
    await install(source, game, 'forge');
    const workspace = source.workspaces.get('forge')!;
    expect(customizedBuiltinTypes(workspace, source.types)).toEqual([]);

    await source.types.updateType('idea', { label: 'Thought' });
    expect(customizedBuiltinTypes(source.workspaces.get('forge')!, source.types)).toEqual([
      'Thought',
    ]);
  });
});

describe('P1-2: Workspaces sharing a global type', () => {
  it('lists every selectable Workspace that an edit of the type would reach', async () => {
    const target = vault();
    await install(target, game, 'first');
    const reuseAll = new Map<string, TypeChoice>(
      game.types.map(({ id }) => [id, { mode: 'reuse' }]),
    );
    await install(target, game, 'second', reuseAll);

    expect(target.workspaces.usingType('item').map(({ id }) => id)).toEqual(['first', 'second']);
    expect(target.workspaces.usingType('nowhere')).toEqual([]);
  });

  it('keeps an independent variant out of the original type usage', async () => {
    const target = vault();
    await install(target, game, 'first');
    const variants = new Map<string, TypeChoice>(
      game.types.map(({ id }) => {
        const choice: TypeChoice =
          id === 'idea'
            ? { mode: 'reuse' }
            : { mode: 'create', id: `copy-${id}`, folderName: `Copy/${id}` };
        return [id, choice];
      }),
    );
    await install(target, game, 'second', variants);

    expect(target.workspaces.usingType('item').map(({ id }) => id)).toEqual(['first']);
    expect(target.workspaces.usingType('copy-item').map(({ id }) => id)).toEqual(['second']);
  });

  it('ignores retired Workspaces', async () => {
    const target = vault();
    await install(target, game, 'first');
    await target.workspaces.update('first', { retired: true });

    expect(target.workspaces.usingType('item')).toEqual([]);
  });
});
