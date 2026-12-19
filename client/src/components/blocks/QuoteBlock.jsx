export default function QuoteBlock({ block, variant }) {
  return (
    <div className={`mx-auto max-w-4xl px-6 py-10 sm:px-8 sm:py-14 ${variant === 'editorial' ? 'text-center' : ''}`}>
      <figure className="border-l-4 border-primary-500 px-6 py-2 sm:px-9">
        <blockquote className="text-2xl font-medium leading-relaxed text-neutral-800 sm:text-3xl">
          “{block.text}”
        </blockquote>
        {block.attribution && (
          <figcaption className="mt-5 text-base font-medium text-primary-800">
            {block.attribution}
          </figcaption>
        )}
      </figure>
    </div>
  );
}
