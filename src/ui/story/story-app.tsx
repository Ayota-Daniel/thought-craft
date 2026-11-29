import { useWorkspaceRevision } from '../workspaces/use-workspace-revision';
import { PlotBoard } from '../plot/plot-board';
import type { PlotService } from '../../application/plot-service';
import { useEffect, useState } from 'react';
import type { Entity } from '../../domain/entity';
import {
  storyEnabled,
  type StoryOrigin,
  type StorySection,
  type StoryType,
} from '../../application/story-query';
import type { BoardServices } from '../brainstorm/board-services';
import { ViewBar } from '../shared/view-bar';
import { Icon } from '../shared/icon';
import { StoryNavigation } from './story-navigation';
import { StoryOverview } from './story-overview';
import { StoryCollection } from './story-collection';
import { StorySetupNotice } from './story-setup-notice';

export interface StoryCommands {
  inbox: () => void;
  brainstorm: () => void;
  manageWorkspaces: () => void;
  collections?: () => void;
  manageTypes: (id: string) => void;
  open: (id: string, origin: StoryOrigin) => void;
  write: (id: string) => void;
  create: (type: StoryType, origin: StoryOrigin) => void;
  add: (id: string) => void;
  trash: (id: string) => void;
  modifiedAt: (entity: Entity) => number | undefined;
  guide: () => void;
  plotGuide: () => void;
  threadGuide: () => void;
  createPlot: (
    type: 'scene' | 'story-section',
    origin: StoryOrigin,
    sectionId: string | null,
  ) => void;
  renameSection: (id: string) => void;
  chooseSection: (id: string) => void;
  capture: () => void;
}

export function StoryApp({
  services,
  plotService,
  commands,
  section,
  navigate,
}: {
  services: BoardServices;
  plotService: PlotService;
  commands: StoryCommands;
  section: StorySection;
  navigate: (section: StorySection) => void;
}) {
  const [, refresh] = useState(0);
  useEffect(() => {
    const stops = [services.index, services.types].map((service) =>
      service.subscribe(() => refresh((version) => version + 1)),
    );
    return () => stops.forEach((stop) => stop());
  }, [services]);
  useWorkspaceRevision(services.workspaces);
  const workspace = services.workspaces.getActive();
  const enabled = storyEnabled(workspace);
  const entities = services.index.getAll();
  const origin = { workspaceId: workspace.id, section };
  const available = services.workspaces.getAvailableEntityTypes(workspace.id, services.types);
  const canCapture = available.some((type) => type.id === 'idea');
  const board = services.boards.getBoard(workspace.id);
  function openGuide(): void {
    if (section === 'plot') {
      commands.plotGuide();
    } else if (section === 'plot-thread') {
      commands.threadGuide();
    } else {
      commands.guide();
    }
  }
  return (
    <div
      className="tc-inbox tc-story"
      id="tc-story-panel"
      role={enabled ? 'tabpanel' : undefined}
      aria-labelledby={enabled ? 'tc-story-story-tab' : undefined}
    >
      <ViewBar
        active="Story"
        workspaces={services.workspaces}
        manageWorkspaces={commands.manageWorkspaces}
        navigation={{
          inbox: commands.inbox,
          brainstorm: commands.brainstorm,
          collections: workspace.collections?.length ? commands.collections : undefined,
          story: enabled ? () => undefined : undefined,
        }}
        guide={enabled ? openGuide : undefined}
        guideTitle="Open the Guide for this Story view"
        capture={commands.capture}
        canCapture={canCapture}
      />
      <div className="tc-page">
        {enabled ? (
          <>
            <header className="tc-page-header tc-story-header">
              <div>
                <span className="tc-eyebrow">
                  <Icon name="book-open" />
                  Story
                </span>
                <h1>{workspace.label}</h1>
              </div>
            </header>
            <StoryNavigation section={section} navigate={navigate} />
            {section === 'overview' ? (
              <StoryOverview
                entities={entities}
                workspaceId={workspace.id}
                canCreateScene={available.some((type) => type.id === 'scene')}
                createScene={() =>
                  commands.create('scene', { workspaceId: workspace.id, section: 'scene' })
                }
                write={commands.write}
                modifiedAt={commands.modifiedAt}
                navigate={navigate}
              />
            ) : section === 'plot' ? (
              <PlotBoard
                key={`plot:${workspace.id}`}
                index={services.index}
                workspaceId={workspace.id}
                service={plotService}
                writer={services.writer}
                canCreateThread={available.some((type) => type.id === 'plot-thread')}
                canCreateScene={available.some((type) => type.id === 'scene')}
                canCreateSection={available.some((type) => type.id === 'story-section')}
                commands={{
                  create: (type, sectionId) => commands.createPlot(type, origin, sectionId),
                  focus: (id) => commands.open(id, origin),
                  write: commands.write,
                  rename: commands.renameSection,
                  chooseSection: commands.chooseSection,
                  threadGuide: commands.threadGuide,
                  createThread: () => commands.create('plot-thread', origin),
                }}
              />
            ) : (
              <StoryCollection
                key={`${workspace.id}:${section}`}
                entities={entities}
                workspaceId={workspace.id}
                type={section}
                typeLabel={services.types.label(section)}
                available={Boolean(
                  services.types.get(section) && !services.types.get(section)?.retired,
                )}
                enabled={workspace.enabledEntityTypeIds.includes(section)}
                create={() => commands.create(section, origin)}
                open={(id) => commands.open(id, origin)}
                add={commands.add}
                trash={commands.trash}
                manageTypes={() => commands.manageTypes(section)}
                isOnBoard={(id) => Boolean(board.nodes[id])}
              />
            )}
            <StorySetupNotice
              key={workspace.id}
              workspaceId={workspace.id}
              workspaces={services.workspaces}
              types={services.types}
              manageTypes={commands.manageTypes}
            />
          </>
        ) : (
          <section className="tc-empty">
            <Icon name="book-open" className="tc-empty-icon" />
            <h1>Story is not enabled in {workspace.label}.</h1>
            <p>
              Enable Story in Manage workspaces. Your notes and board stay available in Inbox and
              Brainstorm.
            </p>
            <button onClick={commands.manageWorkspaces}>Manage workspaces</button>
          </section>
        )}
      </div>
    </div>
  );
}
