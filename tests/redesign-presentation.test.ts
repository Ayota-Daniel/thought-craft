import { describe, expect, it } from 'vitest';
import { dayGroupLabel, groupInboxPage } from '../src/ui/inbox/inbox-groups';
import { buildLoom, loomThread, unplacedLoomCells } from '../src/ui/plot/plot-loom';
import {
  distinctTones,
  TONES,
  toneForIdentifier,
  typeIcon,
  typeTone,
} from '../src/ui/shared/type-presentation';
import { createTestEntity } from './entity-fixtures';

/** Noon local time keeps day arithmetic away from midnight edge cases. */
const NOW = new Date(2026, 10, 26, 12, 0, 0).getTime();
const DAY = 24 * 60 * 60 * 1000;

function isoDaysAgo(days: number): string {
  return new Date(NOW - days * DAY).toISOString();
}

function scene(id: string) {
  return createTestEntity({ id, type: 'scene', title: `Scene ${id}` });
}

describe('Inbox date groups', () => {
  it('labels today, yesterday, the previous week and older months', () => {
    expect(dayGroupLabel(isoDaysAgo(0), NOW)).toBe('Today');
    expect(dayGroupLabel(isoDaysAgo(1), NOW)).toBe('Yesterday');
    expect(dayGroupLabel(isoDaysAgo(5), NOW)).toBe('Previous 7 days');
    expect(dayGroupLabel(isoDaysAgo(60), NOW)).not.toMatch(/Today|Yesterday|Previous/);
    expect(dayGroupLabel('not a date', NOW)).toBe('Unknown date');
  });

  it('uses calendar days across the autumn clock change', () => {
    const monday = new Date(2026, 9, 26, 0, 5).getTime();
    const sunday = new Date(2026, 9, 25, 12).toISOString();
    expect(dayGroupLabel(sunday, monday)).toBe('Yesterday');
  });

  it('separates tomorrow from today even across midnight', () => {
    const beforeMidnight = new Date(2026, 5, 1, 23, 59).getTime();
    const tomorrow = new Date(2026, 5, 2, 0, 1).toISOString();
    expect(dayGroupLabel(tomorrow, beforeMidnight)).toBe('Upcoming');
    expect(dayGroupLabel(tomorrow, Date.parse(tomorrow))).toBe('Today');
  });

  it('groups consecutive entities without reordering them', () => {
    const entities = [
      createTestEntity({ id: 'a', createdAt: isoDaysAgo(0) }),
      createTestEntity({ id: 'b', createdAt: isoDaysAgo(0) }),
      createTestEntity({ id: 'c', createdAt: isoDaysAgo(1) }),
    ];
    const groups = groupInboxPage(entities, 'newest', NOW);

    expect(groups.map((group) => group.label)).toEqual(['Today', 'Yesterday']);
    expect(groups.flatMap((group) => group.entities.map((entity) => entity.id))).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  it('uses the update date for the updated sort', () => {
    const entity = createTestEntity({ createdAt: isoDaysAgo(40), updatedAt: isoDaysAgo(0) });

    expect(groupInboxPage([entity], 'updated', NOW)[0]?.label).toBe('Today');
  });

  it('keeps alphabetical sorts as one unlabeled list', () => {
    const entities = [createTestEntity({ id: 'a' }), createTestEntity({ id: 'b' })];
    const groups = groupInboxPage(entities, 'az', NOW);

    expect(groups).toHaveLength(1);
    expect(groups[0]?.label).toBe('');
  });
});

describe('Type and thread presentation', () => {
  it('gives built-in types a fixed tone and icon', () => {
    expect(typeTone('idea')).toBe('yellow');
    expect(typeTone('scene')).toBe('blue');
    expect(typeIcon('character')).toBe('user-round');
  });

  it('derives the same tone from the same identifier every time', () => {
    const id = '6f9619ff-8b86-4011-b42d-00c04fc964ff';

    expect(toneForIdentifier(id)).toBe(toneForIdentifier(id));
    expect(typeTone('custom-type')).toBe(toneForIdentifier('custom-type'));
    expect(typeIcon('custom-type')).toBe('file-text');
  });
});

describe('Thread colours', () => {
  const ids = Array.from({ length: 8 }, (_, index) => `thread-${index}`);

  it('gives up to eight threads eight different colours', () => {
    const tones = distinctTones(ids);

    expect(new Set(tones.values()).size).toBe(TONES.length);
  });

  it('does not depend on the order in which threads are listed', () => {
    const forward = distinctTones(ids);
    const backward = distinctTones([...ids].reverse());

    expect([...backward.entries()].sort()).toEqual([...forward.entries()].sort());
  });
});

describe('Plot loom', () => {
  const order = ['s1', 's2', 's3', 's4'].map(scene);
  const thread = createTestEntity({ id: 't1', type: 'plot-thread', title: 'Mystery' });

  it('draws knots on associated scenes and lines only between them', () => {
    const loom = buildLoom(order, [loomThread(thread, 'orange', ['s2', 's4'])]);
    const cell = (id: string) => loom.get(id)?.[0];

    expect(cell('s1')).toMatchObject({ knot: false, lineAbove: false, lineBelow: false });
    expect(cell('s2')).toMatchObject({ knot: true, lineAbove: false, lineBelow: true });
    expect(cell('s3')).toMatchObject({ knot: false, lineAbove: true, lineBelow: true });
    expect(cell('s4')).toMatchObject({ knot: true, lineAbove: true, lineBelow: false });
  });

  it('never reorders the narrative sequence', () => {
    const loom = buildLoom(order, [loomThread(thread, 'orange', ['s4', 's1'])]);

    expect([...loom.keys()]).toEqual(['s1', 's2', 's3', 's4']);
  });

  it('gives unplaced scenes knots without lines', () => {
    const threads = [loomThread(thread, 'orange', [], ['loose'])];

    expect(unplacedLoomCells('loose', threads)[0]).toMatchObject({
      knot: true,
      lineAbove: false,
      lineBelow: false,
    });
    expect(unplacedLoomCells('other', threads)[0]?.knot).toBe(false);
  });
});
