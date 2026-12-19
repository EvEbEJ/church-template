import { Link, useLocation } from 'react-router-dom';
import { getDetailNavigationState } from '../../utils/detailNavigation.js';
import { formatDate } from '../../utils/dates.js';

function MediaIcon({ type }) {
  if (type === 'audio') {
    return (
      <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24">
        <path d="M4 13v-2a8 8 0 0 1 16 0v2M4 12h3v7H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 1-2Zm16 0h-3v7h2a2 2 0 0 0 2-2v-3a2 2 0 0 0-1-2Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
      <path d="M8 5.8c0-.8.9-1.3 1.6-.9l9.1 5.2a1 1 0 0 1 0 1.8l-9.1 5.2a1 1 0 0 1-1.6-.9V5.8Z" />
    </svg>
  );
}

export default function SermonCard({ item, headingLevel = 2 }) {
  const location = useLocation();
  const Heading = `h${headingLevel}`;
  return (
    <article className="overflow-hidden rounded-2xl border border-neutral-300 bg-neutral-100 transition hover:-translate-y-1 hover:shadow-lg">
      <Link
        aria-label={`${item.title} by ${item.speaker}`}
        className="grid h-full grid-cols-[minmax(0,0.8fr)_minmax(0,1.8fr)] rounded-2xl"
        state={getDetailNavigationState(location)}
        to={`/sermons/${item.slug}`}
      >
        <div className="relative min-h-36 overflow-hidden bg-neutral-200">
          <img alt={item.imageAlt} className="absolute inset-0 h-full w-full object-cover" loading="lazy" src={item.image} />
          <span className="absolute bottom-3 left-3 flex h-11 w-11 items-center justify-center rounded-full bg-primary-900 text-neutral-100">
            <MediaIcon type={item.mediaType === 'audio' ? 'audio' : 'video'} />
          </span>
        </div>
        <div className="p-5">
          <p className="text-sm font-medium text-primary-800">{item.series || item.category}</p>
          <Heading className="mt-2 text-xl font-bold text-neutral-900">{item.title}</Heading>
          <p className="mt-2 font-medium text-neutral-700">{item.speaker}</p>
          <p className="mt-3 text-sm text-neutral-700">{formatDate(item.date)}</p>
          {item.scripture && <p className="mt-2 text-sm text-neutral-700">Scripture: {item.scripture}</p>}
        </div>
      </Link>
    </article>
  );
}
