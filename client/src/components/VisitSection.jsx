import { getInfo, useApi } from '../api.js';
import Reveal from './Reveal.jsx';

function LoadingMessage() {
  return <p aria-live="polite" className="text-neutral-700">Loading service information…</p>;
}

export default function VisitSection() {
  const { data: info, error, loading } = useApi(getInfo);

  return (
    <section
      aria-labelledby="visit-heading"
      className="scroll-mt-20 bg-neutral-100 px-6 py-20 sm:px-8 sm:py-28"
      id="visit"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <Reveal
          animation="fade-left"
          as="img"
          className="h-full min-h-72 w-full rounded-2xl object-cover lg:max-h-[34rem]"
          alt="The welcoming exterior of Trinity Chapel"
          src="/images/church-building.jpg"
        />
        <div className="min-w-0">
          <Reveal animation="fade-right">
            <p className="mb-3 text-sm font-medium uppercase tracking-[0.18em] text-primary-800">
              Come as you are
            </p>
            <h2 className="text-4xl font-bold leading-tight tracking-tight text-neutral-900 sm:text-5xl" id="visit-heading">
              We’d love to meet you
            </h2>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-neutral-700">
              Whether it’s your first Sunday or you’re looking for a church home, there’s a place for you here.
            </p>
          </Reveal>
          {loading && <div className="mt-8"><LoadingMessage /></div>}
          {error && (
            <p aria-live="polite" className="mt-8 rounded-xl bg-caution-200 p-4 text-caution-800">
              We couldn’t load service information. {error.message}
            </p>
          )}
          {info && (
            <Reveal animation="fade-up" className="mt-8 space-y-6">
              <div>
                <h3 className="text-lg font-bold text-neutral-900">Find us</h3>
                <address className="mt-2 not-italic leading-relaxed text-neutral-700">{info.address}</address>
              </div>
              <div>
                <h3 className="text-lg font-bold text-neutral-900">Service times</h3>
                <ul className="mt-2 space-y-2 text-neutral-700">
                  {info.serviceTimes.map((service) => (
                    <li key={`${service.day}-${service.time}`}>
                      <span className="font-medium text-neutral-900">{service.day}</span>
                      {' · '}{service.name}, {service.time}
                    </li>
                  ))}
                </ul>
              </div>
              <a
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary-900 px-6 py-3 font-medium text-neutral-100 transition hover:bg-primary-800"
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(info.address)}`}
                rel="noreferrer"
                target="_blank"
              >
                Get Directions
              </a>
            </Reveal>
          )}
        </div>
      </div>
    </section>
  );
}
