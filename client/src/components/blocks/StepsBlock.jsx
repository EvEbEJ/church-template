export default function StepsBlock({ block, id }) {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10 sm:px-8 sm:py-14">
      {block.heading && (
        <h2 className="mb-8 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl" id={`${id}-heading`}>
          {block.heading}
        </h2>
      )}
      <ol className="space-y-5">
        {block.steps.map((step, index) => (
          <li className="flex gap-5 rounded-2xl border border-neutral-300 bg-neutral-100 p-5 sm:p-6" key={step.title}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-200 text-lg font-bold text-primary-900">
              {step.number ?? index + 1}
            </span>
            <div>
              <h3 className="text-xl font-bold text-neutral-900">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-neutral-700">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
