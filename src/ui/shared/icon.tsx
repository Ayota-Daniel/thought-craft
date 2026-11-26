import { useEffect, useRef } from 'react';
import { setIcon } from 'obsidian';

/**
 * Renders an Obsidian (Lucide) icon. Icons are decorative: the surrounding
 * control always carries the visible or accessible label.
 */
export function Icon({ name, className }: { name: string; className?: string }) {
  const element = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (element.current) {
      setIcon(element.current, name);
    }
  }, [name]);

  const classes = className ? `tc-icon ${className}` : 'tc-icon';
  return <span ref={element} className={classes} aria-hidden="true" />;
}
