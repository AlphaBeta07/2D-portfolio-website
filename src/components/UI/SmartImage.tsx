'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  priority?: boolean;
  useObserver?: boolean;
  rootMargin?: string;
  fallbackLabel?: string;
  width?: number;
  height?: number;
  sizes?: string;
}

// Progressive, CLS-safe image component with native lazy loading, async decoding,
// optional IntersectionObserver deferral, lightweight shimmer placeholder, and error fallback.
export function SmartImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  containerClassName = 'relative w-full h-full overflow-hidden',
  priority = false,
  useObserver = false,
  rootMargin = '240px',
  fallbackLabel,
  width,
  height,
  sizes,
}: SmartImageProps) {
  const isDataUrl = src.startsWith('data:');
  const wrapRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [shouldLoad, setShouldLoad] = useState(priority || isDataUrl || !useObserver);
  const [loaded, setLoaded] = useState(isDataUrl);
  const [failed, setFailed] = useState(false);

  // Reset states cleanly when src changes
  useEffect(() => {
    setFailed(false);
    if (src.startsWith('data:')) {
      setLoaded(true);
      setShouldLoad(true);
      return;
    }
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  // Optional IntersectionObserver deferral for images deep below the fold or hidden panels
  useEffect(() => {
    if (shouldLoad || !useObserver) return;
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoad(true);
          io.disconnect();
        }
      },
      { rootMargin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shouldLoad, useObserver, rootMargin]);

  // Catch already-cached browser images immediately after mounting src
  useEffect(() => {
    if (shouldLoad && imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [shouldLoad]);

  return (
    <div ref={wrapRef} className={containerClassName}>
      {!loaded && !failed && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-neutral-200/80 animate-pulse"
        />
      )}

      {failed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-800 text-neutral-300 p-2 text-center">
          <ImageOff className="w-5 h-5 mb-1 opacity-80" />
          <span className="font-display text-[9px] uppercase tracking-wider leading-tight truncate max-w-full">
            {fallbackLabel || alt}
          </span>
        </div>
      ) : shouldLoad ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes={sizes}
          loading={priority || isDataUrl ? 'eager' : 'lazy'}
          decoding={priority || isDataUrl ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : 'low'}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`${className} transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : null}
    </div>
  );
}
