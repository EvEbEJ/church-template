import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { formatDate, getDateParts } from '../utils/dates.js';
import { getListingReturnPath } from '../utils/detailNavigation.js';
import { downloadEventIcs } from '../utils/ics.js';
import { getVideoEmbed } from '../utils/videoEmbed.js';
import useDetail from '../hooks/useDetail.js';
import BlockRenderer from './blocks/BlockRenderer.jsx';
import Footer from './Footer.jsx';
import Navbar from './Navbar.jsx';
import NotFound from './NotFound.jsx';

const focusClasses = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700';

function updateMeta(attribute, key, content) {
  const selector = `meta[${attribute}="${key}"]`;
  let element = document.head.querySelector(selector);
  const created = !element;
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.append(element);
  }
  const previous = element.getAttribute('content');
  element.setAttribute('content', content);
  return () => {
    if (created) element.remove();
    else if (previous == null) element.removeAttribute('content');
    else element.setAttribute('content', previous);
  };
}

function eventDateTime(date, time) {
  if (!time) return date;
  const match = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return date;
  let hour = Number(match[1]) % 12;
  if (match[3].toUpperCase() === 'PM') hour += 12;
  return `${date}T${String(hour).padStart(2, '0')}:${match[2]}:00`;
}

function getStructuredData(item, type) {
  const base = { '@context': 'https://schema.org' };
  if (type === 'events') {
    return {
      ...base,
      '@type': 'Event',
      name: item.title,
      description: item.summary,
      startDate: eventDateTime(item.date, item.startTime),
      endDate: eventDateTime(item.date, item.endTime),
      image: item.image ? new URL(item.image, window.location.origin).href : undefined,
      location: {
        '@type': 'Place',
        name: item.location,
        address: item.address ? { '@type': 'PostalAddress', streetAddress: item.address } : undefined,
      },
      organizer: { '@type': 'Organization', name: 'Trinity Chapel' },
    };
  }
  if (type === 'posts') {
    return {
      ...base,
      '@type': 'Article',
      headline: item.title,
      description: item.summary,
      datePublished: item.date,
      image: item.image ? new URL(item.image, window.location.origin).href : undefined,
      author: { '@type': 'Person', name: item.author },
      publisher: { '@type': 'Organization', name: 'Trinity Chapel' },
    };
  }

  const video = getVideoEmbed(item.videoUrl);
  return video ? {
    ...base,
    '@type': 'VideoObject',
    name: item.title,
    description: item.summary,
    thumbnailUrl: item.image ? new URL(item.image, window.location.origin).href : undefined,
    uploadDate: item.date,
    embedUrl: video.url,
  } : null;
}

function usePageMetadata(item, type) {
  useEffect(() => {
    if (!item) return undefined;
    const previousTitle = document.title;
    document.title = `${item.title} | Trinity Chapel`;
    const image = item.image ? new URL(item.image, window.location.origin).href : '';
    const tags = [
      updateMeta('name', 'description', item.summary || ''),
      updateMeta('property', 'og:title', item.title),
      updateMeta('property', 'og:description', item.summary || ''),
      updateMeta('property', 'og:image', image),
      updateMeta('property', 'og:type', type === 'events' ? 'website' : 'article'),
      updateMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary'),
      updateMeta('name', 'twitter:title', item.title),
      updateMeta('name', 'twitter:description', item.summary || ''),
      updateMeta('name', 'twitter:image', image),
    ];

    const structuredData = getStructuredData(item, type);
    let script;
    if (structuredData) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.dataset.detailStructuredData = 'true';
      script.textContent = JSON.stringify(structuredData);
      document.head.append(script);
    }

    return () => {
      document.title = previousTitle;
      tags.forEach((restore) => restore());
      script?.remove();
    };
  }, [item, type]);
}

