import { ENTITY_TYPES } from '../../domain/entity-type';

/**
 * Presentation-only colour families. Each maps to an Obsidian theme colour
 * (--color-<tone>-rgb), so light, dark and community themes stay coherent.
 */
export const TONES = [
  'yellow',
  'pink',
  'blue',
  'green',
  'orange',
  'purple',
  'cyan',
  'red',
] as const;
export type Tone = (typeof TONES)[number];

const BUILT_IN_TONES: Readonly<Record<string, Tone>> = {
  idea: 'yellow',
  character: 'pink',
  scene: 'blue',
  location: 'green',
  'plot-thread': 'orange',
  'story-section': 'purple',
  project: 'cyan',
};

const CUSTOM_TYPE_ICON = 'file-text';

/**
 * Stable small hash so the same identifier always receives the same tone.
 * Nothing is persisted: the colour is derived from the existing ID each time.
 */
function hashIdentifier(identifier: string): number {
  let hash = 0;

  for (const character of identifier) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }

  return hash;
}

export function toneForIdentifier(identifier: string): Tone {
  return TONES[hashIdentifier(identifier) % TONES.length]!;
}

/**
 * Tones for a set of threads shown together. Each starts from its own derived
 * tone; when that tone is already taken it moves to the next free one, so two
 * threads only share a colour once all colours are in use. The result depends
 * only on the set of IDs, never on stored data or on selection order.
 */
export function distinctTones(identifiers: readonly string[]): Map<string, Tone> {
  const tones = new Map<string, Tone>();
  let used = new Set<Tone>();
  const sorted = [...new Set(identifiers)].sort();

  for (const identifier of sorted) {
    if (used.size === TONES.length) {
      used = new Set();
    }
    let index = hashIdentifier(identifier) % TONES.length;
    while (used.has(TONES[index]!)) {
      index = (index + 1) % TONES.length;
    }
    tones.set(identifier, TONES[index]!);
    used.add(TONES[index]!);
  }
  return tones;
}

export function typeTone(typeId: string): Tone {
  return BUILT_IN_TONES[typeId] ?? toneForIdentifier(typeId);
}

export function typeIcon(typeId: string): string {
  return ENTITY_TYPES[typeId]?.icon ?? CUSTOM_TYPE_ICON;
}
