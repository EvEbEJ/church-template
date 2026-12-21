import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const ScrollNavigationContext = createContext(null);

function scrollToTarget(target) {
  if (target === 'top') {
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function ScrollNavigationProvider({ children }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [pendingTarget, setPendingTarget] = useState(null);
  const previousPath = useRef(pathname);

  const goToTarget = useCallback((target) => {
    setPendingTarget(target);
    if (pathname !== '/') navigate('/');
  }, [navigate, pathname]);

  useEffect(() => {
    const pathChanged = previousPath.current !== pathname;
    previousPath.current = pathname;

    if (pendingTarget) {
      const frame = window.requestAnimationFrame(() => {
        scrollToTarget(pendingTarget);
        setPendingTarget(null);
      });
      return () => window.cancelAnimationFrame(frame);
    }

    if (pathChanged) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    return undefined;
  }, [pathname, pendingTarget]);

  return (
    <ScrollNavigationContext.Provider value={goToTarget}>
      {children}
    </ScrollNavigationContext.Provider>
  );
}

export function ScrollLink({ target, children, onClick, ...linkProps }) {
  const goToTarget = useContext(ScrollNavigationContext);

  if (!goToTarget) {
    throw new Error('ScrollLink must be used inside ScrollNavigationProvider');
  }

  return (
    <Link
      {...linkProps}
      to="/"
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
        goToTarget(target);
      }}
    >
      {children}
    </Link>
  );
}
