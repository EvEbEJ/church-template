import { useState } from 'react';

export default function AccordionBlock({ block, id }) {
  const [openIndex, setOpenIndex] = useState(null);

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 sm:px-8 sm:py-14">
      {block.heading && (
        <h2 className="mb-7 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl" id={`${id}-heading`}>
          {block.heading}
        </h2>
      )}
      <div className="divide-y divide-neutral-300 rounded-2xl border border-neutral-300 bg-neutral-100 px-5 sm:px-7">
        {block.items.map((item, index) => {
          const isOpen = openIndex === index;
          const panelId = `${id}-answer-${index}`;
          return (
            <div key={item.question}>
              <h3>
                <button
                  aria-controls={panelId}
                  aria-expanded={isOpen}
                  className="flex min-h-16 w-full items-center justify-between gap-5 py-5 text-left text-lg font-bold text-neutral-900 hover:text-primary-800"
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  type="button"
                >
                  {item.question}
                  <span aria-hidden="true" className="text-2xl font-normal text-primary-800">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>
              </h3>
              <div className="pb-5 pr-8 leading-relaxed text-neutral-700" hidden={!isOpen} id={panelId}>
                {item.answer}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
