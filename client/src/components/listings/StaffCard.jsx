import { useState } from 'react';

export default function StaffCard({ item }) {
  const [expanded, setExpanded] = useState(false);
  const bioId = `staff-bio-${item.order}`;

  return (
    <article className="overflow-hidden rounded-2xl border border-neutral-300 bg-neutral-100">
      <img
        alt={item.photoAlt}
        className="aspect-square w-full object-cover"
        loading="lazy"
        src={item.photo}
        style={{ objectPosition: item.photoPosition || 'center' }}
      />
      <div className="p-5">
        <h2 className="text-xl font-bold text-neutral-900">{item.name}</h2>
        <p className="mt-1 font-medium text-primary-800">{item.role}</p>
        <p className="mt-3 leading-relaxed text-neutral-700">{item.shortBio}</p>
        <button
          aria-controls={bioId}
          aria-expanded={expanded}
          className="mt-4 rounded font-medium text-primary-900 underline decoration-primary-500 underline-offset-4 hover:text-primary-700"
          onClick={() => setExpanded((open) => !open)}
          type="button"
        >
          {expanded ? 'Close bio' : 'Read bio'}
        </button>
        <div className="mt-4 leading-relaxed text-neutral-700" hidden={!expanded} id={bioId}>
          <p>{item.fullBio}</p>
          {item.email && (
            <p className="mt-3">
              <a className="underline underline-offset-4 hover:text-primary-800" href={`mailto:${item.email}`}>
                Contact {item.name.split(' ')[0]}
              </a>
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
