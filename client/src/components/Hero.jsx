import { useLayoutEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ScrollLink } from '../ScrollNavigation.jsx';

export default function Hero() {
  const [shouldEnter, setShouldEnter] = useState(false);

  useLayoutEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion && window.scrollY === 0 && !window.location.hash) {
      setShouldEnter(true);
    }
  }, []);

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative flex min-h-[70vh] items-center overflow-hidden bg-neutral-900"
      id="home"
    >
      <img
        alt="A church congregation gathered together for worship"
        className="absolute inset-0 h-full w-full object-cover"
        src="/images/worship.jpg"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-neutral-900/70" />
      <div className="relative mx-auto w-full max-w-7xl px-6 py-28 sm:px-8 lg:py-36">
        <div className={`max-w-3xl ${shouldEnter ? 'hero-entrance' : ''}`}>
          <p className="mb-5 text-sm font-medium uppercase tracking-[0.2em] text-primary-200 sm:text-base" data-hero-item style={{ '--hero-delay': '0ms' }}>
            A place to belong
          </p>
          <h1
            className="text-5xl font-extrabold leading-[1.05] tracking-tight text-neutral-100 sm:text-6xl lg:text-7xl"
            data-hero-item
            id="hero-heading"
            style={{ '--hero-delay': '100ms' }}
          >
            Welcome to Trinity Chapel
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-neutral-100 sm:text-xl" data-hero-item style={{ '--hero-delay': '200ms' }}>
            Find hope, grow in faith, and discover a community that feels like home.
          </p>
          <div className="mt-9 flex flex-col gap-4 sm:flex-row" data-hero-item style={{ '--hero-delay': '300ms' }}>
            <Link
              className="inline-flex min-h-14 items-center justify-center rounded-full bg-primary-900 px-7 py-3 text-center font-medium text-neutral-100 transition hover:bg-primary-800"
              to="/plan-your-visit"
            >
              Plan Your Visit
            </Link>
            <ScrollLink
              className="inline-flex min-h-14 items-center justify-center rounded-full border border-neutral-100 px-7 py-3 text-center font-medium text-neutral-100 transition hover:bg-neutral-100 hover:text-primary-900"
              target="sermons"
            >
              Watch Sermons
            </ScrollLink>
          </div>
        </div>
      </div>
    </section>
  );
}
