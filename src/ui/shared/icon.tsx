import { memo, useEffect, useRef } from 'react';
import { setIcon } from 'obsidian';

/**
 * Renders an Obsidian (Lucide) icon. Icons are decorative: the surrounding
 * control always carries the visible or accessible label.
 *
 * Memoised because lists re-render on every index change; an icon only needs
 * to render again when its name or class changes.
 */
export const Icon = memo(function Icon({ name, className }: { name: string; className?: string }) {
  const element = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (element.current) {
      setIcon(element.current, name);
    }
  }, [name]);

  const classes = className ? `tc-icon ${className}` : 'tc-icon';
  return <span ref={element} className={classes} aria-hidden="true" />;
});
