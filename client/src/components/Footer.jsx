import { getInfo, useApi } from '../api.js';
import { ScrollLink } from '../ScrollNavigation.jsx';
import { Link } from 'react-router-dom';
import { footerContent, footerLinkGroups, legalLinks } from '../config/footer.js';
import { getHttpsUrl } from '../utils/giving.js';

const headingClasses = 'text-sm font-bold uppercase tracking-[0.12em] text-primary-200';
const footerLinkInteractionClasses = 'rounded decoration-1 underline-offset-4 transition-colors duration-150 hover:text-neutral-100 hover:underline focus-visible:text-neutral-100 focus-visible:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-200 motion-reduce:transition-none';
const footerLinkClasses = `block min-h-0 py-2 leading-6 ${footerLinkInteractionClasses} lg:inline-flex lg:items-center lg:py-0 lg:leading-relaxed`;
const footerAddressLinkClasses = `block leading-6 ${footerLinkInteractionClasses} lg:inline-flex lg:items-center lg:leading-relaxed`;
const footerBrandLinkClasses = `inline-flex min-h-11 items-center py-2 leading-relaxed ${footerLinkInteractionClasses} lg:min-h-0 lg:py-0`;
const socialIcons = {
  facebook: FacebookIcon,
  instagram: InstagramIcon,
  youtube: YouTubeIcon,
};

