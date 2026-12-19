import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getPages, useApi } from '../api.js';
import { suggestPages } from '../utils/suggest.js';
import Footer from './Footer.jsx';
import Navbar from './Navbar.jsx';

const popularPages = [
  { title: 'Plan Your Visit', description: 'What to expect on your first Sunday.', to: '/plan-your-visit' },
  { title: 'Sermons', description: 'Watch and listen to recent messages.', to: '/sermons' },
  { title: 'Events', description: 'Find a gathering or community event.', to: '/events' },
  { title: 'Ministries', description: 'Discover ways to connect and serve.', to: '/ministries' },
  { title: 'About', description: 'Learn what we believe and meet the people of our church.', to: '/about' },
  { title: 'Beliefs', description: 'Learn what guides our life together.', to: '/beliefs' },
  { title: 'Contact', description: 'Reach out or find our location.', to: '/contact' },
  { title: 'Giving', description: 'Learn about ways to support the church.', to: '/give' },
];

const buttonClasses = 'inline-flex min-h-12 items-center justify-center rounded-full px-6 py-3 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-700';
const primaryButtonClasses = `${buttonClasses} bg-primary-900 text-neutral-100 hover:bg-primary-800`;
const secondaryButtonClasses = `${buttonClasses} border border-primary-900 text-primary-900 hover:bg-primary-200`;

export default function NotFound({
  backLink,
  message = "The page may have moved, or the link may be out of date. Here are some places to start.",
  onReload,
  pageTitle = 'Page not found | Trinity Chapel',
  phone,
  showContact = true,
  showPopularPages = true,
  showSuggestions = true,
  title = "We can't find that page",
}) {
  const headingRef = useRef(null);
  const location = useLocation();
  const shouldSuggest = showSuggestions && !backLink;
  const fetchPages = useCallback(
    (signal) => (shouldSuggest ? getPages(signal) : Promise.resolve([])),
    [shouldSuggest],
  );
  const { data: pages } = useApi(fetchPages);
  const lastSegment = location.pathname.split('/').filter(Boolean).at(-1) || '';
  const suggestions = useMemo(
    () => shouldSuggest ? suggestPages(lastSegment, Array.isArray(pages) ? pages : []) : [],
    [lastSegment, pages, shouldSuggest],
  );

  useEffect(() => {
    const previousTitle = document.title;
    let robots = document.head.querySelector('meta[name="robots"]');
    const createdRobots = !robots;
    const previousRobots = robots?.content;
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.append(robots);
    }
    robots.content = 'noindex';
    document.title = pageTitle;
    headingRef.current?.focus();

    return () => {
      document.title = previousTitle;
      if (createdRobots) robots.remove();
      else robots.content = previousRobots;
    };
  }, [pageTitle]);

  const primaryLink = backLink || { to: '/', label: 'Go to Home' };

  return (
    <div className="min-h-screen bg-neutral-100">
      <Navbar />
      <main>
        <section className="bg-primary-100 px-5 py-14 sm:px-8 sm:py-20">
          <div className="mx-auto max-w-5xl text-center">
            <p aria-hidden="true" className="text-7xl font-extrabold leading-none text-primary-800 sm:text-9xl">
              404
            </p>
            <h1
              className="mt-8 text-3xl font-bold leading-tight tracking-tight text-neutral-900 focus-visible:outline-none sm:text-5xl"
              ref={headingRef}
              tabIndex={-1}
            >
              {title}
            </h1>
            <p aria-live="polite" className="sr-only">{title}</p>
            <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-neutral-700">
              {message}
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {onReload && (
                <button className={secondaryButtonClasses} onClick={onReload} type="button">
                  Reload page
                </button>
              )}
              <Link className={primaryButtonClasses} to={primaryLink.to}>
                {primaryLink.label}
              </Link>
              {showContact && (
                <Link className={secondaryButtonClasses} to="/contact">
                  Contact Us
                </Link>
              )}
            </div>

            {phone && (
              <p className="mt-5 text-neutral-700">
                Need help? Call{' '}
                <a className="font-medium text-primary-900 underline underline-offset-4 hover:text-primary-800" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
                  {phone}
                </a>.
              </p>
            )}

            {suggestions.length > 0 && (
              <section aria-labelledby="did-you-mean-heading" className="mx-auto mt-12 max-w-3xl text-left">
                <h2 className="text-xl font-bold text-neutral-900" id="did-you-mean-heading">Did you mean:</h2>
                <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                  {suggestions.map((suggestion) => (
                    <li key={suggestion.to}>
                      <Link className="rounded font-medium text-primary-900 underline underline-offset-4 hover:text-primary-800" to={suggestion.to}>
                        {suggestion.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {showPopularPages && (
              <section aria-labelledby="popular-pages-heading" className="mt-14 text-left sm:mt-16">
                <h2 className="text-2xl font-bold tracking-tight text-neutral-900" id="popular-pages-heading">
                  Popular pages
                </h2>
                <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {popularPages.map((page) => (
                    <li key={page.to}>
                      <Link className="block h-full rounded-2xl border border-neutral-300 bg-neutral-100 p-5 hover:border-primary-700 hover:bg-primary-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700" to={page.to}>
                        <h3 className="text-lg font-bold text-neutral-900">{page.title}</h3>
                        <p className="mt-2 leading-relaxed text-neutral-700">{page.description}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
