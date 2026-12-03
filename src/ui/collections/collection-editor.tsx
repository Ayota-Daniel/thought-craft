/* SPDX-License-Identifier: MPL-2.0 */

import { useState } from 'react';
import { typeIdForLabel, type EntityTypeRegistry } from '../../application/entity-type-registry';
import type { CollectionDefinition, WorkspaceDefinition } from '../../domain/workspace';

export function CollectionEditor({
  workspace,
  types,
  pending,
  submit,
}: {
  workspace: WorkspaceDefinition;
  types: EntityTypeRegistry;
  pending: boolean;
  /** Saves against the Workspace version the draft started from; resolves true when saved. */
  submit: (
    edited: WorkspaceDefinition,
    collections: readonly CollectionDefinition[],
  ) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState([...(workspace.collections ?? [])]);
  // The Workspace version the draft started from. A newer version must not erase the draft.
  const [base, setBase] = useState(workspace);
  const changedElsewhere = editing && base !== workspace;
  const enabled = workspace.enabledEntityTypeIds;

  function startEditing(): void {
    setDraft([...(workspace.collections ?? [])]);
    setBase(workspace);
    setEditing(true);
  }

  async function saveDraft(): Promise<void> {
    if (pending) return;
    const saved = await submit(base, draft);
    if (saved) setEditing(false);
  }
  function edit(index: number, change: Partial<CollectionDefinition>): void {
    setDraft(draft.map((item, position) => (index === position ? { ...item, ...change } : item)));
  }
  function reorder(index: number, position: number): void {
    const next = [...draft];
    [next[index], next[position]] = [next[position]!, next[index]!];
    setDraft(next);
  }
  function add(): void {
    if (!enabled[0]) return;
    const base = typeIdForLabel(enabled[0]);
    let id = base;
    let suffix = 2;
    while (draft.some((collection) => collection.id === id)) id = base + '-' + suffix++;
    setDraft([...draft, { id, typeId: enabled[0], label: types.distinctLabel(enabled[0]) }]);
  }
  return (
    <section aria-label="Configure collections">
      <h3>Collections</h3>
      {editing ? (
        <form
          className="tc-property-form"
          onSubmit={(event) => {
            event.preventDefault();
            void saveDraft();
          }}
        >
          {changedElsewhere && (
            <p className="tc-type-shared" role="note">
              This Workspace changed elsewhere. Your draft is kept, but saving it will be refused.
              <button type="button" onClick={startEditing}>
                Discard draft and reload
              </button>
            </p>
          )}
          {draft.map(({ id, typeId, label, hint }, index) => (
            <fieldset key={id} disabled={pending}>
              <legend>{label || id}</legend>
              <label>
                Label{' '}
                <input
                  required
                  value={label}
                  onChange={(event) => edit(index, { label: event.target.value })}
                />
              </label>
              <label>
                Type{' '}
                <select
                  value={typeId}
                  onChange={(event) => edit(index, { typeId: event.target.value })}
                >
                  {!enabled.includes(typeId) && <option value={typeId}>{typeId} (disabled)</option>}
                  {enabled.map((type) => (
                    <option key={type} value={type}>
                      {types.distinctLabel(type)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Starting hint{' '}
                <input
                  value={hint ?? ''}
                  onChange={(event) => edit(index, { hint: event.target.value })}
                />
              </label>
              <button
                type="button"
                disabled={index === 0}
                onClick={() => reorder(index, index - 1)}
              >
                Move earlier
              </button>
              <button
                type="button"
                disabled={index === draft.length - 1}
                onClick={() => reorder(index, index + 1)}
              >
                Move later
              </button>
              <button
                type="button"
                onClick={() => setDraft(draft.filter((entry) => entry.id !== id))}
              >
                Remove collection
              </button>
            </fieldset>
          ))}
          <button type="button" disabled={pending || !enabled.length} onClick={add}>
            Add collection
          </button>
          <button type="submit" disabled={pending}>
            Save collections
          </button>
          <button type="button" disabled={pending} onClick={() => setEditing(false)}>
            Cancel
          </button>
        </form>
      ) : (
        <button type="button" disabled={pending} onClick={startEditing}>
          Edit collections…
        </button>
      )}
    </section>
  );
}
