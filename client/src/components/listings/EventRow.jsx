import { Link, useLocation } from 'react-router-dom';
import { getDetailNavigationState } from '../../utils/detailNavigation.js';
import { getDateParts } from '../../utils/dates.js';

export default function EventRow({ item }) {
  const location = useLocation();
  const { day, month } = getDateParts(item.date);

  return (
    <article className="relative grid gap-5 rounded-2xl border border-neutral-300 bg-neutral-100 p-5 sm:grid-cols-[5.5rem_minmax(0,1fr)_auto] sm:items-center sm:gap-6 sm:p-6">
      <div aria-label={`${month} ${day}`} className="flex h-20 w-20 flex-col items-center justify-center rounded-xl bg-primary-200 text-primary-900">
        <span className="text-sm font-bold uppercase">{month}</span>
        <span className="text-3xl font-extrabold leading-none">{Number(day)}</span>
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xl font-bold">
            <Link
              className="rounded text-neutral-900 after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary-700 hover:text-primary-800"
              state={getDetailNavigationState(location)}
              to={`/events/${item.slug}`}
            >
              {item.title}
            </Link>
          </h3>
          {item.recurring && (
            <span className="rounded-full bg-primary-100 px-3 py-1 text-xs font-medium text-primary-900">
              Recurring
            </span>
          )}
        </div>
        <p className="mt-2 text-neutral-700">{item.startTime}–{item.endTime}</p>
        <p className="mt-1 text-neutral-700">{item.location}</p>
        <p className="mt-3 leading-relaxed text-neutral-700">{item.summary}</p>
        {item.recurring && <p className="mt-2 text-sm font-medium text-primary-800">{item.recurring}</p>}
      </div>
      {item.registrationUrl && (
        <a
          className="relative z-10 inline-flex min-h-11 items-center justify-center rounded-full bg-primary-900 px-5 py-2 font-medium text-neutral-100 transition hover:bg-primary-800"
          href={item.registrationUrl}
          rel="noreferrer"
          target="_blank"
        >
          Register
        </a>
      )}
    </article>
  );
}
