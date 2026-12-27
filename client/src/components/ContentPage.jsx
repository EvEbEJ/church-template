import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getAdminPagePreview, getPage, useApi } from '../api.js';
import Footer from './Footer.jsx';
import Navbar from './Navbar.jsx';
import BlockRenderer from './blocks/BlockRenderer.jsx';
import NotFound from './NotFound.jsx';

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'section';
}

function getBlockHeading(block) {
  if (block.type === 'callout') return block.title;
  return block.heading;
}

function ContentLoadingState() {
  return <p aria-live="polite" className="py-24 text-center text-lg text-neutral-700">Loading page…</p>;
}

function ContentErrorState({ error, onRetry }) {
  return (
    <div className="mx-auto flex min-h-96 max-w-3xl flex-col items-center justify-center px-6 py-24 text-center">
      <h1 className="text-4xl font-bold text-neutral-900">Unable to load this page</h1>
      <p className="mt-4 text-lg text-neutral-700">{error}</p>
      <button
        className="mt-7 min-h-11 rounded-full bg-primary-900 px-5 py-2 font-medium text-neutral-100 hover:bg-primary-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-700"
        onClick={onRetry}
        type="button"
      >
        Try again
      </button>
    </div>
  );
}

function PageHeading({ page, compact = false }) {
  return (
    <div className={`mx-auto max-w-7xl px-6 ${compact ? 'py-10 sm:px-8 sm:py-12' : 'py-16 sm:px-8 sm:py-24'}`}>
      <div className={compact ? 'max-w-3xl' : 'mx-auto max-w-4xl text-center'}>
        <h1 className="text-4xl font-bold leading-tight tracking-tight text-neutral-900 sm:text-5xl lg:text-6xl">
          {page.title}
        </h1>
        {page.subtitle && (
          <p className={`mt-5 text-lg leading-relaxed text-neutral-700 sm:text-xl ${compact ? 'max-w-2xl' : 'mx-auto max-w-3xl'}`}>
            {page.subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

function PageContents({ page, variant, headings, activeId, onNavigate }) {
  return (
    <div
      className={`mx-auto ${
        variant === 'guide'
          ? 'max-w-7xl px-0 pb-16 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:px-8'
          : variant === 'editorial'
            ? 'max-w-7xl pb-16 lg:grid lg:grid-cols-[minmax(0,70ch)_14rem] lg:justify-center lg:gap-10'
            : 'max-w-7xl'
      }`}
    >
      {variant === 'guide' && headings.length > 0 && (
        <div className="px-6 pt-5 lg:hidden">
          <label className="mb-2 block text-sm font-medium text-neutral-800" htmlFor="content-page-jump">
            Jump to
          </label>
          <select
            className="min-h-12 w-full rounded-lg border border-neutral-300 bg-neutral-100 px-4 text-neutral-900"
            id="content-page-jump"
            onChange={(event) => onNavigate(event.target.value)}
            value={activeId || headings[0].id}
          >
            {headings.map((item) => <option key={item.id} value={item.id}>{item.heading}</option>)}
          </select>
        </div>
      )}
      {variant !== 'visual' && headings.length > 0 && (
        <aside className={`hidden lg:block ${variant === 'guide' ? 'lg:col-start-1 lg:row-start-1' : 'lg:col-start-2'}`}>
          <nav
            aria-label={variant === 'guide' ? 'Page sections' : 'On this page'}
            className={`lg:sticky lg:top-28 ${variant === 'editorial' ? 'ml-auto max-w-[14rem] px-4 pt-12' : 'px-4 pt-12'}`}
          >
            <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-neutral-700">
              {variant === 'editorial' ? 'On this page' : 'Page sections'}
            </h2>
            <ul className="mt-4 space-y-3 border-l border-neutral-300 pl-4">
              {headings.map((item) => (
                <li key={item.id}>
                  <a
                    aria-current={activeId === item.id ? 'location' : undefined}
                    className={`text-sm leading-relaxed transition hover:text-primary-800 ${
                      activeId === item.id
                        ? 'font-medium text-primary-800'
                        : 'text-neutral-700'
                    }`}
                    href={`#${item.id}`}
                    onClick={(event) => {
                      event.preventDefault();
                      onNavigate(item.id);
                    }}
                  >
                    {item.heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
      )}
      <div className={
        variant === 'guide'
          ? 'lg:col-start-2 lg:row-start-1'
          : variant === 'editorial'
            ? 'lg:col-start-1 lg:row-start-1'
            : ''
      }>
        {page.blocks.map((block, index) => (
          <BlockRenderer
            block={block}
            id={headings.find((item) => item.index === index)?.id || `${slugify(block.type)}-${index}`}
            index={index}
            key={`${block.type}-${index}`}
            variant={variant}
          />
        ))}
      </div>
    </div>
  );
}

export default function ContentPage({ adminPreview = false }) {
  const { slug = '' } = useParams();
  const [retryCount, setRetryCount] = useState(0);
  const fetchPage = useCallback(
    (signal) => adminPreview ? getAdminPagePreview(slug, signal) : getPage(slug, signal),
    [adminPreview, retryCount, slug],
  );
  const { data: page, error, loading } = useApi(fetchPage);
  const [activeId, setActiveId] = useState('');
  const variant = ['editorial', 'visual', 'guide'].includes(page?.variant) ? page.variant : 'editorial';
  const headings = useMemo(() => {
    if (!page?.blocks) return [];
    return page.blocks.flatMap((block, index) => {
      const heading = getBlockHeading(block);
      return heading
        ? [{ heading, index, id: `${slugify(heading)}-${index}` }]
        : [];
    });
  }, [page]);

  useEffect(() => {
    if (!page) return undefined;
    const previousTitle = document.title;
    document.title = `${adminPreview ? 'Preview: ' : ''}${page.title} | Trinity Chapel`;
    let description = document.querySelector('meta[name="description"]');
    const createdDescription = !description;
    const previousDescription = description?.content;
    if (!description) {
      description = document.createElement('meta');
      description.name = 'description';
      document.head.append(description);
    }
    description.content = page.subtitle || '';
    return () => {
      document.title = previousTitle;
      if (createdDescription) {
        description.remove();
      } else {
        description.content = previousDescription;
      }
    };
  }, [adminPreview, page]);

  useEffect(() => {
    if (!adminPreview) return undefined;
    let robots = document.head.querySelector('meta[name="robots"]');
    const created = !robots;
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.append(robots);
    }
    const previous = robots.content;
    robots.content = 'noindex, nofollow';
    return () => {
      if (created) robots.remove();
      else robots.content = previous;
    };
  }, [adminPreview]);

  useEffect(() => {
    if (!headings.length) return undefined;
    setActiveId(headings[0].id);
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActiveId(visible[0].target.id);
    }, { rootMargin: '-15% 0px -70% 0px' });
    headings.forEach(({ id }) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, [headings]);

  const navigateToSection = (id) => {
    const section = document.getElementById(id);
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveId(id);
  };

  if (!loading && error?.status === 404) return <NotFound />;

  return (
    <div className="min-h-screen bg-neutral-100">
      <Navbar />
      {adminPreview && (
        <aside className="border-b border-primary-300 bg-primary-100 px-5 py-3 text-center text-sm font-medium text-primary-900">
          Draft preview · Not visible to the public ·{' '}
          <a className="underline underline-offset-2" href={`/admin/pages/${encodeURIComponent(slug)}`}>
            Return to editor
          </a>
        </aside>
      )}
      <main>
        {loading && <ContentLoadingState />}
        {!loading && error && (
          <ContentErrorState error={error.message} onRetry={() => setRetryCount((count) => count + 1)} />
        )}
        {!loading && page && (
          <>
            {variant === 'visual' ? (
              <header className="relative flex min-h-[45vh] items-center overflow-hidden bg-neutral-900">
                {page.heroImage && (
                  <img
                    alt={page.heroImageAlt || ''}
                    className={`absolute inset-0 h-full w-full object-cover ${page.heroImagePosition === 'bottom' ? 'object-bottom' : ''}`}
                    src={page.heroImage}
                  />
                )}
                <div aria-hidden="true" className="absolute inset-0 bg-neutral-900/70" />
                <div className="relative mx-auto w-full max-w-7xl px-6 py-16 sm:px-8 sm:py-24">
                  <div className="max-w-4xl">
                    <h1 className="text-4xl font-bold leading-tight tracking-tight text-neutral-100 sm:text-5xl lg:text-6xl">
                      {page.title}
                    </h1>
                    <p className="mt-5 max-w-3xl text-lg leading-relaxed text-neutral-100 sm:text-xl">
                      {page.subtitle}
                    </p>
                  </div>
                </div>
              </header>
            ) : (
              <header className={variant === 'editorial' ? 'bg-primary-100' : 'bg-neutral-100'}>
                <PageHeading compact={variant === 'guide'} page={page} />
                {variant === 'guide' && page.heroImage && (
                  <div className="mx-auto max-w-7xl px-6 pb-8 sm:px-8 sm:pb-10">
                    <img
                      alt={page.heroImageAlt || ''}
                      className="max-h-80 w-full rounded-2xl object-cover"
                      loading="lazy"
                      src={page.heroImage}
                    />
                  </div>
                )}
              </header>
            )}
            <PageContents
              activeId={activeId}
              headings={headings}
              onNavigate={navigateToSection}
              page={page}
              variant={variant}
            />
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