function DetailHeader({ config, item }) {
  const dateParts = getDateParts(item.date);
  const shows = (field) => config.metadata.includes(field);
  return (
    <header className="bg-primary-100 px-6 py-10 sm:px-8 sm:py-14">
      <div className="mx-auto max-w-7xl">
        <p className="mb-5">
          <span className="rounded-full bg-primary-200 px-4 py-2 text-sm font-medium text-primary-900">
            {item.category}
          </span>
        </p>
        <h1 className="max-w-4xl text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
          {item.title}
        </h1>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-neutral-800">
          <time dateTime={item.date}>{formatDate(item.date)}</time>
          {config.type === 'sermons' && (
            <>
              {shows('speaker') && item.speaker && <span>{item.speaker}</span>}
              {shows('scripture') && item.scripture && <span>Scripture: {item.scripture}</span>}
              {shows('series') && item.series && (
                <Link
                  className={`rounded text-primary-900 underline underline-offset-4 hover:text-primary-700 ${focusClasses}`}
                  to={`/sermons?series=${encodeURIComponent(item.series)}`}
                >
                  {item.series}
                </Link>
              )}
            </>
          )}
          {config.type === 'posts' && (
            <>
              {shows('author') && item.author && <span>By {item.author}</span>}
              {shows('readingTime') && item.readingTime && <span>{item.readingTime} min read</span>}
            </>
          )}
          {config.type === 'events' && shows('recurring') && item.recurring && (
            <span className="rounded-full bg-primary-200 px-3 py-1 text-sm font-medium text-primary-900">
              Recurring
            </span>
          )}
        </div>
        {config.type === 'events' && (
          <div className="mt-6 flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-xl bg-primary-900 text-neutral-100">
              <span className="text-sm font-bold uppercase">{dateParts.month}</span>
              <span className="text-3xl font-extrabold leading-none">{Number(dateParts.day)}</span>
            </div>
            <p className="font-medium text-neutral-800">
              {item.startTime}{item.endTime ? `–${item.endTime}` : ''}
              <span className="sr-only">, event time</span>
            </p>
          </div>
        )}
      </div>
    </header>
  );
}

function ShareRow({ item }) {
  const [message, setMessage] = useState('');
  const shareUrl = window.location.href;
  const subject = encodeURIComponent(item.title);
  const body = encodeURIComponent(`${item.title}\n${shareUrl}`);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setMessage('Copied!');
    } catch {
      setMessage('Could not copy the link. You can copy it from your browser address bar.');
    }
  }

  async function sharePage() {
    try {
      await navigator.share({ title: item.title, text: item.summary, url: shareUrl });
    } catch (error) {
      if (error.name !== 'AbortError') setMessage('Sharing is unavailable right now.');
    }
  }

  return (
    <section aria-label="Share this page" className="mt-10 border-y border-neutral-300 py-5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          className={`min-h-11 rounded-full bg-primary-900 px-5 py-2 font-medium text-neutral-100 hover:bg-primary-800 ${focusClasses}`}
          onClick={copyLink}
          type="button"
        >
          Copy link
        </button>
        {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
          <button
            className={`min-h-11 rounded-full border border-primary-900 px-5 py-2 font-medium text-primary-900 hover:bg-primary-200 ${focusClasses}`}
            onClick={sharePage}
            type="button"
          >
            Share
          </button>
        )}
        <a
          className={`rounded px-2 py-2 font-medium text-primary-900 underline underline-offset-4 hover:text-primary-700 ${focusClasses}`}
          href={`mailto:?subject=${subject}&body=${body}`}
        >
          Share by email
        </a>
        <span aria-live="polite" className="text-sm text-neutral-700" role="status">{message}</span>
      </div>
    </section>
  );
}

function MediaImage({ item, loading = 'lazy' }) {
  return (
    <img
      alt={item.imageAlt || ''}
      className="aspect-video w-full rounded-2xl object-cover"
      loading={loading}
      src={item.image}
    />
  );
}

