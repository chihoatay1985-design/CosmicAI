import { useEffect, useState } from 'react';

const DEFAULT_PRELOAD_TIMEOUT_MS = 6000;

/**
 * Renders an image with preloading (Image + decode when supported) and a safe timeout.
 * Keeps displaying the previous loaded image or a neutral skeleton until the next URL is ready,
 * preventing flashes of default/stale images or blank frames when URLs change.
 */
export default function SmartImage({
  src,
  fallbackSrc = '',
  alt = '',
  className = '',
  skeletonClassName = '',
  timeoutMs = DEFAULT_PRELOAD_TIMEOUT_MS,
  draggable = false,
  ...imgProps
}) {
  const [displaySrc, setDisplaySrc] = useState('');
  const [isLoading, setIsLoading] = useState(Boolean(src));

  useEffect(() => {
    const targetSrc = src || fallbackSrc;

    if (!targetSrc) {
      setDisplaySrc('');
      setIsLoading(false);
      return undefined;
    }

    if (targetSrc === displaySrc) {
      setIsLoading(false);
      return undefined;
    }

    let cancelled = false;
    setIsLoading(true);

    const img = new Image();
    let settled = false;

    const finishWith = (resolvedSrc) => {
      if (cancelled || settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (resolvedSrc) {
        setDisplaySrc(resolvedSrc);
      }
      setIsLoading(false);
    };

    const timer = window.setTimeout(() => {
      // Safe timeout so UI never hangs if network is slow
      finishWith(targetSrc);
    }, timeoutMs);

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => finishWith(targetSrc))
          .catch(() => finishWith(targetSrc));
      } else {
        finishWith(targetSrc);
      }
    };

    img.onerror = () => {
      if (fallbackSrc && targetSrc !== fallbackSrc) {
        finishWith(fallbackSrc);
      } else {
        finishWith(displaySrc || '');
      }
    };

    img.src = targetSrc;

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
    };
  }, [src, fallbackSrc, timeoutMs]);

  if (!displaySrc) {
    return (
      <div
        aria-label={alt}
        role="img"
        className={`animate-pulse bg-[#EAE6DF] dark:bg-[#24221F] ${className} ${skeletonClassName}`}
      />
    );
  }

  return (
    <img
      src={displaySrc}
      alt={alt}
      draggable={draggable}
      className={`${className} transition-opacity duration-200 ${
        isLoading ? 'opacity-90' : 'opacity-100'
      }`}
      {...imgProps}
    />
  );
}
