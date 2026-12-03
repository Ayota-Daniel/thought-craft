/* SPDX-License-Identifier: MPL-2.0 */

import { Modal, Notice, type App } from 'obsidian';
import { createRoot, type Root } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { typeIdForLabel, type EntityTypeRegistry } from '../../application/entity-type-registry';
import { customizedBuiltinTypes, templateFromWorkspace } from '../../application/template-export';
import type { TemplateInstallation, TypeChoice } from '../../application/template-installation';
import { propertyBinding } from '../../application/template-validation';
import type { WorkspaceRegistry } from '../../application/workspace-registry';
import { ENTITY_TYPES, type EntityTypeDefinition } from '../../domain/entity-type';
import type { TemplateDefinition } from '../../domain/template';
import type { WorkspaceDefinition } from '../../domain/workspace';
import type { TemplateCatalog, TemplateEntry } from '../../infrastructure/template-catalog';
import { maxTemplateBytes, readTemplate, templateText } from '../../infrastructure/template-json';

interface Services {
  catalogue: TemplateCatalog;
  installation: TemplateInstallation;
  types: EntityTypeRegistry;
  workspaces: WorkspaceRegistry;
  workspace: WorkspaceDefinition;
}

export class TemplateManagerModal extends Modal {
  private root?: Root;

  constructor(
    app: App,
    private services: Services,
    private closed: () => void,
  ) {
    super(app);
  }

  onOpen(): void {
    this.titleEl.setText('Workspace templates');
    this.modalEl.addClass('thoughtcraft-modal', 'tc-template-manager');
    this.root = createRoot(this.contentEl);
    this.root.render(<TemplateManager services={this.services} />);
  }

  onClose(): void {
    this.root?.unmount();
    this.closed();
  }
}

