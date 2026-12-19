import { Link } from 'react-router-dom';

export default function CardGridBlock({ block, id, variant }) {
  return (
    <div className="mx-auto max-w-7xl px-6 py-10 sm:px-8 sm:py-14">
      {block.heading && (
        <h2 className="mb-8 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl" id={`${id}-heading`}>
          {block.heading}
        </h2>
      )}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {block.cards.map((card) => (
          <article
            className={`group relative overflow-hidden rounded-2xl border border-neutral-300 bg-neutral-100 transition duration-200 hover:-translate-y-1 hover:shadow-lg ${variant === 'visual' ? 'shadow-sm' : ''}`}
            key={card.title}
          >
            <CardContent card={card} />
          </article>
        ))}
      </div>
    </div>
  );
}

function CardContent({ card }) {
  const href = typeof card.link === 'string' ? card.link : card.link?.href || card.href;
  const content = (
    <>
      {card.image && (
        <img
          alt={card.imageAlt || ''}
          className="h-52 w-full object-cover"
          loading="lazy"
          src={card.image}
        />
      )}
      <div className="p-6">
        <h3 className="text-xl font-bold text-neutral-900">
          {href ? (
            <CardLink
              className="rounded focus-visible:outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary-700"
              href={href}
              title={card.title}
            >
              {card.title}
              <svg
                aria-hidden="true"
                className="ml-2 inline-block h-4 w-4 transition-transform group-hover:translate-x-1 group-focus-within:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none"
                fill="none"
                viewBox="0 0 24 24"
              >
                <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
            </CardLink>
          ) : card.title}
        </h3>
        <p className="mt-3 leading-relaxed text-neutral-700">{card.text}</p>
        {card.href && (
          <span aria-hidden={Boolean(href)} className={`mt-5 inline-flex font-medium text-primary-800 underline underline-offset-4 group-hover:text-primary-700 ${href ? 'pointer-events-none' : ''}`}>
            View events →
          </span>
        )}
      </div>
    </>
  );

  return content;
}

function CardLink({ children, href, title, ...props }) {
  const internalPath = href.startsWith('/') && !href.startsWith('//');
  if (internalPath) {
    return <Link aria-label={title} to={href} {...props}>{children}</Link>;
  }
  return <a aria-label={title} href={href} {...props}>{children}</a>;
}