export default function Footer() {
  const { data: info, error, loading } = useApi(getInfo);
  const mapsUrl = info?.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(info.address)}`
    : '';

  const handleBackToTop = (event) => {
    event.preventDefault();
    const main = document.querySelector('main');
    if (main) {
      if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
      main.focus({ preventScroll: true });
    }
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    window.scrollTo({ top: 0, behavior });
  };

  return (
    <footer
      className="site-footer relative isolate mt-auto scroll-mt-20 bg-primary-900 px-6 pb-[var(--footer-bottom-padding)] pt-[var(--footer-top-padding)] text-neutral-100 sm:px-8"
      id="contact"
    >
      <img
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover opacity-30"
        src="/images/hands.jpg"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 bg-primary-900/75" />
      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="grid grid-cols-1 items-start gap-x-[var(--footer-column-gap)] gap-y-[var(--footer-group-gap)] sm:grid-cols-2 min-[900px]:grid-cols-4 xl:grid-cols-[1.25fr_1.2fr_1fr_1fr_1fr]">
          <section aria-labelledby="footer-brand-heading" className="sm:col-span-2 min-[900px]:col-span-4 xl:col-span-1">
            <h2 className="text-2xl font-bold tracking-tight" id="footer-brand-heading">
              <ScrollLink className={`${footerBrandLinkClasses} text-neutral-100`} target="top">
                {footerContent.brandName}
              </ScrollLink>
            </h2>
            <p className="mt-[var(--footer-brand-gap)] max-w-xs leading-relaxed text-primary-200">{footerContent.tagline}</p>
            <SocialLinks socialLinks={info?.socialLinks} />
          </section>

          <section aria-labelledby="footer-visit-heading">
            <h2 className={headingClasses} id="footer-visit-heading">{footerContent.visitHeading}</h2>
            {loading && <p aria-live="polite" className="mt-[var(--footer-heading-content-gap)] leading-relaxed text-primary-200">{footerContent.loadingMessage}</p>}
            {error && (
              <p aria-live="polite" className="mt-[var(--footer-heading-content-gap)] leading-relaxed text-primary-200">
                {footerContent.errorMessage} {error.message}
              </p>
            )}
            {info && (
              <div className="mt-[var(--footer-heading-content-gap)] grid gap-y-[var(--footer-address-group-gap)]">
                <address className="not-italic leading-6 lg:leading-relaxed">
                  {mapsUrl && (
                    <a
                      className={`${footerAddressLinkClasses} text-neutral-200`}
                      href={mapsUrl}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {info.address}
                      <span className="sr-only">{footerContent.opensNewTabLabel}</span>
                    </a>
                  )}
                </address>
                <div className="flex flex-col gap-y-[var(--footer-contact-item-gap)]">
                  {info.phone && (
                    <a className={`${footerLinkClasses} text-neutral-200`} href={`tel:${info.phone.replace(/[^\d+]/g, '')}`}>
                      {info.phone}
                    </a>
                  )}
                  {info.email && (
                    <a className={`${footerLinkClasses} break-words text-neutral-200`} href={`mailto:${info.email}`}>
                      {info.email}
                    </a>
                  )}
                  {mapsUrl && (
                    <a
                      className={`${footerLinkClasses} text-neutral-200`}
                      href={mapsUrl}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {footerContent.directionsLabel}
                      <span className="sr-only">{footerContent.opensNewTabLabel}</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </section>

          <section aria-labelledby="footer-service-times-heading">
            <h2 className={headingClasses} id="footer-service-times-heading">{footerContent.serviceTimesHeading}</h2>
            {info && (
              <dl className="footer-service-times mt-[var(--footer-heading-content-gap)]">
                {info.serviceTimes.map((service) => {
                  const times = Array.isArray(service.times)
                    ? service.times.join(', ')
                    : Array.isArray(service.time) ? service.time.join(', ') : service.time || '';
                  const stackTime = times.length > 12;

                  return (
                    <div className={`footer-service-row${stackTime ? ' footer-service-row--stacked' : ''}`} key={`${service.day}-${times}`}>
                      <dt className="font-bold leading-relaxed text-neutral-200">{service.day}</dt>
                      <dd className="font-normal leading-relaxed text-primary-200">{times}</dd>
                    </div>
                  );
                })}
              </dl>
            )}
          </section>

          {footerLinkGroups.map((group) => (
            <FooterLinkList group={group} key={group.heading} />
          ))}
        </div>

        <div className="mt-[var(--footer-divider-gap)] border-t border-primary-700/70 pt-[var(--footer-divider-padding)]">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-primary-200">
              {footerContent.copyrightPrefix} {new Date().getFullYear()} {footerContent.brandName}. {footerContent.copyrightNotice}
            </p>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
              <LegalLinks />
              <a
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary-300/70 px-4 py-2 text-neutral-200 transition-colors duration-150 hover:bg-primary-300 hover:text-primary-900 focus-visible:bg-primary-300 focus-visible:text-primary-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-200 motion-reduce:transition-none"
                href="#top"
                onClick={handleBackToTop}
              >
                {footerContent.backToTopLabel}
                <ArrowUpIcon />
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterLinkList({ group }) {
  return (
    <nav aria-label={group.heading}>
      <h2 className={headingClasses}>{group.heading}</h2>
      <ul className="mt-[var(--footer-link-heading-gap)] flex flex-col gap-y-0 lg:gap-y-[var(--footer-item-gap)]">
        {group.links.map((link) => (
          <li key={link.to}>
            <FooterDestinationLink label={link.label} to={link.to} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

function FooterDestinationLink({ label, to }) {
  const internalPath = to.startsWith('/') && !to.startsWith('//');
  if (internalPath) {
    return <Link className={`${footerLinkClasses} text-neutral-200`} to={to}>{label}</Link>;
  }
  return (
    <a className={`${footerLinkClasses} text-neutral-200`} href={to} rel="noopener noreferrer">
      {label}
    </a>
  );
}

function SocialLinks({ socialLinks }) {
  const links = footerContent.socialPlatforms
    .map((platform) => ({
      ...platform,
      href: getHttpsUrl(socialLinks?.[platform.key]),
      Icon: socialIcons[platform.icon],
    }))
    .filter((platform) => platform.href && platform.Icon);

  if (!links.length) return null;

  return (
    <nav aria-label={footerContent.socialNavLabel}>
      <ul className="mt-5 flex gap-x-[var(--footer-item-gap)]">
        {links.map(({ href, Icon, key, label }) => (
          <li key={key}>
            <a
              aria-label={label}
              className="group inline-flex h-11 w-11 items-center justify-start rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-200"
              href={href}
              rel="noopener noreferrer"
              target="_blank"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-primary-300/70 text-primary-200 transition-colors group-hover:border-primary-300 group-hover:bg-primary-300 group-hover:text-primary-900 group-focus-visible:border-primary-300 group-focus-visible:bg-primary-300 group-focus-visible:text-primary-900 motion-reduce:transition-none">
                <Icon />
              </span>
              <span className="sr-only">{footerContent.opensNewTabLabel}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function LegalLinks() {
  if (!legalLinks.length) return null;

  return (
    <nav aria-label={footerContent.legalNavLabel}>
      <ul className="flex flex-wrap gap-x-4 gap-y-2">
        {legalLinks.map((link) => (
          <li key={link.to}>
            <FooterDestinationLink label={link.label} to={link.to} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

function FacebookIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M13.45 21v-8.2h2.75l.41-3.2h-3.16V7.55c0-.93.3-1.56 1.59-1.56h1.7V3.12c-.29-.04-1.3-.12-2.48-.12-2.45 0-4.13 1.49-4.13 4.23V9.6H7.35v3.2h2.78V21h3.32z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <rect height="18" rx="5" stroke="currentColor" strokeWidth="2" width="18" x="3" y="3" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.5" cy="6.5" fill="currentColor" r="1" />
    </svg>
  );
}

function YouTubeIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <rect height="14" rx="4" stroke="currentColor" strokeWidth="2" width="20" x="2" y="5" />
      <path d="m10 9 5 3-5 3V9z" fill="currentColor" />
    </svg>
  );
}

function ArrowUpIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path d="M12 19V5m-6 6 6-6 6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}
