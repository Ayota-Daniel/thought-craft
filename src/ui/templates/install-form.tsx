/* SPDX-License-Identifier: MPL-2.0 */

import { useState } from 'react';
import { typeIdForLabel, type EntityTypeRegistry } from '../../application/entity-type-registry';
import type {
  InstallationPlan,
  TemplateInstallation,
  TypeChoice,
} from '../../application/template-installation';
import { propertyBinding } from '../../application/template-validation';
import type { WorkspaceRegistry } from '../../application/workspace-registry';
import type { TemplateDefinition, TemplateType } from '../../domain/template';
import { TemplateSummary, downloadTemplate, reusedTypeSummary } from './template-summary';

export interface InstallServices {
  installation: TemplateInstallation;
  types: EntityTypeRegistry;
  workspaces: WorkspaceRegistry;
  /** Selects a Workspace and shows it. A separate write from the installation (ADR-054). */
  openWorkspace: (id: string) => Promise<void>;
}

type CustomType = Exclude<TemplateType, { useBuiltin: true }>;
type VariantChoice = Extract<TypeChoice, { mode: 'create' }>;
type Plan = InstallationPlan & { confirm: () => Promise<void> };

function message(failure: unknown): string {
  return failure instanceof Error ? failure.message : String(failure);
}

function defaultVariant(template: TemplateDefinition, type: CustomType): VariantChoice {
  return {
    mode: 'create',
    id: `${template.id}-${type.id}`,
    label: `${type.label} — ${template.name}`,
    folderName: `${template.name}/${type.folderName}`,
  };
}

/**
 * Installs one template. Without conflicts it asks only for a name; existing type IDs show
 * their resolution directly, and identifiers, folders and Markdown keys stay under
 * Advanced options.
 */
