import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ScrollLink } from '../ScrollNavigation.jsx';
import { useGivingConfig } from '../hooks/useGivingConfig.jsx';
import { getHttpsUrl } from '../utils/giving.js';
import { aboutPaths } from '../config/nav.js';

const links = [
  { label: 'Visit', to: '/plan-your-visit' },
  { label: 'About', to: '/about' },
  { label: 'Ministries & Events', to: '/ministries' },
];

const navLinkBaseClasses = 'whitespace-nowrap rounded px-2 py-3 text-base font-medium transition hover:text-primary-800 md:px-0 md:py-2';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const { config: givingConfig, error: givingError, loading: givingLoading } = useGivingConfig();
  const givingUrl = getHttpsUrl(givingConfig?.givingUrl);
  const providerTarget = givingConfig?.navLinkTarget === 'provider' && givingUrl;
  const showGiveButton = givingLoading || !givingError;
  const isAboutPage = location.pathname === '/about';
  const isAboutSection = aboutPaths.some((path) => (
    location.pathname === path || location.pathname.startsWith(`${path}/`)
  ));
  const isContactPage = location.pathname === '/contact';
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-neutral-100">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex min-h-20 max-w-7xl items-center justify-between px-5 sm:px-8"
      >
        <ScrollLink
          className="text-xl font-bold tracking-tight text-primary-900 sm:text-2xl"
          target="top"
          onClick={closeMenu}
        >
          Trinity Chapel
        </ScrollLink>
        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-primary-900 hover:bg-neutral-200 md:hidden"
          onClick={() => setMenuOpen((isOpen) => !isOpen)}
          type="button"
        >
          <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24">
            {menuOpen ? (
              <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
            )}
          </svg>
        </button>
        <div
          className={`${menuOpen ? 'flex' : 'hidden'} absolute left-0 right-0 top-full flex-col gap-1 border-b border-neutral-200 bg-neutral-100 px-5 pb-5 pt-2 md:static md:flex md:flex-row md:items-center md:gap-3 md:border-0 md:bg-transparent md:p-0 lg:gap-5`}
        >
          {links.map((link) => (
            <Link
              aria-current={link.to === '/about' && isAboutPage ? 'page' : undefined}
              className={`${navLinkBaseClasses} ${
                link.to === '/about'
                  ? isAboutPage
                    ? 'font-bold text-primary-900'
                    : isAboutSection
                      ? 'text-primary-800'
                      : 'text-neutral-800'
                  : 'text-neutral-800'
              }`}
              key={link.to}
              onClick={closeMenu}
              to={link.to}
            >
              {link.label}
            </Link>
          ))}
          <Link
            aria-current={isContactPage ? 'page' : undefined}
            className={`${navLinkBaseClasses} ${isContactPage ? 'font-bold text-primary-900' : 'text-neutral-800'}`}
            onClick={closeMenu}
            to="/contact"
          >
            Contact
          </Link>
          {showGiveButton && (
            providerTarget ? (
              <a
                className={`${navLinkBaseClasses} text-neutral-800`}
                href={givingUrl}
                onClick={closeMenu}
                rel="noopener noreferrer"
                target="_blank"
              >
                Give
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ) : (
              <Link
                className={`${navLinkBaseClasses} text-neutral-800`}
                onClick={closeMenu}
                to="/give"
              >
                Give
              </Link>
            )
          )}
        </div>
      </nav>
    </header>
  );
}
