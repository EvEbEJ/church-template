import { useEffect, useMemo, useRef, useState } from 'react';
import useListing from '../hooks/useListing.js';
import { getDateParts } from '../utils/dates.js';
import Footer from './Footer.jsx';
import Navbar from './Navbar.jsx';
import NotFound from './NotFound.jsx';

const filterMetadata = {
  category: { label: 'Category', allLabel: 'All categories', facet: 'categories' },
  tag: { label: 'Tag', allLabel: 'All tags', facet: 'tags' },
  series: { label: 'Series', allLabel: 'All series', facet: 'series' },
  speaker: { label: 'Speaker', allLabel: 'All speakers', facet: 'speakers' },
  year: { label: 'Year', allLabel: 'All years', facet: 'years' },
};

function ListingHeader({ title, subtitle }) {
  return (
    <header className="bg-primary-100 px-6 py-14 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-7xl">
        <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-neutral-700">{subtitle}</p>
      </div>
    </header>
  );
}

function FilterSelect({ allLabel, facet, label, value, onChange }) {
  return (
    <label className="block min-w-36 flex-1 text-sm font-medium text-neutral-800">
      {label}
      <select
        className="mt-2 min-h-11 w-full rounded-lg border border-neutral-300 bg-neutral-100 px-3 text-neutral-900"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        <option value="">{allLabel}</option>
        {facet.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

function ListingToolbar({ config, facets, listing, filtersOpen, setFiltersOpen }) {
  const { clearAll, searchInput, setParam, setSearchInput, state } = listing;
  const activeFilters = config.type === 'staff' ? [] : [
    state.q && { key: 'q', label: `Search: ${state.q}`, value: '' },
    ...config.filters.map((key) => state[key] && ({
      key,
      label: `${filterMetadata[key].label}: ${state[key]}`,
      value: '',
    })),
    config.type === 'events' && state.when === 'past' && { key: 'when', label: 'Past events', value: 'upcoming' },
    state.sort !== (config.type === 'events' && state.when === 'upcoming' ? 'oldest' : 'newest') && {
      key: 'sort',
      label: state.sort === 'oldest' ? 'Oldest first' : 'Newest first',
      value: config.type === 'events' && state.when === 'upcoming' ? 'oldest' : 'newest',
    },
  ].filter(Boolean);

  if (config.type === 'staff') return null;

  return (
    <section aria-label="Filter results" className="border-b border-neutral-200 bg-neutral-100 px-6 py-6 sm:px-8">
      <div className="mx-auto max-w-7xl">
        {config.type === 'events' && (
          <div aria-label="Choose event period" className="mb-5 flex gap-2" role="group">
            {['upcoming', 'past'].map((when) => (
              <button
                aria-pressed={state.when === when}
                className={`min-h-10 rounded-full px-5 py-2 font-medium transition ${
                  state.when === when
                    ? 'bg-primary-900 text-neutral-100'
                    : 'border border-neutral-300 text-neutral-800 hover:bg-neutral-200'
                }`}
                key={when}
                onClick={() => setParam('when', when)}
                type="button"
              >
                {when === 'upcoming' ? 'Upcoming' : 'Past'}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-col gap-4 md:flex-row md:items-end">
          <label className="block flex-1 text-sm font-medium text-neutral-800">
            Search
            <input
              className="mt-2 min-h-11 w-full rounded-lg border border-neutral-300 bg-neutral-100 px-4 text-neutral-900 placeholder:text-neutral-600"
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={`Search ${config.title.toLowerCase()}`}
              type="search"
              value={searchInput}
            />
          </label>
          <button
            aria-expanded={filtersOpen}
            className="min-h-11 rounded-lg border border-neutral-300 px-4 font-medium text-neutral-800 hover:bg-neutral-200 md:hidden"
            onClick={() => setFiltersOpen((open) => !open)}
            type="button"
          >
            {filtersOpen ? 'Hide filters' : 'Filters'}
          </button>
          <div className={`${filtersOpen ? 'flex' : 'hidden'} flex-col gap-4 md:flex md:flex-1 md:flex-row md:items-end`}>
            {config.filters.map((key) => (
              <FilterSelect
                allLabel={filterMetadata[key].allLabel}
                facet={facets[filterMetadata[key].facet] || []}
                key={key}
                label={filterMetadata[key].label}
                onChange={(value) => setParam(key, value)}
                value={state[key]}
              />
            ))}
            <label className="block min-w-36 flex-1 text-sm font-medium text-neutral-800">
              Sort
              <select
                className="mt-2 min-h-11 w-full rounded-lg border border-neutral-300 bg-neutral-100 px-3 text-neutral-900"
                onChange={(event) => setParam('sort', event.target.value)}
                value={state.sort}
              >
                {config.type === 'events' && state.when === 'upcoming' ? (
                  <>
                    <option value="oldest">Soonest first</option>
                    <option value="newest">Latest first</option>
                  </>
                ) : (
                  <>
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                  </>
                )}
              </select>
            </label>
          </div>
        </div>
        {activeFilters.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {activeFilters.map((filter) => (
              <button
                aria-label={`Remove ${filter.label} filter`}
                className="inline-flex min-h-9 items-center gap-2 rounded-full bg-primary-200 px-4 py-1 text-sm font-medium text-primary-900 hover:bg-primary-300"
                key={filter.key}
                onClick={() => setParam(filter.key, filter.value)}
                type="button"
              >
                {filter.label}<span aria-hidden="true">×</span>
              </button>
            ))}
            <button
              className="min-h-9 rounded px-2 text-sm font-medium text-primary-900 underline underline-offset-4 hover:text-primary-700"
              onClick={clearAll}
              type="button"
            >
              Clear all
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function LoadingSkeletons({ count, layout, type }) {
  const horizontalList = ['sermons', 'posts'].includes(type);
  return (
    <div
      aria-label="Loading results"
      className={layout === 'events'
        ? 'space-y-4'
        : horizontalList
          ? 'mx-auto max-w-5xl space-y-5'
          : 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3'}
    >
      {Array.from({ length: Math.min(count, 9) }, (_, index) => (
        <div
          aria-hidden="true"
          className="animate-pulse overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100"
          key={index}
        >
          {horizontalList ? (
            <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.8fr)]">
              <div className="min-h-36 bg-neutral-200" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-1/3 rounded bg-neutral-200" />
                <div className="h-6 w-4/5 rounded bg-neutral-200" />
                <div className="h-4 w-2/3 rounded bg-neutral-200" />
                <div className="h-4 w-1/2 rounded bg-neutral-200" />
              </div>
            </div>
          ) : (
            <div className="p-5">
              <div className="aspect-video rounded-xl bg-neutral-200" />
              <div className="mt-5 h-4 w-1/3 rounded bg-neutral-200" />
              <div className="mt-3 h-6 w-4/5 rounded bg-neutral-200" />
              <div className="mt-3 h-4 w-2/3 rounded bg-neutral-200" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function EventResults({ items, when, Card }) {
  const groups = useMemo(() => {
    const grouped = new Map();
    items.forEach((item) => {
      const month = getDateParts(item.date).monthYear;
      if (!grouped.has(month)) grouped.set(month, []);
      grouped.get(month).push(item);
    });
    return [...grouped.entries()];
  }, [items]);

  if (items.length === 0) return null;

  return (
    <div className="space-y-10">
      {groups.map(([month, events]) => (
        <section aria-labelledby={`events-${month.replace(/[^a-z0-9]+/gi, '-')}`} key={month}>
          <h2 className="mb-4 text-2xl font-bold text-neutral-900" id={`events-${month.replace(/[^a-z0-9]+/gi, '-')}`}>
            {month}
          </h2>
          <div className="space-y-4">
            {events.map((item) => <Card item={item} key={item.slug} when={when} />)}
          </div>
        </section>
      ))}
    </div>
  );
}

function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      <button
        className="min-h-10 rounded-lg border border-neutral-300 px-4 font-medium text-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        type="button"
      >
        Previous
      </button>
      {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
        <button
          aria-current={pageNumber === page ? 'page' : undefined}
          className={`h-10 min-w-10 rounded-lg px-3 font-medium ${
            pageNumber === page ? 'bg-primary-900 text-neutral-100' : 'text-neutral-800 hover:bg-neutral-200'
          }`}
          key={pageNumber}
          onClick={() => onPageChange(pageNumber)}
          type="button"
        >
          {pageNumber}
        </button>
      ))}
      <button
        className="min-h-10 rounded-lg border border-neutral-300 px-4 font-medium text-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        type="button"
      >
        Next
      </button>
    </nav>
  );
}

function ListingPageContent({ config }) {
  const listing = useListing(config.type);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsRef = useRef(null);
  const previousPage = useRef(listing.state.page);
  const data = listing.data || { items: [], total: 0, page: 1, totalPages: 0, facets: {} };
  const Card = config.cardComponent;
  const items = data.items || [];

  useEffect(() => {
    document.title = `${config.title} | Trinity Chapel`;
  }, [config.title]);

  useEffect(() => {
    if (previousPage.current !== listing.state.page) {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      previousPage.current = listing.state.page;
    }
  }, [listing.state.page]);

  return (
    <div className="min-h-screen bg-neutral-100">
      <Navbar />
      <main>
        <ListingHeader subtitle={config.subtitle} title={config.title} />
        <ListingToolbar
          config={config}
          facets={data.facets || {}}
          filtersOpen={filtersOpen}
          listing={listing}
          setFiltersOpen={setFiltersOpen}
        />
        <section className="scroll-mt-24 px-6 py-10 sm:px-8 sm:py-14" ref={resultsRef}>
          <div className="mx-auto max-w-7xl">
            <p aria-live="polite" className="mb-6 font-medium text-neutral-700">
              Showing {items.length} of {data.total} {config.type === 'posts' ? 'posts' : config.type}
            </p>
            {listing.error && (
              <div className="rounded-2xl bg-caution-200 p-6 text-caution-800" role="alert">
                <p>We couldn’t load {config.title.toLowerCase()}. {listing.error}</p>
                <button
                  className="mt-4 rounded-full bg-primary-900 px-5 py-2 font-medium text-neutral-100 hover:bg-primary-800"
                  onClick={listing.retry}
                  type="button"
                >
                  Try again
                </button>
              </div>
            )}
            {listing.loading && <LoadingSkeletons count={listing.state.limit} layout={config.layout} type={config.type} />}
            {!listing.loading && !listing.error && items.length === 0 && (
              <div className="rounded-2xl border border-neutral-300 bg-neutral-100 px-6 py-16 text-center">
                <h2 className="text-2xl font-bold text-neutral-900">No results found</h2>
                <p className="mt-3 text-neutral-700">Try changing your search or filters.</p>
                <button
                  className="mt-6 rounded-full bg-primary-900 px-6 py-3 font-medium text-neutral-100 hover:bg-primary-800"
                  onClick={listing.clearAll}
                  type="button"
                >
                  Clear filters
                </button>
              </div>
            )}
            {!listing.loading && !listing.error && items.length > 0 && (
              <>
                {config.layout === 'events' ? (
                  <EventResults Card={Card} items={items} when={listing.state.when} />
                ) : (
                  <div className={`grid gap-5 ${
                    ['sermons', 'posts'].includes(config.type)
                      ? 'mx-auto max-w-5xl grid-cols-1'
                      : 'sm:grid-cols-2 lg:grid-cols-3'
                  }`}>
                    {items.map((item, index) => (
                      <Card
                        featured={config.layout === 'featured-grid' && listing.state.page === 1 && index === 0}
                        item={item}
                        key={item.slug || item.name}
                      />
                    ))}
                  </div>
                )}
                {config.type !== 'staff' && (
                  <Pagination
                    onPageChange={listing.setPage}
                    page={data.page || listing.state.page}
                    totalPages={data.totalPages || 0}
                  />
                )}
              </>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default function ListingPage({ config }) {
  if (!config || !['sermons', 'posts', 'events', 'staff'].includes(config.type)) {
    return <NotFound />;
  }
  return <ListingPageContent config={config} />;
}
