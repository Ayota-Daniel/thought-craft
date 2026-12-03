/* SPDX-License-Identifier: MPL-2.0 */

import type { EntityTypeRegistry } from '../../application/entity-type-registry';
import type { WorkspaceRegistry } from '../../application/workspace-registry';
import { ENTITY_TYPES, type EntityTypeDefinition } from '../../domain/entity-type';
import type { TemplateDefinition } from '../../domain/template';
import { templateText } from '../../infrastructure/template-json';

export function downloadTemplate(template: TemplateDefinition): void {
  const blob = new Blob([templateText(template)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'template-' + template.id + '.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function templateTypeLabel(type: TemplateDefinition['types'][number]): string {
  if ('label' in type) {
    return type.label;
  }
  // Built-in references carry no label; the destination vault keeps its own.
  return ENTITY_TYPES[type.id]?.label ?? type.id;
}

export function usesBuiltinReferences(template: TemplateDefinition): boolean {
  return template.types.some((type) => 'useBuiltin' in type);
}

/** Describes one reused global type and the Workspaces that already share it. */
export function reusedTypeSummary(
  type: EntityTypeDefinition,
  types: EntityTypeRegistry,
  workspaces: WorkspaceRegistry,
): string {
  const label = types.distinctLabel(type.id);
  const sharedWith = workspaces.usingType(type.id).map((workspace) => workspace.label);
  if (sharedWith.length === 0) {
    return label;
  }
  return `${label}, shared with ${sharedWith.join(', ')}`;
}

/** What a template creates, in plain words, with the raw JSON one click away. */
export function TemplateSummary({ template }: { template: TemplateDefinition }) {
  const relations = template.relations.map((relation) => relation.label);
  const collections = template.collections.map((collection) => collection.label);
  const capabilities = template.capabilities.map((capability) =>
    capability === 'story' ? 'Story' : capability,
  );
  return (
    <div className="tc-template-summary">
      <ul>
        <li>Types: {template.types.map(templateTypeLabel).join(', ') || 'None'}</li>
        <li>Relations: {relations.join(', ') || 'Universal relations only'}</li>
        <li>Collections: {collections.join(', ') || 'None'}</li>
        <li>Specialized capabilities: {capabilities.join(', ') || 'None'}</li>
      </ul>
      <details>
        <summary>Template JSON</summary>
        <pre>{templateText(template)}</pre>
      </details>
    </div>
  );
}