function SermonMedia({ item }) {
  const video = getVideoEmbed(item.videoUrl);
  const hasAudio = Boolean(item.audioUrl);
  const [activeTab, setActiveTab] = useState(video ? 'video' : 'audio');
  const media = [
    ...(video ? [{ id: 'video', label: 'Watch', video }] : []),
    ...(hasAudio ? [{ id: 'audio', label: 'Listen' }] : []),
  ];

  function handleTabKeyDown(event) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const currentIndex = media.findIndex((tab) => tab.id === activeTab);
    const nextIndex = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? media.length - 1
        : (currentIndex + (event.key === 'ArrowRight' ? 1 : media.length - 1)) % media.length;
    const nextTab = media[nextIndex];
    setActiveTab(nextTab.id);
    document.getElementById(`sermon-tab-${nextTab.id}`)?.focus();
  }

  if (media.length === 0) {
    return (
      <div>
        <MediaImage item={item} loading="eager" />
        <p className="mt-3 text-sm text-neutral-700">Media for this message isn't available yet.</p>
      </div>
    );
  }

  if (media.length === 1 && media[0].id === 'video') {
    return (
      <div className="aspect-video overflow-hidden rounded-2xl bg-neutral-900">
        <iframe
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="h-full w-full"
          referrerPolicy="strict-origin-when-cross-origin"
          src={video.url}
          title={`Watch ${item.title} on ${video.platform}`}
        />
      </div>
    );
  }

  if (media.length === 1) {
    return (
      <div>
        <MediaImage item={item} loading="eager" />
        <audio className="mt-4 w-full" controls preload="metadata" src={item.audioUrl}>
          Your browser does not support audio playback.
        </audio>
      </div>
    );
  }

  return (
    <div>
      <div aria-label="Sermon media" className="mb-4 flex gap-2" onKeyDown={handleTabKeyDown} role="tablist">
        {media.map((tab) => (
          <button
            aria-controls={`sermon-panel-${tab.id}`}
            aria-selected={activeTab === tab.id}
            className={`min-h-11 rounded-full px-5 py-2 font-medium ${activeTab === tab.id ? 'bg-primary-900 text-neutral-100' : 'border border-neutral-400 text-neutral-900 hover:bg-primary-100'} ${focusClasses}`}
            id={`sermon-tab-${tab.id}`}
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            role="tab"
            tabIndex={activeTab === tab.id ? 0 : -1}
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div
        aria-labelledby="sermon-tab-video"
        className="aspect-video overflow-hidden rounded-2xl bg-neutral-900"
        hidden={activeTab !== 'video'}
        id="sermon-panel-video"
        role="tabpanel"
        tabIndex={0}
      >
        <iframe
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="h-full w-full"
          referrerPolicy="strict-origin-when-cross-origin"
          src={video.url}
          title={`Watch ${item.title} on ${video.platform}`}
        />
      </div>
      <div
        aria-labelledby="sermon-tab-audio"
        hidden={activeTab !== 'audio'}
        id="sermon-panel-audio"
        role="tabpanel"
        tabIndex={0}
      >
        <MediaImage item={item} loading="eager" />
        <audio className="mt-4 w-full" controls preload="metadata" src={item.audioUrl}>
          Your browser does not support audio playback.
        </audio>
      </div>
    </div>
  );
}

function TagLinks({ tags, route }) {
  if (!tags?.length) return null;
  return (
    <div className="mt-5">
      <h3 className="font-bold text-neutral-900">Topics</h3>
      <ul className="mt-3 flex flex-wrap gap-2">
        {tags.map((tag) => (
          <li key={tag}>
            <Link
              className={`inline-flex rounded-full bg-primary-100 px-3 py-1 text-sm font-medium text-primary-900 hover:bg-primary-200 ${focusClasses}`}
              to={`${route}?tag=${encodeURIComponent(tag)}`}
            >
              {tag}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SermonResources({ item }) {
  return (
    <aside className="rounded-2xl border border-neutral-300 bg-neutral-100 p-6">
      <h2 className="text-xl font-bold text-neutral-900">Sermon Resources</h2>
      {item.notesUrl && (
        <a
          className={`mt-4 inline-flex rounded font-medium text-primary-900 underline underline-offset-4 hover:text-primary-700 ${focusClasses}`}
          href={item.notesUrl}
          rel={item.notesUrl.startsWith('http') ? 'noreferrer' : undefined}
          target={item.notesUrl.startsWith('http') ? '_blank' : undefined}
        >
          Download sermon notes
        </a>
      )}
      {item.series && (
        <p className="mt-4 text-neutral-700">
          Series:{' '}
          <Link className={`font-medium text-primary-900 underline underline-offset-4 ${focusClasses}`} to={`/sermons?series=${encodeURIComponent(item.series)}`}>
            {item.series}
          </Link>
        </p>
      )}
      <TagLinks route="/sermons" tags={item.tags} />
    </aside>
  );
}

function EventDetails({ item, past }) {
  const address = item.address || item.location;
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address || '')}`;

  return (
    <aside className="rounded-2xl border border-neutral-300 bg-neutral-100 p-6">
      <h2 className="text-xl font-bold text-neutral-900">Event Details</h2>
      <dl className="mt-5 space-y-4 text-neutral-700">
        <div>
          <dt className="font-bold text-neutral-900">Date and time</dt>
          <dd className="mt-1">{formatDate(item.date)}{item.startTime ? `, ${item.startTime}` : ''}{item.endTime ? `–${item.endTime}` : ''}</dd>
        </div>
        {item.location && (
          <div>
            <dt className="font-bold text-neutral-900">Location</dt>
            <dd className="mt-1">{item.location}</dd>
            {item.address && <dd>{item.address}</dd>}
          </div>
        )}
        {item.cost && (
          <div>
            <dt className="font-bold text-neutral-900">Cost</dt>
            <dd className="mt-1">{item.cost}</dd>
          </div>
        )}
        {item.contactName && (
          <div>
            <dt className="font-bold text-neutral-900">Contact</dt>
            <dd className="mt-1">{item.contactName}</dd>
            {item.contactEmail && (
              <dd>
                <a className={`text-primary-900 underline underline-offset-4 ${focusClasses}`} href={`mailto:${item.contactEmail}`}>
                  {item.contactEmail}
                </a>
              </dd>
            )}
          </div>
        )}
      </dl>
      <div className="mt-6 flex flex-col items-start gap-3">
        {past ? (
          <p className="rounded-lg bg-primary-100 px-4 py-3 font-medium text-primary-900">This event has passed.</p>
        ) : item.registrationUrl ? (
          <a
            className={`inline-flex min-h-11 items-center justify-center rounded-full bg-primary-900 px-5 py-2 font-medium text-neutral-100 hover:bg-primary-800 ${focusClasses}`}
            href={item.registrationUrl}
            rel="noreferrer"
            target="_blank"
          >
            Register
          </a>
        ) : null}
        {past && (
          <Link className={`font-medium text-primary-900 underline underline-offset-4 ${focusClasses}`} to="/events?when=upcoming">
            Browse upcoming events
          </Link>
        )}
        {(item.address || item.location) && (
          <a
            className={`font-medium text-primary-900 underline underline-offset-4 ${focusClasses}`}
            href={directionsUrl}
            rel="noreferrer"
            target="_blank"
          >
            Get Directions
          </a>
        )}
        <button
          className={`min-h-11 rounded-full border border-primary-900 px-5 py-2 font-medium text-primary-900 hover:bg-primary-200 ${focusClasses}`}
          onClick={() => downloadEventIcs(item)}
          type="button"
        >
          Add to Calendar
        </button>
      </div>
    </aside>
  );
}

function AuthorBox({ item }) {
  if (!item.author && !item.authorBio) return null;
  return (
    <section aria-labelledby="author-heading" className="mt-12 rounded-2xl bg-primary-100 p-6 sm:flex sm:items-center sm:gap-6">
      {item.authorPhoto && (
        <img
          alt={item.author ? `Photo of ${item.author}` : ''}
          className="mb-4 h-20 w-20 rounded-full object-cover sm:mb-0"
          loading="lazy"
          src={item.authorPhoto}
        />
      )}
      <div>
        <h2 className="text-xl font-bold text-neutral-900" id="author-heading">{item.author || 'About the author'}</h2>
        {item.authorBio && <p className="mt-2 leading-relaxed text-neutral-700">{item.authorBio}</p>}
      </div>
    </section>
  );
}

function DiscussionQuestions({ questions }) {
  if (!questions?.length) return null;
  return (
    <section aria-labelledby="discussion-heading" className="mt-10">
      <h2 className="text-2xl font-bold text-neutral-900" id="discussion-heading">Discussion Questions</h2>
      <ol className="mt-4 list-decimal space-y-3 pl-6 leading-relaxed text-neutral-800">
        {questions.map((question) => <li key={question}>{question}</li>)}
      </ol>
    </section>
  );
}

function Transcript({ transcript }) {
  if (!transcript) return null;
  return (
    <details className="mt-8 rounded-xl border border-neutral-300 bg-neutral-100 p-5">
      <summary className={`cursor-pointer font-bold text-neutral-900 ${focusClasses}`}>Read transcript</summary>
      <p className="mt-4 leading-relaxed text-neutral-800">{transcript}</p>
    </details>
  );
}

function WhatToBring({ items }) {
  if (!items?.length) return null;
  return (
    <section aria-labelledby="bring-heading" className="mt-8 rounded-2xl bg-primary-100 p-6">
      <h2 className="text-xl font-bold text-neutral-900" id="bring-heading">What to Bring</h2>
      <ul className="mt-4 space-y-3">
        {items.map((thing) => (
          <li className="flex items-start gap-3 text-neutral-800" key={thing}>
            <span aria-hidden="true" className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-primary-800 text-sm font-bold text-primary-900">✓</span>
            {thing}
          </li>
        ))}
      </ul>
    </section>
  );
}

function BodyBlocks({ item }) {
  if (!item.body?.length) return null;
  return (
    <div className="mt-8">
      {item.body.map((block, index) => (
        <BlockRenderer
          block={block}
          id={`${item.slug}-block-${index}`}
          index={index}
          key={`${block.type}-${index}`}
          variant="editorial"
        />
      ))}
    </div>
  );
}

function PreviousNext({ config, data, location }) {
  if (!data.prev && !data.next) return null;
  return (
    <nav aria-label={`${config.type === 'posts' ? 'Article' : 'Sermon'} navigation`} className="mt-10 grid gap-4 border-t border-neutral-300 pt-6 sm:grid-cols-2">
      {data.prev ? (
        <Link className={`rounded-xl border border-neutral-300 p-4 hover:bg-primary-100 ${focusClasses}`} state={location.state} to={`${config.listingRoute}/${data.prev.slug}`}>
          <span className="block text-sm text-neutral-700">Older</span>
          <span className="mt-1 block font-bold text-neutral-900">{data.prev.title}</span>
        </Link>
      ) : <span />}
      {data.next && (
        <Link className={`rounded-xl border border-neutral-300 p-4 text-right hover:bg-primary-100 ${focusClasses}`} state={location.state} to={`${config.listingRoute}/${data.next.slug}`}>
          <span className="block text-sm text-neutral-700">Newer</span>
          <span className="mt-1 block font-bold text-neutral-900">{data.next.title}</span>
        </Link>
      )}
    </nav>
  );
}

function RelatedItems({ config, items }) {
  if (!items?.length) return null;
  const Card = config.cardComponent;
  const heading = config.type === 'sermons' ? 'More Sermons' : config.type === 'posts' ? 'More from the Blog' : 'Other Events';
  return (
    <section aria-labelledby="related-heading" className="bg-neutral-100 px-6 py-12 sm:px-8 sm:py-16">
      <div className="mx-auto max-w-7xl">
        <h2 className="mb-7 text-3xl font-bold text-neutral-900" id="related-heading">{heading}</h2>
        <div className={config.type === 'events' ? 'space-y-4' : 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3'}>
          {items.map((item) => <Card headingLevel={3} item={item} key={item.slug} />)}
        </div>
      </div>
    </section>
  );
}

function DetailContent({ config, data, item, location }) {
  const blog = config.type === 'posts';
  const past = config.type === 'events' && isPastEvent(item.date, item.endTime);
  const content = (
    <>
      {config.type === 'sermons' && config.sections.includes('media') && <SermonMedia item={item} key={item.slug} />}
      {config.type === 'posts' && config.sections.includes('image') && <MediaImage item={item} loading="eager" />}
      {config.type === 'events' && config.sections.includes('image') && <MediaImage item={item} loading="eager" />}
      {config.sections.includes('body') && <BodyBlocks item={item} />}
      {config.sections.includes('discussion') && <DiscussionQuestions questions={item.discussionQuestions} />}
      {config.sections.includes('transcript') && <Transcript transcript={item.transcript} />}
      {config.type === 'posts' && config.sections.includes('author') && <AuthorBox item={item} />}
      {config.type === 'events' && config.sections.includes('whatToBring') && <WhatToBring items={item.whatToBring} />}
      <ShareRow item={item} />
      {config.sections.includes('prevNext') && (
        <PreviousNext config={config} data={data} location={location} />
      )}
    </>
  );

  return (
    <>
      <div className={`mx-auto grid max-w-7xl gap-10 px-6 py-10 sm:px-8 sm:py-14 ${blog ? 'lg:max-w-4xl' : 'lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]'}`}>
        <article className={blog ? 'mx-auto w-full max-w-[70ch]' : 'min-w-0'}>
          {content}
        </article>
        {!blog && (
          <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            {config.type === 'sermons' && config.sections.includes('resources') && <SermonResources item={item} />}
            {config.type === 'events' && config.sections.includes('details') && <EventDetails item={item} past={past} />}
          </div>
        )}
      </div>
      {config.sections.includes('related') && <RelatedItems config={config} items={data.related} />}
      {config.sections.includes('cta') && <ClosingCta type={config.type} />}
    </>
  );
}

function ClosingCta({ type }) {
  const content = {
    sermons: { title: 'Plan a visit', text: 'Join us for worship and find a place in the Trinity Chapel community.', href: '/plan-your-visit', label: 'Plan Your Visit' },
    posts: { title: 'Stay connected', text: 'Explore more stories and reflections from our church community.', href: '/blog', label: 'Read more from the Blog' },
    events: { title: 'Find your next gathering', text: 'There is always room to connect, learn, and serve together.', href: '/events?when=upcoming', label: 'Browse Upcoming Events' },
  }[type];
  return (
    <section aria-labelledby="detail-cta-heading" className="bg-primary-900 px-6 py-12 text-center text-neutral-100 sm:px-8 sm:py-16">
      <h2 className="text-3xl font-bold" id="detail-cta-heading">{content.title}</h2>
      <p className="mx-auto mt-3 max-w-2xl leading-relaxed text-primary-100">{content.text}</p>
      <Link className={`mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-neutral-100 px-6 py-3 font-medium text-primary-900 hover:bg-primary-100 ${focusClasses}`} to={content.href}>
        {content.label}
      </Link>
    </section>
  );
}

function isPastEvent(date, endTime) {
  const now = new Date();
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
  if (date < today) return true;
  if (date > today || !endTime) return false;

  const match = endTime.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return false;
  let hour = Number(match[1]) % 12;
  if (match[3].toUpperCase() === 'PM') hour += 12;
  const end = new Date(`${date}T${String(hour).padStart(2, '0')}:${match[2]}:00`);
  return end < now;
}

export default function DetailPage({ config }) {
  const { slug = '' } = useParams();
  const location = useLocation();
  const { data, error, loading, retry } = useDetail(config.type, slug);
  const item = data?.item;
  usePageMetadata(item, config.type);
  const backTo = getListingReturnPath(location, config.listingRoute);
  const itemName = config.type === 'sermons' ? 'sermon' : config.type === 'posts' ? 'post' : 'event';

  if (!loading && error?.status === 404) {
    return (
      <NotFound
        backLink={{ to: backTo, label: config.backLabel }}
        message={`This ${itemName} may have moved or been removed. You can return to the ${config.backLabel.replace('Back to ', '').toLowerCase()} list.`}
        showSuggestions={false}
        title={`We couldn't find that ${itemName}`}
      />
    );
  }

  return (
    <div className="min-h-screen bg-neutral-100">
      <Navbar />
      <main>
        {loading && (
          <div aria-label="Loading page" className="mx-auto max-w-7xl px-6 py-16 sm:px-8" role="status">
            <div aria-hidden="true" className="h-10 w-2/3 animate-pulse rounded bg-neutral-200" />
            <div aria-hidden="true" className="mt-6 h-5 w-1/2 animate-pulse rounded bg-neutral-200" />
            <p className="sr-only">Loading content…</p>
          </div>
        )}
        {!loading && error && error.status !== 404 && (
          <section className="mx-auto max-w-3xl px-6 py-20 text-center sm:px-8">
            <h1 className="text-3xl font-bold text-neutral-900">We couldn’t load this page</h1>
            <p className="mt-4 text-neutral-700" role="alert">{error.message}</p>
            <button className={`mt-7 min-h-11 rounded-full bg-primary-900 px-5 py-2 font-medium text-neutral-100 hover:bg-primary-800 ${focusClasses}`} onClick={retry} type="button">
              Try again
            </button>
          </section>
        )}
        {!loading && item && (
          <>
            <div className="mx-auto max-w-7xl px-6 pt-6 sm:px-8">
              <Link className={`rounded font-medium text-primary-900 underline underline-offset-4 hover:text-primary-700 ${focusClasses}`} to={backTo}>
                ← {config.backLabel}
              </Link>
            </div>
            <DetailHeader config={config} item={item} />
            <DetailContent config={config} data={data} item={item} location={location} />
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
