import type { ComponentProps } from 'react';
import { STORY_COLLECTIONS, type StoryType } from '../../application/story-query';
import { EntityCollection } from '../collections/entity-collection';

export function StoryCollection(
  props: Omit<
    ComponentProps<typeof EntityCollection>,
    'collection' | 'disabledMessage' | 'type'
  > & {
    type: StoryType;
  },
) {
  const collection = STORY_COLLECTIONS.find((item) => item.id === props.type)!;
  return (
    <EntityCollection
      {...props}
      collection={collection}
      disabledMessage={`${collection.singular} creation is disabled in this Workspace. Enable it in Story setup.`}
    />
  );
}
