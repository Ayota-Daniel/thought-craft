/* SPDX-License-Identifier: MPL-2.0 */

import { Modal, type App } from 'obsidian';
import { createRoot, type Root } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { typeIdForLabel } from '../../application/entity-type-registry';
import { customizedBuiltinTypes, templateFromWorkspace } from '../../application/template-export';
import type { TemplateDefinition } from '../../domain/template';
import type { WorkspaceDefinition } from '../../domain/workspace';
import type { TemplateCatalog, TemplateEntry } from '../../infrastructure/template-catalog';
import { maxTemplateBytes, readTemplate } from '../../infrastructure/template-json';
import { InstallForm, type InstallServices } from './install-form';
import { TemplateSummary, usesBuiltinReferences } from './template-summary';

export interface TemplateServices extends InstallServices {
  catalogue: TemplateCatalog;
  /** The Workspace offered for Save as template. */
  workspace: WorkspaceDefinition;
}

export class TemplateManagerModal extends Modal {
  private root?: Root;

  constructor(
    app: App,
    private services: TemplateServices,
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

interface CatalogueDraft {
  template: TemplateDefinition;
  previousVersion?: number;
  /** Built-in types whose local label or schema the saved template does not carry. */
  localCustomizations: readonly string[];
  confirm: () => Promise<void>;
}

function message(failure: unknown): string {
  return failure instanceof Error ? failure.message : String(failure);
}

export function TemplateManager({ services }: { services: TemplateServices }) {
  const [entries, setEntries] = useState<TemplateEntry[]>([]);
  const [issues, setIssues] = useState<string[]>([]);
  const [selectedId, select] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [personalName, setPersonalName] = useState('');
  const [personalVersion, setPersonalVersion] = useState('1');
  const [draft, setDraft] = useState<CatalogueDraft>();
  const [removal, setRemoval] = useState<{ path: string; confirm: () => Promise<void> }>();
  const selected = entries.find(({ template }) => template.id === selectedId);

  async function reload(): Promise<void> {
    const result = await services.catalogue.list();
    setEntries(result.entries);
    setIssues(result.issues);
  }

  useEffect(() => {
    void reload().catch((failure: unknown) => setError(message(failure)));
  }, [services]);

  async function run(action: () => Promise<void>): Promise<void> {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError(message(failure));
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

  async function importFile(file: File): Promise<void> {
    setDraft(undefined);
    if (file.size > maxTemplateBytes) throw new Error('A template file can be at most 256 KiB.');
    const bytes = await file.arrayBuffer();
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    await prepare(readTemplate(text), 'Community');
  }

  async function confirmDraft(current: CatalogueDraft): Promise<void> {
    await current.confirm();
    setDraft(undefined);
    await reload();
    select(current.template.id);
  }

  async function confirmRemoval(current: { confirm: () => Promise<void> }): Promise<void> {
    setRemoval(undefined);
    await current.confirm();
    select('');
    await reload();
  }

  /** Shows the removal confirmation outside `run`, so its Cancel button can take focus. */
  function askRemoval(entry: TemplateEntry): void {
    setError('');
    try {
      setRemoval(services.catalogue.prepareRemoval(entry));
    } catch (failure) {
      setError(message(failure));
    }
  }

  function chooseTemplate(id: string): void {
    select(id);
    setRemoval(undefined);
    setError('');
  }

  return (
    <div className="tc-property-form">
      <section aria-label="Create a Workspace from a template">
        <label>
          Choose template
          <select value={selectedId} onChange={(event) => chooseTemplate(event.target.value)}>
            <option value="">Choose…</option>
            {entries.map(({ source, template }) => (
              <option key={template.id} value={template.id}>
                {template.name} · {source} · v{template.version}
              </option>
            ))}
          </select>
        </label>
        {selected && (
          <>
            <InstallForm
              key={selectedId + selected.template.version}
              template={selected.template}
              services={services}
            />
            {selected.source !== 'Official' && (
              <button type="button" disabled={pending} onClick={() => askRemoval(selected)}>
                Remove from catalogue…
              </button>
            )}
          </>
        )}
        {selected && removal && (
          <RemovalConfirmation
            name={selected.template.name}
            path={removal.path}
            pending={pending}
            confirm={() => void run(() => confirmRemoval(removal))}
            cancel={() => setRemoval(undefined)}
          />
        )}
      </section>
      <section aria-label="Import a template">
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
              if (file) void run(() => importFile(file));
            }}
          />
        </label>
      </section>
      <form
        aria-label="Save as template"
        className="tc-property-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (personalName.trim()) void run(prepareSavedWorkspace);
        }}
      >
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
        <button type="submit" disabled={pending || !personalName.trim()}>
          Preview saved template
        </button>
      </form>
      {draft && (
        <CatalogueDraftPreview
          draft={draft}
          pending={pending}
          confirm={() => void run(() => confirmDraft(draft))}
          cancel={() => setDraft(undefined)}
        />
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

function CatalogueDraftPreview({
  draft,
  pending,
  confirm,
  cancel,
}: {
  draft: CatalogueDraft;
  pending: boolean;
  confirm: () => void;
  cancel: () => void;
}) {
  const replacing = draft.previousVersion !== undefined;
  return (
    <section aria-label="Catalogue preview">
      <h3>
        {draft.template.name} · v{draft.template.version}
      </h3>
      <p>
        {replacing
          ? `Replace catalogue version ${draft.previousVersion}. Existing Workspaces keep their structure.`
          : 'Add this structure to the local catalogue.'}
      </p>
      <p>Review labels, descriptions, folders and property defaults before sharing.</p>
      {usesBuiltinReferences(draft.template) && (
        <p className="tc-type-shared" role="note">
          Built-in types such as Idea are saved as references: a vault that installs this template
          keeps its own definitions of them.
          {draft.localCustomizations.length > 0 &&
            ` Your changes to ${draft.localCustomizations.join(', ')} (names and properties) are not included.`}{' '}
          Installing elsewhere may still ask you to resolve types that already exist.
        </p>
      )}
      <TemplateSummary template={draft.template} />
      <div className="tc-property-form-footer">
        <button type="button" className="mod-cta" disabled={pending} onClick={confirm}>
          Confirm catalogue change
        </button>
        <button type="button" disabled={pending} onClick={cancel}>
          Cancel
        </button>
      </div>
    </section>
  );
}

function RemovalConfirmation({
  name,
  path,
  pending,
  confirm,
  cancel,
}: {
  name: string;
  path: string;
  pending: boolean;
  confirm: () => void;
  cancel: () => void;
}) {
  return (
    <section className="tc-type-shared" role="alertdialog" aria-label="Confirm template removal">
      <p>
        Move {name} ({path}) to the trash? Workspaces created from it keep their structure, and no
        note is deleted.
      </p>
      <div className="tc-property-form-footer">
        <button type="button" className="mod-warning" disabled={pending} onClick={confirm}>
          Move to trash
        </button>
        <button type="button" disabled={pending} autoFocus onClick={cancel}>
          Cancel
        </button>
      </div>
    </section>
  );
}
