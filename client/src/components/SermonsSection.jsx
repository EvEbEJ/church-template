import { Link } from 'react-router-dom';
import { getSermons, useApi } from '../api.js';
import { formatDate } from '../utils/dates.js';
import Reveal from './Reveal.jsx';

export default function SermonsSection() {
  const { data: response, error, loading } = useApi(getSermons);
  const sermons = response?.items || [];
  const [featured, ...recent] = sermons;

  return (
    <section
      aria-labelledby="sermons-heading"
      className="scroll-mt-20 bg-primary-100 px-6 py-20 sm:px-8 sm:py-28"
      id="sermons"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <Reveal>
            <p className="mb-3 text-sm font-medium uppercase tracking-[0.18em] text-primary-800">
              Listen and grow
            </p>
            <h2 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl" id="sermons-heading">
              Recent sermons
            </h2>
          </Reveal>
          <Link
            className="w-fit rounded font-medium text-primary-900 underline decoration-primary-500 decoration-2 underline-offset-4 hover:text-primary-700"
            to="/sermons"
          >
            View All Sermons
          </Link>
        </div>
        {loading && <p aria-live="polite" className="py-8 text-neutral-700">Loading sermons…</p>}
        {error && (
          <p aria-live="polite" className="rounded-xl bg-caution-200 p-4 text-caution-800">
            We couldn’t load sermons. {error.message}
          </p>
        )}
        {featured && (
          <>
            <Reveal as="article" className="relative grid overflow-hidden rounded-2xl bg-neutral-100 lg:grid-cols-2">
              <img
                alt="Trinity Chapel pastor speaking during a Sunday service"
                className="h-full min-h-72 w-full object-cover lg:min-h-[25rem]"
                src="/images/pastor-lee.jpg"
              />
              <div className="flex flex-col items-start justify-center p-7 sm:p-10 lg:p-12">
                <p className="text-sm font-medium uppercase tracking-[0.16em] text-primary-800">
                  Featured message · {formatDate(featured.date)}
                </p>
                <h3 className="mt-4 text-3xl font-bold leading-tight text-neutral-900 sm:text-4xl">
                  <Link
                    className="rounded after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary-700"
                    to={`/sermons/${featured.slug}`}
                  >
                    {featured.title}
                  </Link>
                </h3>
                <p className="mt-3 font-medium text-neutral-700">with {featured.speaker}</p>
                <p className="mt-5 leading-relaxed text-neutral-700">{featured.summary}</p>
                {featured.mediaUrl ? (
                  <Link
                    className="relative z-10 mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-primary-900 px-6 py-3 font-medium text-neutral-100 transition hover:bg-primary-800"
                    to={`/sermons/${featured.slug}`}
                  >
                    Watch / Listen
                  </Link>
                ) : (
                  <a
                    className="relative z-10 mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-primary-900 px-6 py-3 font-medium text-neutral-100 transition hover:bg-primary-800"
                    href="/sermons"
                  >
                    Watch / Listen
                  </a>
                )}
              </div>
            </Reveal>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {recent.slice(0, 2).map((sermon, index) => (
                <Reveal
                  animation="fade-up"
                  as="article"
                  delay={(index + 1) * 100}
                  className="relative rounded-2xl border border-neutral-300 bg-neutral-100 p-6"
                  key={sermon.slug}
                >
                  <p className="text-sm font-medium text-primary-800">{formatDate(sermon.date)}</p>
                  <h3 className="mt-3 text-xl font-bold text-neutral-900">
                    <Link
                      className="rounded after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary-700 hover:text-primary-800"
                      to={`/sermons/${sermon.slug}`}
                    >
                      {sermon.title}
                    </Link>
                  </h3>
                  <p className="mt-2 text-neutral-700">{sermon.speaker}</p>
                </Reveal>
              ))}
            </div>
          </>
        )}
        {response && sermons.length === 0 && (
          <p className="py-8 text-neutral-700">New sermons will be added soon.</p>
        )}
      </div>
    </section>
  );
}
