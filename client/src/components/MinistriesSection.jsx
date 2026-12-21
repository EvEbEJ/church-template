import { Link } from 'react-router-dom';
import { getEvents, useApi } from '../api.js';
import { formatDate } from '../utils/dates.js';
import Reveal from './Reveal.jsx';

export default function MinistriesSection() {
  const { data: response, error, loading } = useApi(getEvents);
  const events = response?.items || [];

  return (
    <section
      aria-labelledby="ministries-heading"
      className="scroll-mt-20 bg-neutral-100 px-6 py-20 sm:px-8 sm:py-28"
      id="ministries"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal
            animation="fade-up"
            as="img"
            className="h-full min-h-72 w-full rounded-2xl object-cover lg:max-h-[32rem]"
            alt="Church volunteers serving together in the community"
            src="/images/ministry.jpg"
          />
          <Reveal animation="fade-up">
            <p className="mb-3 text-sm font-medium uppercase tracking-[0.18em] text-primary-800">
              Life together
            </p>
            <h2 className="text-4xl font-bold leading-tight tracking-tight text-neutral-900 sm:text-5xl" id="ministries-heading">
              Find your place to serve
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-neutral-700">
              From caring for our neighbors to learning and growing together, our ministries are a way to build
              meaningful connections and make a difference.
            </p>
            <Link
              className="mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-primary-900 px-6 py-3 font-medium text-neutral-100 transition hover:bg-primary-800"
              to="/ministries"
            >
              Explore all ministries
            </Link>
          </Reveal>
        </div>
        <div className="mt-16" id="events">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <Reveal>
              <p className="mb-2 text-sm font-medium uppercase tracking-[0.18em] text-primary-800">Save a date</p>
              <h3 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">Upcoming events</h3>
            </Reveal>
            <Link
              className="w-fit rounded font-medium text-primary-900 underline decoration-primary-500 decoration-2 underline-offset-4 hover:text-primary-700"
              to="/events"
            >
              See All Events
            </Link>
          </div>
          {loading && <p aria-live="polite" className="py-8 text-neutral-700">Loading events…</p>}
          {error && (
            <p aria-live="polite" className="rounded-xl bg-caution-200 p-4 text-caution-800">
              We couldn’t load events. {error.message}
            </p>
          )}
          {events.length > 0 && (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {events.map((event, index) => (
                <Reveal
                  as="article"
                  delay={Math.min((index + 1) * 100, 400)}
                  className={`relative rounded-2xl border border-neutral-300 bg-neutral-100 p-6 ${index === 2 ? 'md:hidden lg:block' : ''}`}
                  key={event.slug}
                >
                  <p className="text-sm font-medium text-primary-800">
                    {formatDate(event.date, { weekday: 'long', month: 'long', day: 'numeric' })}
                  </p>
                  <h4 className="mt-3 text-xl font-bold text-neutral-900">
                    <Link
                      className="rounded after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary-700 hover:text-primary-800"
                      to={`/events/${event.slug}`}
                    >
                      {event.title}
                    </Link>
                  </h4>
                  <p className="mt-3 text-neutral-700">
                    {event.startTime}{event.endTime ? `–${event.endTime}` : ''} <span aria-hidden="true">·</span> {event.location}
                  </p>
                  <p className="mt-3 leading-relaxed text-neutral-700">{event.summary}</p>
                </Reveal>
              ))}
            </div>
          )}
          {response && events.length === 0 && <p className="py-8 text-neutral-700">More events will be announced soon.</p>}
        </div>
      </div>
    </section>
  );
}
