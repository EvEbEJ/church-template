import { Link, useLocation } from 'react-router-dom';
import { getDetailNavigationState } from '../../utils/detailNavigation.js';
import { formatDate } from '../../utils/dates.js';

export default function BlogCard({ item, featured = false, headingLevel = 2 }) {
  const location = useLocation();
  const Heading = `h${headingLevel}`;
  return (
    <article className="overflow-hidden rounded-2xl border border-neutral-300 bg-neutral-100 transition hover:-translate-y-1 hover:shadow-lg">
      <Link
        aria-label={`Read ${item.title}`}
        className="grid h-full grid-cols-[minmax(0,0.8fr)_minmax(0,1.8fr)] rounded-2xl"
        state={getDetailNavigationState(location)}
        to={`/blog/${item.slug}`}
      >
        <div className="relative min-h-36 overflow-hidden bg-neutral-200">
          <img alt={item.imageAlt} className="absolute inset-0 h-full w-full object-cover" loading="lazy" src={item.image} />
        </div>
        <div className={`p-5 ${featured ? 'sm:p-8' : ''}`}>
          <p className="text-sm font-medium text-primary-800">{item.category}</p>
          <Heading className={`mt-2 font-bold text-neutral-900 ${featured ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>
            {item.title}
          </Heading>
          <p className="mt-3 line-clamp-3 leading-relaxed text-neutral-700">
            {item.summary}
          </p>
          <p className="mt-5 text-sm text-neutral-700">
            {item.author} <span aria-hidden="true">·</span> {formatDate(item.date)}
            <span aria-hidden="true"> · </span>{item.readingTime} min read
          </p>
        </div>
      </Link>
    </article>
  );
}
