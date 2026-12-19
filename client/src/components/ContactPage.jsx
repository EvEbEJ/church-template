import { useCallback, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getInfo, getMinistries, useApi } from '../api.js';
import Footer from './Footer.jsx';
import Navbar from './Navbar.jsx';
import MessageForm from './contact/MessageForm.jsx';
import PrayerForm from './contact/PrayerForm.jsx';
import TabList from './forms/TabList.jsx';

const tabs = [
  { id: 'message-tab', label: 'Send a Message', panelId: 'message-panel' },
  { id: 'prayer-tab', label: 'Prayer Request', panelId: 'prayer-panel' },
];

const topicLabels = [
  'General question',
  'Plan a visit',
  'Get involved in a ministry',
  'Volunteer',
  'Pastoral care',
  'Facilities or weddings',
  'Website feedback',
  'Other',
];

function getInitialValues(searchParams) {
  const topicParam = searchParams.get('topic');
  const topic = topicParam === 'get-involved'
    ? 'Get involved in a ministry'
    : topicLabels.includes(topicParam) ? topicParam : '';
  return {
    topic,
    ministry: searchParams.get('ministry') || '',
  };
}

export default function ContactPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const fetchInfo = useCallback((signal) => getInfo(signal), []);
  const fetchMinistries = useCallback((signal) => getMinistries(signal), []);
  const { data: info, error: infoError, loading: infoLoading } = useApi(fetchInfo);
  const { data: ministries, error: ministryError, loading: ministryLoading } = useApi(fetchMinistries);
  const activeIndex = searchParams.get('tab') === 'prayer' ? 1 : 0;
  const initialValues = useMemo(() => getInitialValues(searchParams), [searchParams]);
  const ministryList = Array.isArray(ministries) ? ministries : [];

  const selectTab = (index) => {
    const nextParams = new URLSearchParams(searchParams);
    if (index === 1) nextParams.set('tab', 'prayer');
    else nextParams.delete('tab');
    setSearchParams(nextParams, { replace: true });
  };

  useEffect(() => {
    const previousTitle = document.title;
    const description = document.querySelector('meta[name="description"]');
    const createdDescription = !description;
    const previousDescription = description?.content;
    const metaDescription = description || document.createElement('meta');
    if (createdDescription) {
      metaDescription.name = 'description';
      document.head.append(metaDescription);
    }

    document.title = 'Contact Us | Trinity Chapel';
    metaDescription.content = 'Get in touch with Trinity Chapel, send a prayer request, or find our location and service times.';

    return () => {
      document.title = previousTitle;
      if (createdDescription) metaDescription.remove();
      else metaDescription.content = previousDescription;
    };
  }, []);

  useEffect(() => {
    if (!info) return undefined;
    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'Church',
      name: info.name,
      address: {
        '@type': 'PostalAddress',
        ...(info.addressDetails || { streetAddress: info.address }),
      },
      telephone: info.phone,
      email: info.email,
      openingHours: (info.officeHours || []).map((hours) => hours.schema),
      url: `${window.location.origin}/contact`,
    };
    const script = document.createElement('script');
    script.id = 'contact-church-jsonld';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(structuredData);
    document.head.append(script);
    return () => script.remove();
  }, [info]);

  const mapAddress = info?.address ? encodeURIComponent(info.address) : '';
  const directionsUrl = info?.address
    ? `https://www.google.com/maps/search/?api=1&query=${mapAddress}`
    : '';
  const mapUrl = info?.address
    ? `https://www.google.com/maps?q=${mapAddress}&output=embed`
    : '';

  return (
    <div className="min-h-screen bg-neutral-100">
      <Navbar />
      <main>
        <header className="bg-primary-100">
          <div className="mx-auto max-w-7xl px-6 py-14 sm:px-8 sm:py-20">
            <div className="mx-auto max-w-4xl text-center">
              <h1 className="text-4xl font-bold leading-tight tracking-tight text-neutral-900 sm:text-5xl lg:text-6xl">
                Contact Us
              </h1>
              <p className="mx-auto mt-5 max-w-3xl text-lg leading-relaxed text-neutral-700 sm:text-xl">
                We would be glad to hear from you. Reach out with a question, share a prayer request, or plan a visit.
              </p>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,1fr)] lg:gap-10">
            <section aria-labelledby="contact-form-heading">
              <h2 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl" id="contact-form-heading">
                We would love to hear from you
              </h2>
              <div className="mt-6 overflow-hidden rounded-2xl border border-neutral-300 bg-neutral-100 shadow-sm">
                <TabList activeIndex={activeIndex} onChange={selectTab} tabs={tabs} />
                <div
                  aria-labelledby={tabs[0].id}
                  className="p-5 sm:p-8"
                  hidden={activeIndex !== 0}
                  id={tabs[0].panelId}
                  role="tabpanel"
                  tabIndex={0}
                >
                  <MessageForm
                    initialValues={initialValues}
                    ministries={ministryList}
                    ministryError={ministryError}
                    ministryLoading={ministryLoading}
                    phone={info?.phone}
                  />
                </div>
                <div
                  aria-labelledby={tabs[1].id}
                  className="p-5 sm:p-8"
                  hidden={activeIndex !== 1}
                  id={tabs[1].panelId}
                  role="tabpanel"
                  tabIndex={0}
                >
                  <PrayerForm phone={info?.phone} />
                </div>
              </div>
            </section>

            <section aria-labelledby="contact-info-heading">
              <h2 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl" id="contact-info-heading">
                Visit or reach us
              </h2>
              <div className="mt-6 space-y-5 rounded-2xl border border-neutral-300 bg-neutral-100 p-6 shadow-sm sm:p-8">
                {infoLoading && <p aria-live="polite" className="text-neutral-700">Loading church information...</p>}
                {infoError && (
                  <p aria-live="polite" className="text-caution-800">
                    We could not load church information right now. Please try again later.
                  </p>
                )}
                {info && (
                  <>
                    <div>
                      <h3 className="font-bold text-neutral-900">Contact details</h3>
                      <address className="mt-3 not-italic leading-relaxed text-neutral-700">{info.address}</address>
                      <p className="mt-3">
                        <a className="font-medium text-primary-900 underline underline-offset-4 hover:text-primary-800" href={`tel:${info.phone.replace(/[^\d+]/g, '')}`}>
                          {info.phone}
                        </a>
                      </p>
                      <p className="mt-2">
                        <a className="font-medium text-primary-900 underline underline-offset-4 hover:text-primary-800" href={`mailto:${info.email}`}>
                          {info.email}
                        </a>
                      </p>
                    </div>
                    <div>
                      <h3 className="font-bold text-neutral-900">Office hours</h3>
                      <ul className="mt-2 space-y-1 leading-relaxed text-neutral-700">
                        {(info.officeHours || []).map((hours) => (
                          <li key={`${hours.days}-${hours.hours}`}>{hours.days}: {hours.hours}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-bold text-neutral-900">Service times</h3>
                      <ul className="mt-2 space-y-2 leading-relaxed text-neutral-700">
                        {info.serviceTimes.map((service) => (
                          <li key={`${service.day}-${service.time}`}>
                            <span className="font-medium text-neutral-900">{service.day}</span> · {service.name}, {service.time}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </>
                )}
              </div>
            </section>
          </div>

          <section aria-labelledby="contact-map-heading" className="mt-14 sm:mt-16">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl" id="contact-map-heading">
                  Map and directions
                </h2>
                <p className="mt-2 leading-relaxed text-neutral-700">We look forward to welcoming you to Trinity Chapel.</p>
              </div>
              {directionsUrl && (
                <a
                  className="inline-flex min-h-12 items-center justify-center self-start rounded-full bg-primary-900 px-6 py-3 font-medium text-neutral-100 hover:bg-primary-800 focus-visible:outline-offset-4 sm:self-auto"
                  href={directionsUrl}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Get Directions
                </a>
              )}
            </div>
            {infoLoading && <p aria-live="polite" className="mt-5 text-neutral-700">Loading map...</p>}
            {mapUrl && (
              <iframe
                className="mt-6 h-72 w-full rounded-2xl border border-neutral-300 sm:h-96"
                loading="lazy"
                src={mapUrl}
                title={`Map showing Trinity Chapel at ${info.address}`}
              />
            )}
          </section>

          <section aria-labelledby="contact-links-heading" className="mt-14 rounded-2xl bg-primary-100 px-6 py-8 sm:mt-16 sm:px-8">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900" id="contact-links-heading">
              Looking for something specific?
            </h2>
            <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
              {[
                { label: 'Plan Your Visit', to: '/plan-your-visit' },
                { label: 'Ministries', to: '/ministries' },
                { label: 'Events', to: '/events' },
                { label: 'Giving', to: '/give' },
              ].map((item) => (
                <li key={item.to}>
                  <Link className="font-medium text-primary-900 underline underline-offset-4 hover:text-primary-800" to={item.to}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
