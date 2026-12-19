export default function RichTextBlock({ block, id, variant }) {
  return (
    <div className={`mx-auto px-6 py-10 sm:px-8 sm:py-14 ${variant === 'editorial' ? 'max-w-[70ch]' : 'max-w-7xl'}`}>
      {block.heading && (
        <h2 className="mb-5 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl" id={`${id}-heading`}>
          {block.heading}
        </h2>
      )}
      <div className="space-y-5 text-lg leading-relaxed text-neutral-800">
        {block.body.map((paragraph, index) => <p key={`${index}-${paragraph}`}>{paragraph}</p>)}
      </div>
    </div>
  );
}
