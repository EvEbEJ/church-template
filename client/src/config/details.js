import BlogCard from '../components/listings/BlogCard.jsx';
import EventRow from '../components/listings/EventRow.jsx';
import SermonCard from '../components/listings/SermonCard.jsx';

export const details = {
  sermons: {
    type: 'sermons',
    listingRoute: '/sermons',
    backLabel: 'Back to Sermons',
    cardComponent: SermonCard,
    metadata: ['speaker', 'scripture', 'series'],
    sections: ['media', 'body', 'resources', 'discussion', 'transcript', 'prevNext', 'related', 'cta'],
  },
  posts: {
    type: 'posts',
    listingRoute: '/blog',
    backLabel: 'Back to Blog',
    cardComponent: BlogCard,
    metadata: ['author', 'readingTime'],
    sections: ['image', 'body', 'author', 'prevNext', 'related', 'cta'],
  },
  events: {
    type: 'events',
    listingRoute: '/events',
    backLabel: 'Back to Events',
    cardComponent: EventRow,
    metadata: ['date', 'time', 'recurring'],
    sections: ['image', 'body', 'details', 'whatToBring', 'related', 'cta'],
  },
};
