import { useWorkspaceRevision } from '../workspaces/use-workspace-revision';
import { useEffect, useState } from 'react';
import type { BoardServices } from './board-services';

export function useBoardSubscriptions(services: BoardServices): number {
  const workspaceRevision = useWorkspaceRevision(services.workspaces);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const refresh = () => setVersion((current) => current + 1);
    const unsubscribe = [
      services.index.subscribe(refresh),
      services.types.subscribe(refresh),
      services.boards.subscribe(refresh),
    ];
    return () => unsubscribe.forEach((stop) => stop());
  }, [services]);
  return version + workspaceRevision;
}
