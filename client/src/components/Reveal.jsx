import { useLayoutEffect, useRef, useState } from 'react';

let sharedObserver;
const revealCallbacks = new Map();

function observeElement(element, onReveal) {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return null;

  try {
    if (!sharedObserver) {
      sharedObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          const reveal = revealCallbacks.get(entry.target);
          revealCallbacks.delete(entry.target);
          reveal?.();
        });
      }, {
        threshold: 0.15,
        rootMargin: '0px 0px 8% 0px',
      });
    }

    revealCallbacks.set(element, onReveal);
    sharedObserver.observe(element);
    return () => {
      sharedObserver?.unobserve(element);
      revealCallbacks.delete(element);
      if (revealCallbacks.size === 0) {
        sharedObserver?.disconnect();
        sharedObserver = null;
      }
    };
  } catch {
    revealCallbacks.delete(element);
    if (revealCallbacks.size === 0) {
      sharedObserver?.disconnect();
      sharedObserver = null;
    }
    return null;
  }
}

function isReducedMotionRequested() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

export default function Reveal({
  as: Element = 'div',
  animation = 'fade-up',
  delay = 0,
  className = '',
  children,
  ...elementProps
}) {
  const elementRef = useRef(null);
  const cleanupRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [revealed, setRevealed] = useState(false);

  useLayoutEffect(() => {
    const element = elementRef.current;
    if (!element || isReducedMotionRequested() || typeof IntersectionObserver === 'undefined') return undefined;

    const bounds = element.getBoundingClientRect();
    if (
      bounds.top < window.innerHeight
      && bounds.bottom > 0
      && bounds.left < window.innerWidth
      && bounds.right > 0
    ) {
      setRevealed(true);
      return undefined;
    }

    const cleanup = observeElement(element, () => {
      cleanupRef.current = null;
      setRevealed(true);
    });
    if (!cleanup) return undefined;

    cleanupRef.current = cleanup;
    setReady(true);
    return () => {
      cleanup();
      cleanupRef.current = null;
    };
  }, []);

  function revealOnFocus() {
    cleanupRef.current?.();
    cleanupRef.current = null;
    setRevealed(true);
  }

  return (
    <Element
      {...elementProps}
      className={`reveal ${ready ? 'reveal-ready' : ''} ${revealed ? 'reveal-visible' : ''} ${className}`.trim()}
      data-animation={animation}
      onFocusCapture={revealOnFocus}
      ref={elementRef}
      style={{ '--reveal-delay': `${delay}ms` }}
    >
      {children}
    </Element>
  );
}
