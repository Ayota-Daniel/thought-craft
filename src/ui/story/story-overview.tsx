import type { Entity } from '../../domain/entity';
import {
  latestStoryScene,
  storyCounts,
  storyEditedAt,
  type StorySection,
} from '../../application/story-query';
import { TypeTile } from '../shared/type-tile';
import { Icon } from '../shared/icon';

export function StoryOverview({
  entities,
  workspaceId,
  canCreateScene,
  createScene,
  write,
  modifiedAt,
  navigate,
}: {
  entities: readonly Entity[];
  workspaceId: string;
  canCreateScene: boolean;
  createScene: () => void;
  write: (id: string) => void;
  modifiedAt: (entity: Entity) => number | undefined;
  navigate: (section: StorySection) => void;
}) {
  const scene = latestStoryScene(entities, workspaceId, modifiedAt);
  const editedAt = scene ? storyEditedAt(scene, modifiedAt(scene)) : 0;
  return (
    <>
      <section className="tc-story-continue" aria-label="Continue writing">
        <h2>Continue writing</h2>
        {scene ? (
          <div className="tc-story-continue-body">
            <TypeTile typeId="scene" size="large" />
            <div className="tc-story-continue-text">
              <h3>{scene.title}</h3>
              <p className="tc-inspector-hint">
                Scene{editedAt > 0 ? ` · Last edited ${new Date(editedAt).toLocaleString()}` : ''}
              </p>
            </div>
            <button
              className="mod-cta tc-button"
              aria-label={`Continue writing: ${scene.title}`}
              onClick={() => write(scene.id)}
            >
              <Icon name="pen-line" />
              Continue writing
            </button>
          </div>
        ) : (
          <>
            <p>No scenes yet.</p>
            <button className="mod-cta tc-button" disabled={!canCreateScene} onClick={createScene}>
              Create your first scene
            </button>
            {!canCreateScene && (
              <p className="tc-inspector-hint">Enable Scene in Story setup to start writing.</p>
            )}
          </>
        )}
      </section>
      <section className="tc-story-material" aria-label="Story material">
        <h2>Story material</h2>
        <ul>
          {storyCounts(entities, workspaceId).map((item) => (
            <li key={item.id}>
              <button className="tc-story-material-tile" onClick={() => navigate(item.id)}>
                <TypeTile typeId={item.id} />
                <span className="tc-story-material-label">{item.label}</span>
                <span className="tc-count">
                  {item.count} <span aria-hidden="true">→</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
