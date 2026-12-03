// @vitest-environment jsdom
/* SPDX-License-Identifier: MPL-2.0 */

/*
 * Interface tests for the M17 template components (M17C P3-4). They render the real React
 * components in jsdom. Obsidian layout, themes and focus behaviour stay in the native recipe.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { EntityTypeRegistry } from '../src/application/entity-type-registry';
import { RegistryWrites } from '../src/application/registry-writes';
import { WorkspaceRegistry } from '../src/application/workspace-registry';
import { TemplateInstallation, type TypeChoice } from '../src/application/template-installation';
import { TemplateCatalog } from '../src/infrastructure/template-catalog';
import { readTemplate } from '../src/infrastructure/template-json';
import { InstallForm, type InstallServices } from '../src/ui/templates/install-form';
import { TemplateManager } from '../src/ui/templates/template-manager';
import { TypeManager } from '../src/ui/types/type-manager-modal';
import official from '../src/templates/official.json';

const game = readTemplate(
  JSON.stringify(official.find((template) => template.id === 'game-design')),
);

afterEach(cleanup);

function vault(persist = vi.fn(async () => undefined)) {
  const writes = new RegistryWrites();
  const types = new EntityTypeRegistry(undefined, async () => undefined, writes);
  const workspaces = new WorkspaceRegistry(
    undefined,
    'default',
    ['idea'],
    async () => undefined,
    writes,
  );
  const installation = new TemplateInstallation(types, workspaces, persist);
  const openWorkspace = vi.fn(async (id: string) => void id);
  const services: InstallServices = { installation, types, workspaces, openWorkspace };
  return { types, workspaces, installation, persist, openWorkspace, services };
}

async function installGame(target: ReturnType<typeof vault>, id: string, reuse = false) {
  const choices = new Map<string, TypeChoice>(
    reuse ? game.types.map(({ id: typeId }) => [typeId, { mode: 'reuse' }]) : [],
  );
  await target.installation.preview({ template: game, id, label: id, choices }).confirm();
}

function memoryCatalogue() {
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

describe('installation form', () => {
  it('asks only for a name when nothing conflicts, with technical fields folded away', async () => {
    const target = vault();
    render(<InstallForm template={game} services={target.services} />);

    expect(screen.queryByText('Types that already exist')).toBeNull();
    const advanced = screen.getByText('Advanced options').closest('details')!;
    expect(advanced.open).toBe(false);
    expect(within(advanced).getAllByLabelText(/Type ID/).length).toBe(4);
    expect(screen.getByText('Template JSON').closest('details')!.open).toBe(false);

    // Enter in the name field previews; it never creates.
    fireEvent.submit(screen.getByLabelText(/Workspace name/));
    const preview = await screen.findByRole('region', { name: 'Installation preview' });
    expect(target.persist).not.toHaveBeenCalled();

    fireEvent.click(within(preview).getByRole('button', { name: 'Create Workspace' }));
    const created = await screen.findByRole('region', { name: 'Workspace created' });
    expect(target.persist).toHaveBeenCalledTimes(1);

    fireEvent.click(within(created).getByRole('button', { name: 'Open Workspace' }));
    await waitFor(() => expect(target.openWorkspace).toHaveBeenCalledTimes(1));
    const createdId = target.openWorkspace.mock.calls[0]![0];
    expect(target.workspaces.get(createdId)?.label).toBe('Game Design');
  });

  it('shows the resolution of existing types directly and explains sharing', async () => {
    const target = vault();
    await installGame(target, 'first');
    render(<InstallForm template={game} services={target.services} />);

    expect(screen.getByText('Types that already exist')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Preview Workspace' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/explicit reuse/);

    for (const select of screen.getAllByLabelText(/^Resolve /)) {
      fireEvent.change(select, { target: { value: 'reuse' } });
    }
    fireEvent.click(screen.getByRole('button', { name: 'Preview Workspace' }));
    const preview = await screen.findByRole('region', { name: 'Installation preview' });
    expect(preview.textContent).toMatch(/shared with first/);
    expect(within(preview).getByRole('note').textContent).toMatch(/stay global/);
  });

  it('offers a named variant with editable identity when chosen', async () => {
    const target = vault();
    await installGame(target, 'first');
    render(<InstallForm template={game} services={target.services} />);

    fireEvent.change(screen.getByLabelText('Resolve Item'), { target: { value: 'create' } });
    const name = screen.getByLabelText(/Variant name/) as HTMLInputElement;
    expect(name.value).toBe('Item — Game Design');
  });

  it('refuses a stale preview and keeps the form', async () => {
    const target = vault();
    render(<InstallForm template={game} services={target.services} />);
    fireEvent.click(screen.getByRole('button', { name: 'Preview Workspace' }));
    const preview = await screen.findByRole('region', { name: 'Installation preview' });

    await target.types.updateType('idea', { label: 'Thought' });
    fireEvent.click(within(preview).getByRole('button', { name: 'Create Workspace' }));

    expect((await screen.findByRole('alert')).textContent).toMatch(/Configuration changed/);
    expect(target.persist).not.toHaveBeenCalled();
    expect((screen.getByLabelText(/Workspace name/) as HTMLInputElement).value).toBe('Game Design');
  });

  it('reports a save error without losing the entered name', async () => {
    const target = vault(vi.fn(async () => Promise.reject(new Error('disk full'))));
    render(<InstallForm template={game} services={target.services} />);
    fireEvent.change(screen.getByLabelText(/Workspace name/), { target: { value: 'Forge' } });
    fireEvent.click(screen.getByRole('button', { name: 'Preview Workspace' }));
    const preview = await screen.findByRole('region', { name: 'Installation preview' });
    fireEvent.click(within(preview).getByRole('button', { name: 'Create Workspace' }));

    expect((await screen.findByRole('alert')).textContent).toMatch(/disk full/);
    expect(screen.queryByRole('region', { name: 'Workspace created' })).toBeNull();
    expect((screen.getByLabelText(/Workspace name/) as HTMLInputElement).value).toBe('Forge');
  });

  it('keeps the creation visible when opening the Workspace fails', async () => {
    const target = vault();
    target.openWorkspace.mockRejectedValueOnce(new Error('selection not saved'));
    render(<InstallForm template={game} services={target.services} />);
    fireEvent.click(screen.getByRole('button', { name: 'Preview Workspace' }));
    const preview = await screen.findByRole('region', { name: 'Installation preview' });
    fireEvent.click(within(preview).getByRole('button', { name: 'Create Workspace' }));
    const created = await screen.findByRole('region', { name: 'Workspace created' });

    fireEvent.click(within(created).getByRole('button', { name: 'Open Workspace' }));
    const alert = await within(created).findByRole('alert');
    expect(alert.textContent).toMatch(/was created, but could not be opened: selection not saved/);
    expect(within(created).getByRole('status').textContent).toMatch(/Created the Workspace/);
  });
});

describe('catalogue management', () => {
  async function manager() {
    const target = vault();
    const { files, trashed, catalogue } = memoryCatalogue();
    const shared = readTemplate(JSON.stringify({ ...game, id: 'shared-game', name: 'Shared' }));
    await (await catalogue.prepare(shared, 'Community')).confirm();
    render(
      <TemplateManager
        services={{
          ...target.services,
          catalogue,
          workspace: target.workspaces.getActive(),
        }}
      />,
    );
    await screen.findByRole('option', { name: /Shared · Community/ });
    return { files, trashed };
  }

  it('protects official templates', async () => {
    await manager();
    fireEvent.change(screen.getByLabelText('Choose template'), { target: { value: 'story' } });
    expect(screen.queryByRole('button', { name: /Remove from catalogue/ })).toBeNull();
  });

  it('removes a local template only after an explicit confirmation', async () => {
    const { trashed } = await manager();
    fireEvent.change(screen.getByLabelText('Choose template'), {
      target: { value: 'shared-game' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Remove from catalogue/ }));
    let dialog = await screen.findByRole('alertdialog', { name: 'Confirm template removal' });
    expect(document.activeElement?.textContent).toBe('Cancel');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(trashed).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: /Remove from catalogue/ }));
    dialog = await screen.findByRole('alertdialog', { name: 'Confirm template removal' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Move to trash' }));
    await waitFor(() =>
      expect(trashed).toEqual(['Thoughtcraft/templates/community/template-shared-game.json']),
    );
    await waitFor(() =>
      expect(screen.queryByRole('option', { name: /Shared · Community/ })).toBeNull(),
    );
  });

  it('warns before saving that built-in customisations are not exported', async () => {
    const target = vault();
    await target.types.addProperty('idea', {
      key: 'mood',
      label: 'Mood',
      type: 'text',
      retired: false,
    });
    const { catalogue } = memoryCatalogue();
    render(
      <TemplateManager
        services={{ ...target.services, catalogue, workspace: target.workspaces.getActive() }}
      />,
    );
    fireEvent.change(screen.getByPlaceholderText('New template name'), {
      target: { value: 'My base' },
    });
    fireEvent.submit(screen.getByPlaceholderText('New template name'));

    const preview = await screen.findByRole('region', { name: 'Catalogue preview' });
    const note = within(preview).getByRole('note').textContent ?? '';
    expect(note).toMatch(/Your changes to Idea \(names and properties\) are not included/);
    expect(note).toMatch(/may still ask you to resolve/);
    expect(note).not.toMatch(/any vault/);
  });
});

describe('shared type confirmation', () => {
  async function sharedItem() {
    const target = vault();
    await installGame(target, 'first');
    await installGame(target, 'second', true);
    render(<TypeManager registry={target.types} workspaces={target.workspaces} initialId="item" />);
    return target;
  }

  function submitDisplayName(value: string) {
    const input = screen.getByLabelText('Display name');
    fireEvent.change(input, { target: { value } });
    fireEvent.submit(input);
  }

  it('names the Workspaces and saves nothing before approval', async () => {
    const target = await sharedItem();
    expect(screen.getByRole('note').textContent).toMatch(/2 active Workspaces \(first, second\)/);

    submitDisplayName('Loot');
    const dialog = await screen.findByRole('alertdialog', { name: 'Confirm shared change' });
    // Enter on the initially focused button cancels.
    expect(document.activeElement?.textContent).toBe('Cancel');
    expect(target.types.label('item')).toBe('Item');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(target.types.label('item')).toBe('Item');

    submitDisplayName('Loot');
    const again = await screen.findByRole('alertdialog', { name: 'Confirm shared change' });
    fireEvent.click(within(again).getByRole('button', { name: 'Apply to 2 Workspaces' }));
    await waitFor(() => expect(target.types.label('item')).toBe('Loot'));
  });

  it('covers schema changes too', async () => {
    const target = await sharedItem();
    fireEvent.click(screen.getByRole('button', { name: '+ Add schema property' }));
    fireEvent.change(screen.getByLabelText('Property label'), { target: { value: 'Weight' } });
    fireEvent.submit(screen.getByLabelText('Property label'));

    await screen.findByRole('alertdialog', { name: 'Confirm shared change' });
    expect(target.types.get('item')?.properties.some(({ key }) => key === 'weight')).toBe(false);
  });

  it('disables an approval that became stale', async () => {
    const target = await sharedItem();
    submitDisplayName('Loot');
    const dialog = await screen.findByRole('alertdialog', { name: 'Confirm shared change' });

    await target.types.updateType('item', { folderName: 'Elsewhere' });
    await waitFor(() => expect(dialog.textContent).toMatch(/changed while this confirmation/));
    const apply = within(dialog).getByRole('button', { name: 'Apply to 2 Workspaces' });
    expect((apply as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(apply);
    expect(target.types.label('item')).toBe('Item');
  });
});
