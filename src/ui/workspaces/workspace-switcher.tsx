import { useEffect, useState } from 'react';
import type { WorkspaceRegistry } from '../../application/workspace-registry';
import { Icon } from '../shared/icon';

export function WorkspaceSwitcher({
  workspaces,
  manage,
}: {
  workspaces: WorkspaceRegistry;
  manage: () => void;
}) {
  const [, refresh] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => workspaces.subscribe(() => refresh((version) => version + 1)), [workspaces]);

  function switchWorkspace(workspaceId: string): void {
    setPending(true);
    setError('');
    void workspaces
      .setActive(workspaceId)
      .catch((failure: unknown) => {
        setError(failure instanceof Error ? failure.message : 'Could not switch workspace.');
      })
      .finally(() => setPending(false));
  }

  return (
    <div className="tc-workspace-switcher">
      <label className="tc-workspace-pill">
        <Icon name="layers" />
        <span className="tc-visually-hidden">Workspace</span>
        <select
          aria-label="Active workspace"
          value={workspaces.getActive().id}
          disabled={pending}
          onChange={(event) => switchWorkspace(event.target.value)}
        >
          {workspaces.getSelectable().map((workspace) => (
            <option key={workspace.id} value={workspace.id}>
              {workspace.label}
            </option>
          ))}
        </select>
        <Icon name="chevron-down" className="tc-workspace-pill-chevron" />
      </label>
      <button
        type="button"
        className="tc-icon-button"
        aria-label="Manage workspaces"
        title="Manage workspaces"
        onClick={manage}
      >
        <Icon name="settings-2" />
      </button>
      {error && (
        <span className="tc-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
