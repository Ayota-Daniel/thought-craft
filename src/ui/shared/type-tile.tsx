import { memo } from 'react';
import { Icon } from './icon';
import { typeIcon, typeTone } from './type-presentation';

/**
 * Tinted square carrying a type's icon. It is always shown next to a text
 * label (title or type name), so colour is never the only cue.
 */
export const TypeTile = memo(function TypeTile({
  typeId,
  size = 'medium',
}: {
  typeId: string;
  size?: 'small' | 'medium' | 'large';
}) {
  return (
    <span className={`tc-type-tile tc-type-tile-${size}`} data-tc-tone={typeTone(typeId)}>
      <Icon name={typeIcon(typeId)} />
    </span>
  );
});
