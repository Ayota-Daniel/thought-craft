import type { ReactNode } from 'react';
import type { WorkspaceRegistry } from '../../application/workspace-registry';
import { WorkspaceSwitcher } from '../workspaces/workspace-switcher';
import { WorkspaceTabs, type WorkspaceView } from './workspace-tabs';
import { Icon } from './icon';

export interface ViewBarNavigation {
  inbox: () => void;
  brainstorm: () => void;
  /** Present only when Story is enabled in the active Workspace. */
  story?: () => void;
  collections?: () => void;
}

/**
 * The single bar shared by Inbox, Brainstorm and Story: active Workspace on
 * the left, existing views in the middle, contextual help and Capture on the
 * right. It only arranges existing controls; navigation stays in the views.
 */
export function ViewBar({
  active,
  workspaces,
  manageWorkspaces,
  navigation,
  guide,
  guideTitle,
  capture,
  canCapture = true,
  children,
}: {
  active: WorkspaceView;
  workspaces: WorkspaceRegistry;
  manageWorkspaces: () => void;
  navigation: ViewBarNavigation;
  guide?: () => void;
  guideTitle?: string;
  capture?: () => void;
  canCapture?: boolean;
  children?: ReactNode;
}) {
  return (
    <header className="tc-view-bar">
      <div className="tc-view-bar-start">
        <WorkspaceSwitcher workspaces={workspaces} manage={manageWorkspaces} />
      </div>
      <WorkspaceTabs
        active={active}
        inbox={navigation.inbox}
        brainstorm={navigation.brainstorm}
        story={navigation.story}
        collections={navigation.collections}
      />
      <div className="tc-view-bar-end">
        {children}
        {guide && (
          <button
            type="button"
            className="tc-button tc-button-quiet"
            title={guideTitle}
            onClick={guide}
          >
            <Icon name="circle-help" />
            Guide
          </button>
        )}
        {capture && (
          <button
            type="button"
            className="mod-cta tc-button tc-capture-button"
            disabled={!canCapture}
            title={
              canCapture
                ? 'Capture a new Idea in the active Workspace'
                : 'Enable Idea in this Workspace to capture'
            }
            onClick={capture}
          >
            <Icon name="plus" />
            Capture idea
          </button>
        )}
      </div>
    </header>
  );
}