export function InstallForm({
  template,
  services,
}: {
  template: TemplateDefinition;
  services: InstallServices;
}) {
  const [label, setLabel] = useState(template.name);
  const [choices, setChoices] = useState(new Map<string, TypeChoice>());
  const [plan, setPlan] = useState<Plan>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<{ id: string; label: string }>();
  const [openError, setOpenError] = useState('');

  const customTypes = template.types.filter((type): type is CustomType => !('useBuiltin' in type));
  const conflicts = customTypes.filter((type) => services.types.get(type.id) !== undefined);
  const others = customTypes.filter((type) => services.types.get(type.id) === undefined);

  function choose(id: string, choice: TypeChoice | undefined): void {
    const next = new Map(choices);
    if (choice) next.set(id, choice);
    else next.delete(id);
    setChoices(next);
    setPlan(undefined);
  }

  function review(): void {
    if (pending) return;
    setPlan(undefined);
    setError('');
    setCreated(undefined);
    try {
      const randomSuffix = globalThis.crypto.randomUUID().slice(0, 12);
      const id = typeIdForLabel(label).slice(0, 55) + '-' + randomSuffix;
      setPlan(services.installation.preview({ template, label, id, choices }));
    } catch (failure) {
      setError(message(failure));
    }
  }

  async function create(): Promise<void> {
    if (!plan || pending) return;
    setPending(true);
    setError('');
    try {
      await plan.confirm();
      setCreated({ id: plan.workspace.id, label: plan.workspace.label });
    } catch (failure) {
      setError(message(failure));
    } finally {
      setPlan(undefined);
      setPending(false);
    }
  }

  async function openCreated(): Promise<void> {
    if (!created || pending) return;
    setPending(true);
    setOpenError('');
    try {
      await services.openWorkspace(created.id);
    } catch (failure) {
      setOpenError(message(failure));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="tc-property-form" aria-label="Configure template installation">
      <h3>{template.name}</h3>
      {template.description && <p>{template.description}</p>}
      <TemplateSummary template={template} />
      <form
        className="tc-property-form"
        onSubmit={(event) => {
          event.preventDefault();
          review();
        }}
      >
        <label>
          Workspace name{' '}
          <input
            value={label}
            required
            disabled={pending}
            onChange={(event) => {
              setLabel(event.target.value);
              setPlan(undefined);
            }}
          />
        </label>
        {conflicts.length > 0 && (
          <fieldset disabled={pending}>
            <legend>Types that already exist</legend>
            <p className="tc-inspector-hint">
              Reuse shares the existing definition with this Workspace. A variant is a separate type
              that only this Workspace uses.
            </p>
            {conflicts.map((type) => (
              <ConflictResolver
                key={type.id}
                type={type}
                choice={choices.get(type.id)}
                variant={defaultVariant(template, type)}
                existingLabel={services.types.distinctLabel(type.id)}
                choose={(choice) => choose(type.id, choice)}
              />
            ))}
          </fieldset>
        )}
        {others.length > 0 && (
          <details className="tc-advanced-options">
            <summary>Advanced options</summary>
            <p className="tc-inspector-hint">
              Internal IDs, folders and Markdown keys of the new types. The defaults suit most
              vaults.
            </p>
            {others.map((type) => (
              <fieldset key={type.id} disabled={pending}>
                <legend>{type.label}</legend>
                <VariantFields
                  type={type}
                  choice={choices.get(type.id)}
                  choose={(choice) => choose(type.id, choice)}
                />
              </fieldset>
            ))}
          </details>
        )}
        <div className="tc-property-form-footer">
          <button type="submit" disabled={pending || !label.trim()}>
            Preview Workspace
          </button>
          <button type="button" onClick={() => downloadTemplate(template)}>
            Export JSON
          </button>
        </div>
      </form>
      {plan && (
        <InstallationPreview
          plan={plan}
          services={services}
          pending={pending}
          create={() => void create()}
          cancel={() => setPlan(undefined)}
        />
      )}
      {created && (
        <section className="tc-template-created" aria-label="Workspace created">
          <p role="status">Created the Workspace {created.label}.</p>
          <button
            className="mod-cta"
            type="button"
            disabled={pending}
            onClick={() => void openCreated()}
          >
            Open Workspace
          </button>
          {openError && (
            <p className="tc-error" role="alert">
              The Workspace was created, but could not be opened: {openError} Select it from the
              Workspace menu instead.
            </p>
          )}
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

function ConflictResolver({
  type,
  choice,
  variant,
  existingLabel,
  choose,
}: {
  type: CustomType;
  choice: TypeChoice | undefined;
  variant: VariantChoice;
  existingLabel: string;
  choose: (choice: TypeChoice | undefined) => void;
}) {
  return (
    <div className="tc-template-conflict">
      <label>
        {type.label}: existing type {existingLabel}
        <select
          aria-label={`Resolve ${type.label}`}
          value={choice?.mode ?? ''}
          onChange={(event) => {
            const mode = event.target.value;
            if (mode === 'reuse') choose({ mode });
            else if (mode === 'create') choose(variant);
            else choose(undefined);
          }}
        >
          <option value="">Choose…</option>
          <option value="reuse">Reuse the existing type</option>
          <option value="create">Create an independent variant</option>
        </select>
      </label>
      {choice?.mode === 'create' && (
        <VariantFields type={type} choice={choice} choose={choose} showName />
      )}
    </div>
  );
}

/** Editable identity of a new type. Any edit turns the entry into an explicit variant choice. */
function VariantFields({
  type,
  choice,
  choose,
  showName = false,
}: {
  type: CustomType;
  choice: TypeChoice | undefined;
  choose: (choice: TypeChoice) => void;
  showName?: boolean;
}) {
  const variant = choice?.mode === 'create' ? choice : undefined;
  const update = (change: Partial<VariantChoice>) =>
    choose({ ...variant, ...change, mode: 'create' });
  return (
    <>
      {showName && (
        <label>
          Variant name{' '}
          <input
            value={variant?.label ?? type.label}
            onChange={(event) => update({ label: event.target.value })}
          />
        </label>
      )}
      <label>
        Type ID{' '}
        <input
          value={variant?.id ?? type.id}
          onChange={(event) => update({ id: event.target.value })}
        />
      </label>
      <label>
        Folder{' '}
        <input
          value={variant?.folderName ?? type.folderName}
          onChange={(event) => update({ folderName: event.target.value })}
        />
      </label>
      {type.properties.length > 0 && (
        <details>
          <summary>Markdown keys</summary>
          {type.properties.map((property) => (
            <label key={property.key}>
              {property.label}{' '}
              <input
                value={variant?.bindings?.[property.key] ?? propertyBinding(property)}
                onChange={(event) =>
                  update({ bindings: { ...variant?.bindings, [property.key]: event.target.value } })
                }
              />
            </label>
          ))}
        </details>
      )}
    </>
  );
}

function InstallationPreview({
  plan,
  services,
  pending,
  create,
  cancel,
}: {
  plan: Plan;
  services: InstallServices;
  pending: boolean;
  create: () => void;
  cancel: () => void;
}) {
  const reused = plan.reused.map((type) =>
    reusedTypeSummary(type, services.types, services.workspaces),
  );
  const additions = plan.additions.map((type) => `${type.label} (folder ${type.folderName})`);
  const collections = plan.workspace.collections?.map((collection) => collection.label) ?? [];
  return (
    <section aria-label="Installation preview">
      <h3>{plan.workspace.label}</h3>
      <ul>
        <li>New types: {additions.join(', ') || 'None'}</li>
        <li>Reused types: {reused.join('; ') || 'None'}</li>
        <li>Collections, in order: {collections.join(', ') || 'None'}</li>
      </ul>
      {plan.reused.length > 0 && (
        <p className="tc-type-shared" role="note">
          Reused types stay global. Editing them later in Manage entity types changes every
          Workspace that uses them. Choose an independent variant to keep a type separate.
        </p>
      )}
      <p className="tc-inspector-hint">No note is created or changed by this installation.</p>
      <details>
        <summary>Effective definitions (JSON)</summary>
        <pre>{JSON.stringify(plan.workspace, null, 2)}</pre>
        <pre>{JSON.stringify(plan.additions, null, 2)}</pre>
      </details>
      <div className="tc-property-form-footer">
        <button className="mod-cta" type="button" disabled={pending} onClick={create}>
          Create Workspace
        </button>
        <button type="button" disabled={pending} onClick={cancel}>
          Cancel
        </button>
      </div>
    </section>
  );
}
