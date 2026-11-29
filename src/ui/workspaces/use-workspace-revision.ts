import { useSyncExternalStore } from 'react';
import type { WorkspaceRegistry } from '../../application/workspace-registry';

export function useWorkspaceRevision(workspaces: WorkspaceRegistry): number {
  return useSyncExternalStore(workspaces.subscribe, workspaces.getRevision);
}
