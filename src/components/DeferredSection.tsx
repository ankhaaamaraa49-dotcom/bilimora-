import React, { Suspense, useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from './ErrorBoundary.tsx';

interface DeferredSectionProps {
  id: string;
  fallbackTitle: string;
  minHeightClass?: string;
  forceMount?: boolean;
  children: React.ReactNode;
}

/**
 * Delays downloading & mounting heavy below-the-fold lazy sections until the user
 * scrolls within range (or navigates explicitly via forceMount). Prevents bursting
 * dozens of Vite ESM module requests simultaneously through preview proxies.
 */
export const DeferredSection: React.FC<DeferredSectionProps> = ({
  id,
  fallbackTitle,
  minHeightClass = 'min-h-[320px]',
  forceMount = false,
  children,
}) => {
  const [shouldMount, setShouldMount] = useState(forceMount);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (forceMount && !shouldMount) {
      setShouldMount(true);
    }
  }, [forceMount, shouldMount]);

  useEffect(() => {
    if (shouldMount) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShouldMount(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldMount(true);
          observer.disconnect();
        }
      },
      { rootMargin: '500px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldMount]);

  if (!shouldMount) {
    return (
      <div
        id={id}
        ref={sentinelRef}
        className={`py-16 ${minHeightClass} flex items-center justify-center`}
        aria-busy="true"
      />
    );
  }

  return (
    <ErrorBoundary fallbackTitle={fallbackTitle}>
      <Suspense fallback={<div id={id} className={`py-16 ${minHeightClass}`} />}>
        {children}
      </Suspense>
    </ErrorBoundary>
  );
};
