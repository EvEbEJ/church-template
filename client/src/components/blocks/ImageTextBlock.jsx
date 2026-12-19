import { Link } from 'react-router-dom';

export default function ImageTextBlock({ block, id, variant }) {
  const imageOnRight = block.imagePosition === 'right';
  const spacious = block.layout === 'spacious';
  const cropFromTop = block.imageCrop === 'top';
  const cropFromTwoThirds = block.imageCrop === 'two-thirds';
  const spacingClasses = spacious
    ? 'px-6 py-12 sm:px-8 lg:py-20'
    : 'px-6 py-10 sm:px-8 sm:py-14';
  const hasImageCrop = cropFromTop || cropFromTwoThirds;
  const imageShapeClasses = spacious || hasImageCrop ? 'aspect-[4/3]' : 'h-full min-h-64';
  const imageObjectPosition = cropFromTop ? 'object-top' : cropFromTwoThirds ? 'object-[50%_66%]' : '';

  return (
    <div className={`mx-auto grid max-w-7xl items-center gap-8 ${spacingClasses} lg:grid-cols-2 lg:gap-14`}>
      <img
        alt={block.imageAlt}
        className={`${imageShapeClasses} w-full rounded-2xl object-cover ${imageObjectPosition} ${imageOnRight ? 'order-1 lg:order-2' : 'order-1'}`}
        loading="lazy"
        src={block.image}
      />
      <div className={`order-2 ${imageOnRight ? 'lg:order-1' : ''}`}>
        {block.heading && (
          <h2 className={`font-bold tracking-tight text-neutral-900 ${variant === 'visual' ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'}`} id={`${id}-heading`}>
            {block.heading}
          </h2>
        )}
        <div className="mt-5 space-y-4 text-lg leading-relaxed text-neutral-800">
          {block.body.map((paragraph, index) => <p key={`${index}-${paragraph}`}>{paragraph}</p>)}
        </div>
        {block.link && (
          <ImageTextLink link={block.link} />
        )}
      </div>
    </div>
  );
}

function ImageTextLink({ link }) {
  const linkClasses = 'group mt-6 inline-flex items-center gap-2 rounded font-medium text-primary-900 underline decoration-primary-500 underline-offset-4 transition hover:text-primary-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-700';
  const content = (
    <>
      {link.label}
      <svg
        aria-hidden="true"
        className="h-4 w-4 transition-transform group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      </svg>
    </>
  );
  const internalPath = link.to.startsWith('/') && !link.to.startsWith('//');

  if (internalPath) {
    return <Link className={linkClasses} to={link.to}>{content}</Link>;
  }
  return <a className={linkClasses} href={link.to} rel="noopener noreferrer">{content}</a>;
}
