import { ViewBar } from '../shared/view-bar';
import { useRef } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import type { BoardServices, BoardCommands } from './board-services';
import { BrainstormCanvas } from './brainstorm-canvas';
import { useBoardSubscriptions } from './use-board-subscriptions';

export function BrainstormApp({
  services,
  commands,
  connectSelected,
  contextRequest,
}: {
  contextRequest: { entityId: string; sequence: number } | null;
  services: BoardServices;
  commands: BoardCommands;
  connectSelected: (workspaceId: string, entityId: string) => void;
}) {
  const handledContext = useRef<typeof contextRequest>(null);
  const version = useBoardSubscriptions(services);
  const workspace = services.workspaces.getActive();
  const board = services.boards.getBoard(workspace.id);
  const canCapture = services.workspaces
    .getAvailableEntityTypes(workspace.id, services.types)
    .some((type) => type.id === 'idea');
  return (
    <div
      className="tc-brainstorm"
      id="tc-brainstorm-panel"
      role="tabpanel"
      aria-labelledby="tc-brainstorm-brainstorm-tab"
    >
      <ViewBar
        active="Brainstorm"
        workspaces={services.workspaces}
        manageWorkspaces={commands.manageWorkspaces}
        navigation={{
          inbox: commands.showInbox,
          brainstorm: () => undefined,
          collections: workspace.collections?.length ? commands.showCollections : undefined,
          story: workspace.enabledExperiences.includes('story') ? commands.showStory : undefined,
        }}
        guide={commands.showGuide}
        guideTitle="Open the Brainstorm guide"
        capture={commands.capture}
        canCapture={canCapture}
      />
      <h1 className="tc-visually-hidden">Brainstorm · {workspace.label}</h1>
      <ReactFlowProvider key={workspace.id}>
        <BrainstormCanvas
          contextRequest={contextRequest !== handledContext.current ? contextRequest : null}
          contextHandled={() => {
            handledContext.current = contextRequest;
          }}
          state={board}
          version={version}
          services={services}
          commands={commands}
          connectSelected={connectSelected}
        />
      </ReactFlowProvider>
    </div>
  );
}
