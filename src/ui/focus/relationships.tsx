import type { ObsidianLinkPreview } from '../../infrastructure/data-model-v2/obsidian-links';
import { useState } from 'react';
import type { Entity } from '../../domain/entity';
import type { EntityTypeRegistry } from '../../application/entity-type-registry';
import type { RelationTypeRegistry } from '../../application/relation-type-registry';
import type { EntityRelationWriter } from '../../application/entity-relations';
import type { IncomingRelation, OutgoingRelation } from '../../infrastructure/entity-index';
import { TypeTile } from '../shared/type-tile';

interface RelationshipsProps {
  entity: Entity;
  registry: EntityTypeRegistry;
  relationTypes: RelationTypeRegistry;
  outgoing: readonly OutgoingRelation[];
  incoming: readonly IncomingRelation[];
  nativeLinks?: ObsidianLinkPreview;
  writer: EntityRelationWriter;
  addRelation: () => void;
  openEntity: (entityId: string) => void;
}

function OutgoingRelationRow({
  edge,
  registry,
  relationTypes,
  source,
  writer,
  openEntity,
  native,
}: {
  edge: OutgoingRelation;
  native?: ObsidianLinkPreview['projections'][number];
  registry: EntityTypeRegistry;
  relationTypes: RelationTypeRegistry;
  source: Entity;
  writer: EntityRelationWriter;
  openEntity: (entityId: string) => void;
}) {
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const title = edge.target?.title ?? 'Unavailable target';
  const definition = relationTypes.resolve(source.workspaceId, edge.relation.type);
  const compatibilityIssue = relationTypes.compatibilityIssue(
    source,
    edge.target,
    edge.relation.type,
  );

  async function removeRelation(): Promise<void> {
    if (pending) {
      return;
    }
    setPending(true);
    setError('');

    try {
      await writer.removeRelation(source.id, edge.relation);
    } catch (operationError) {
      setError(
        operationError instanceof Error ? operationError.message : 'Could not remove the relation.',
      );
      setPending(false);
    }
  }

  return (
    <li className="tc-relation-row" data-relation-id={edge.relation.id}>
      <div className="tc-relation-heading">
        {edge.target && <TypeTile typeId={edge.target.type} size="small" />}
        {edge.target ? (
          <button
            className="tc-entity-link"
            onClick={() => openEntity(edge.relation.targetEntityId)}
          >
            {title}
          </button>
        ) : (
          <span className="tc-missing-target" title={edge.relation.targetEntityId}>
            {title}
          </span>
        )}
        <button
          className="tc-relation-remove"
          aria-label={`Remove relation to ${title}`}
          disabled={pending}
          onClick={() => setConfirmRemoval(true)}
        >
          Remove
        </button>
      </div>
      <span className="tc-relation-type">
        {relationTypes.label(source.workspaceId, edge.relation.type)}
        {edge.target
          ? ` · ${registry.label(edge.target.type)}`
          : ` · ${edge.relation.targetEntityId.slice(0, 8)}`}
      </span>
      {definition?.retired && <span className="tc-relation-type">Retired relation type</span>}
      {native?.wikiLink && <code title="Derived Obsidian link">{native.wikiLink}</code>}
      {native?.issue && <p className="tc-property-issues">{native.issue}</p>}
      {compatibilityIssue && <p className="tc-property-issues">{compatibilityIssue}</p>}
      {confirmRemoval && (
        <div
          className="tc-remove-confirmation"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setConfirmRemoval(false);
            }
          }}
        >
          <span>Remove this outgoing relation?</span>
          <button
            disabled={pending}
            onClick={() => {
              void removeRelation();
            }}
          >
            Remove relation
          </button>
          <button onClick={() => setConfirmRemoval(false)}>Cancel</button>
        </div>
      )}
      {error && (
        <div className="tc-error" role="alert">
          {error}
        </div>
      )}
    </li>
  );
}

export function Relationships({
  entity,
  registry,
  relationTypes,
  outgoing,
  incoming,
  nativeLinks,
  writer,
  addRelation,
  openEntity,
}: RelationshipsProps) {
  return (
    <section className="tc-relationships" aria-label="Relationships">
      <h2>Relationships</h2>
      <h3>
        Outgoing <span className="tc-count">{outgoing.length}</span>
      </h3>
      {outgoing.length === 0 && <p className="tc-inspector-hint">No outgoing relations.</p>}
      <ul className="tc-relation-list tc-outgoing-relations">
        {outgoing.map((edge) => (
          <OutgoingRelationRow
            key={edge.relation.id}
            edge={edge}
            native={nativeLinks?.projections.find((link) => link.id === edge.relation.id)}
            registry={registry}
            relationTypes={relationTypes}
            source={entity}
            writer={writer}
            openEntity={openEntity}
          />
        ))}
      </ul>
      {nativeLinks?.diverges && (
        <p className="tc-property-issues" role="status">
          Stored tc_related_notes differs from the UUID relations or contains unresolved links. The
          stored list has been preserved.
        </p>
      )}
      <button className="tc-add-property" onClick={addRelation}>
        + Add relation
      </button>
      <h3>
        Incoming <span className="tc-count">{incoming.length}</span>
      </h3>
      {incoming.length === 0 && <p className="tc-inspector-hint">No incoming relations.</p>}
      <ul className="tc-relation-list tc-incoming-relations">
        {incoming.map(({ relation, source }) => (
          <li key={`${source.id}:${relation.id}`} className="tc-relation-row">
            <div className="tc-relation-heading">
              <TypeTile typeId={source.type} size="small" />
              <button className="tc-entity-link" onClick={() => openEntity(source.id)}>
                {source.title}
              </button>
            </div>
            <span className="tc-relation-type">
              {relationTypes.label(source.workspaceId, relation.type)} ·{' '}
              {registry.label(source.type)}
            </span>
            {relationTypes.compatibilityIssue(source, entity, relation.type) && (
              <p className="tc-property-issues">
                {relationTypes.compatibilityIssue(source, entity, relation.type)}
              </p>
            )}
          </li>
        ))}
      </ul>
      {entity.relationIssues.length > 0 && (
        <div className="tc-property-issues" role="status">
          <p>Some relation definitions could not be read. They remain in the Markdown note.</p>
          <ul>
            {entity.relationIssues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
