const toneClasses = {
  success: 'border-success-700 bg-success-200 text-success-800',
  warning: 'border-warning-700 bg-warning-200 text-warning-800',
};

export default function CalloutBlock({ block, id }) {
  const toneClass = toneClasses[block.tone] || toneClasses.success;

  return (
    <div className="mx-auto max-w-5xl px-6 py-5 sm:px-8 sm:py-7">
      <aside className={`rounded-2xl border-l-4 p-6 sm:p-8 ${toneClass}`}>
        <h2 className="text-xl font-bold" id={`${id}-heading`}>{block.title}</h2>
        <p className="mt-3 leading-relaxed">{block.text}</p>
        {block.button && (
          <a
            className="mt-5 inline-flex rounded font-medium underline underline-offset-4"
            href={block.button.href}
          >
            {block.button.label}
          </a>
        )}
      </aside>
    </div>
  );
}
