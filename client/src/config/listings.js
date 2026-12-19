import BlogCard from '../components/listings/BlogCard.jsx';
import EventRow from '../components/listings/EventRow.jsx';
import SermonCard from '../components/listings/SermonCard.jsx';
import StaffCard from '../components/listings/StaffCard.jsx';

export const listings = {
  sermons: {
    type: 'sermons',
    title: 'Sermons',
    subtitle: 'Watch and listen to recent messages from Trinity Chapel.',
    cardComponent: SermonCard,
    filters: ['category', 'series', 'speaker', 'tag', 'year'],
    layout: 'grid',
  },
  blog: {
    type: 'posts',
    title: 'Blog',
    subtitle: 'Reflections, stories, and updates from our church community.',
    cardComponent: BlogCard,
    filters: ['category', 'tag', 'year'],
    layout: 'featured-grid',
  },
  events: {
    type: 'events',
    title: 'Events',
    subtitle: 'Find a gathering, serve alongside us, and connect with the community.',
    cardComponent: EventRow,
    filters: ['category', 'tag', 'year'],
    layout: 'events',
  },
  staff: {
    type: 'staff',
    title: 'Our Staff',
    subtitle: 'Meet the people who help care for and serve the Trinity Chapel community.',
    cardComponent: StaffCard,
    filters: [],
    layout: 'grid',
  },
};