function download(template: TemplateDefinition): void {
  const url = URL.createObjectURL(new Blob([templateText(template)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'template-' + template.id + '.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function templateTypeLabel(type: TemplateDefinition['types'][number]): string {
  if ('label' in type) {
    return type.label;
  }
  // Built-in references carry no label; the destination vault keeps its own.
  return ENTITY_TYPES[type.id]?.label ?? type.id;
}

/** Describes one reused global type and the Workspaces that already share it. */
function reusedTypeSummary(type: EntityTypeDefinition, workspaces: WorkspaceRegistry): string {
  const sharedWith = workspaces.usingType(type.id).map(({ label }) => label);
  if (sharedWith.length === 0) {
    return `${type.label} (${type.id})`;
  }
  return `${type.label} (${type.id}), shared with ${sharedWith.join(', ')}`;
}

function Structure({ template }: { template: TemplateDefinition }) {
  return (
    <details>
      <summary>Template structure</summary>
      <ul>
        <li>Types: {template.types.map(templateTypeLabel).join(', ') || 'None'}</li>
        <li>
          Relations:{' '}
          {template.relations.map((relation) => relation.label).join(', ') || 'Universal only'}
        </li>
        <li>
          Collections:{' '}
          {template.collections.map((collection) => collection.label).join(', ') || 'None'}
        </li>
        <li>Capabilities: {template.capabilities.join(', ') || 'None'}</li>
      </ul>
      <pre>{templateText(template)}</pre>
    </details>
  );
}

function TemplateManager({ services }: { services: Services }) {
  const [entries, setEntries] = useState<TemplateEntry[]>([]);
  const [issues, setIssues] = useState<string[]>([]);
  const [selectedId, select] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [personalName, setPersonalName] = useState('');
  const [personalVersion, setPersonalVersion] = useState('1');
  const [draft, setDraft] = useState<{
    template: TemplateDefinition;
    previousVersion?: number;
    /** Built-in types whose local label or schema the saved template does not carry. */
    localCustomizations: readonly string[];
    confirm: () => Promise<void>;
  }>();
  const selected = entries.find(({ template }) => template.id === selectedId);

  async function reload() {
    const result = await services.catalogue.list();
    setEntries(result.entries);
    setIssues(result.issues);
  }

  useEffect(() => {
    void reload().catch((failure: unknown) => setError(String(failure)));
  }, [services]);

  async function run(action: () => Promise<void>): Promise<void> {
    setPending(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally {
      setPending(false);
    }
  }

  async function prepare(
    template: TemplateDefinition,
    source: 'Community' | 'Personal',
    localCustomizations: readonly string[] = [],
  ): Promise<void> {
    setDraft(undefined);
    const plan = await services.catalogue.prepare(template, source);
    setDraft({ template, localCustomizations, ...plan });
  }

  async function prepareSavedWorkspace(): Promise<void> {
    const template = templateFromWorkspace(services.workspace, services.types, {
      id: typeIdForLabel(personalName),
      name: personalName.trim(),
      version: Number(personalVersion),
    });
    const localCustomizations = customizedBuiltinTypes(services.workspace, services.types);
    await prepare(template, 'Personal', localCustomizations);
  }

  return (
    <div className="tc-property-form">
      <label>
        Choose template
        <select value={selectedId} onChange={(event) => select(event.target.value)}>
          <option value="">Choose…</option>
          {entries.map(({ source, template }) => (
            <option key={template.id} value={template.id}>
              {template.name} · {source} · v{template.version}
            </option>
          ))}
        </select>
      </label>
      {selected && (
        <InstallForm
          key={selectedId + selected.template.version}
          template={selected.template}
          services={services}
        />
      )}
      <label>
        Import template JSON
        <input
          type="file"
          accept=".json,application/json"
          disabled={pending}
          onChange={(event) => {
            const input = event.currentTarget;
            const file = input.files?.[0];
            input.value = '';
            if (!file) return;
            void run(async () => {
              setDraft(undefined);
              if (file.size > maxTemplateBytes)
                throw new Error('A template file can be at most 256 KiB.');
              const text = new TextDecoder('utf-8', { fatal: true }).decode(
                await file.arrayBuffer(),
              );
              await prepare(readTemplate(text), 'Community');
            });
          }}
        />
      </label>
      <label>
        Save “{services.workspace.label}” as template
        <input
          type="text"
          value={personalName}
          placeholder="New template name"
          onChange={(event) => {
            setPersonalName(event.target.value);
            setDraft(undefined);
          }}
        />
      </label>
      <label>
        Content version
        <input
          type="number"
          min="1"
          step="1"
          value={personalVersion}
          onChange={(event) => {
            setPersonalVersion(event.target.value);
            setDraft(undefined);
          }}
        />
      </label>
      <button
        type="button"
        disabled={pending || !personalName.trim()}
        onClick={() => void run(prepareSavedWorkspace)}
      >
        Preview saved template
      </button>
      {draft && (
        <section aria-label="Catalogue preview">
          <h3>
            {draft.template.name} · v{draft.template.version}
          </h3>
          <p>
            {draft.previousVersion === undefined
              ? 'Add this structure to the local catalogue.'
              : `Replace catalogue version ${draft.previousVersion}. Existing Workspaces keep their structure.`}
          </p>
          <p>Review labels, descriptions, folders and property defaults before sharing.</p>
          {draft.localCustomizations.length > 0 && (
            <p className="tc-type-shared" role="note">
              Built-in types are saved as references so the template installs in any vault. Their
              local names and properties stay in this vault: {draft.localCustomizations.join(', ')}.
            </p>
          )}
          <Structure template={draft.template} />
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              void run(async () => {
                await draft.confirm();
                setDraft(undefined);
                await reload();
                select(draft.template.id);
              })
            }
          >
            Confirm catalogue change
          </button>
          <button type="button" disabled={pending} onClick={() => setDraft(undefined)}>
            Cancel
          </button>
        </section>
      )}
      {error && (
        <p role="alert" className="tc-error">
          {error}
        </p>
      )}
      {issues.map((issue) => (
        <p className="tc-error" key={issue}>
          {issue}
        </p>
      ))}
    </div>
  );
}

function InstallForm({ template, services }: { template: TemplateDefinition; services: Services }) {
  const [label, setLabel] = useState(template.name);
  const [choices, setChoices] = useState(new Map<string, TypeChoice>());
  const [plan, setPlan] = useState<ReturnType<TemplateInstallation['preview']>>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  function choose(id: string, choice: TypeChoice | undefined): void {
    const next = new Map(choices);
    if (choice) next.set(id, choice);
    else next.delete(id);
    setChoices(next);
    setPlan(undefined);
  }

  function review(): void {
    setPlan(undefined);
    setError('');
    try {
      const id =
        typeIdForLabel(label).slice(0, 55) + '-' + globalThis.crypto.randomUUID().slice(0, 12);
      setPlan(services.installation.preview({ template, label, id, choices }));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    }
  }

  async function create(): Promise<void> {
    if (!plan || pending) return;
    setPending(true);
    setError('');
    try {
      await plan.confirm();
      new Notice(`Created Workspace: ${plan.workspace.label}`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally {
      setPlan(undefined);
      setPending(false);
    }
  }

  return (
    <section className="tc-property-form" aria-label="Configure template installation">
      <p>{template.description}</p>
      <Structure template={template} />
      <button type="button" onClick={() => download(template)}>
        Export JSON
      </button>
      <label>
        Workspace name{' '}
        <input
          value={label}
          disabled={pending}
          onChange={(event) => {
            setLabel(event.target.value);
            setPlan(undefined);
          }}
        />
      </label>
      {template.types.map((type) => {
        if ('useBuiltin' in type) return null;
        const existing = services.types.get(type.id);
        const choice = choices.get(type.id);
        const replacement = choice?.mode === 'create' ? choice : undefined;
        return (
          <details key={type.id} open={existing ? true : undefined}>
            <summary>
              {type.label} ({type.id}){existing ? ' · existing ID' : ''}
            </summary>
            {existing && (
              <label>
                Resolve type
                <select
                  disabled={pending}
                  value={choice?.mode ?? ''}
                  onChange={(event) => {
                    const mode = event.target.value;
                    choose(
                      type.id,
                      mode === 'reuse'
                        ? { mode }
                        : mode === 'create'
                          ? {
                              mode,
                              id: `${template.id}-${type.id}`,
                              folderName: `${template.name}/${type.folderName}`,
                            }
                          : undefined,
                    );
                  }}
                >
                  <option value="">Choose…</option>
                  <option value="reuse">Reuse if definition is compatible</option>
                  <option value="create">Create independent variant</option>
                </select>
              </label>
            )}
            {(!existing || replacement) && (
              <>
                <label>
                  ID{' '}
                  <input
                    disabled={pending}
                    value={replacement?.id ?? type.id}
                    onChange={(event) =>
                      choose(type.id, { ...replacement, mode: 'create', id: event.target.value })
                    }
                  />
                </label>
                <label>
                  Folder{' '}
                  <input
                    disabled={pending}
                    value={replacement?.folderName ?? type.folderName}
                    onChange={(event) =>
                      choose(type.id, {
                        ...replacement,
                        mode: 'create',
                        folderName: event.target.value,
                      })
                    }
                  />
                </label>
                {type.properties.map((property) => (
                  <label key={property.key}>
                    Markdown key for {property.label}
                    <input
                      disabled={pending}
                      value={replacement?.bindings?.[property.key] ?? propertyBinding(property)}
                      onChange={(event) =>
                        choose(type.id, {
                          ...replacement,
                          mode: 'create',
                          bindings: {
                            ...replacement?.bindings,
                            [property.key]: event.target.value,
                          },
                        })
                      }
                    />
                  </label>
                ))}
              </>
            )}
          </details>
        );
      })}
      <button type="button" disabled={pending || !label.trim()} onClick={review}>
        Preview Workspace
      </button>
      {plan && (
        <section aria-label="Installation preview">
          <h3>{plan.workspace.label}</h3>
          <p>
            Reuse:{' '}
            {plan.reused.map((type) => reusedTypeSummary(type, services.workspaces)).join('; ') ||
              'None'}
          </p>
          {plan.reused.length > 0 && (
            <p className="tc-type-shared" role="note">
              Reused types stay global. Editing them later in Manage entity types changes every
              Workspace that uses them. Choose an independent variant to keep a type separate.
            </p>
          )}
          <p>
            New types:{' '}
            {plan.additions.map(({ id, folderName }) => `${id} → ${folderName}`).join(', ') ||
              'None'}
          </p>
          <p>
            Collection order:{' '}
            {plan.workspace.collections?.map(({ label }) => label).join(', ') || 'None'}
          </p>
          <details>
            <summary>Review effective definitions and references</summary>
            <pre>{JSON.stringify(plan.workspace, null, 2)}</pre>
            <pre>{JSON.stringify(plan.additions, null, 2)}</pre>
          </details>
          <button
            className="mod-cta"
            type="button"
            disabled={pending}
            onClick={() => void create()}
          >
            Create Workspace
          </button>
          <button type="button" disabled={pending} onClick={() => setPlan(undefined)}>
            Cancel
          </button>
        </section>
      )}
      {error && (
        <p className="tc-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
