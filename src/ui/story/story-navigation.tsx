import { STORY_COLLECTIONS, type StorySection } from '../../application/story-query';
import { Icon } from '../shared/icon';
import { typeIcon } from '../shared/type-presentation';

function sectionIcon(section: StorySection): string {
  if (section === 'overview') return 'layout-grid';
  if (section === 'plot') return 'list-ordered';
  return typeIcon(section);
}

export function StoryNavigation({
  section,
  navigate,
}: {
  section: StorySection;
  navigate: (section: StorySection) => void;
}) {
  const sections = [
    { id: 'overview' as const, label: 'Overview' },
    { id: 'plot' as const, label: 'Plot' },
    ...STORY_COLLECTIONS,
  ];
  return (
    <nav className="tc-story-navigation" aria-label="Story sections">
      {sections.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-current={section === item.id ? 'page' : undefined}
          onClick={() => navigate(item.id)}
        >
          <Icon name={sectionIcon(item.id)} />
          {item.label}
        </button>
      ))}
    </nav>
  );
}
