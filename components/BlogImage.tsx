'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { resolveDisplayImageUrl } from '@/lib/utils';

interface BlogImageProps {
  src: string | undefined | null;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  className?: string;
  sizes?: string;
  priority?: boolean;
  fallbackSrc?: string;
}

function BlogImageInner({
  resolved,
  alt,
  fill = false,
  width,
  height,
  className = '',
  sizes = '(max-width: 768px) 100vw, 400px',
  priority = false,
  fallbackSrc = 'https://picsum.photos/seed/articledefault/800/450',
}: Omit<BlogImageProps, 'src'> & { resolved: string }) {
  const [overrideSrc, setOverrideSrc] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const currentSrc = overrideSrc || resolved;
  const isDataUrl = currentSrc.startsWith('data:') || currentSrc.startsWith('blob:');

  const handleError = useCallback(async () => {
    if (retryCount === 0) {
      setRetryCount(1);
      if (currentSrc.includes('/wp-content/')) {
        try {
          const { getIdbImage } = await import('@/lib/idb');
          const localDataUrl = await getIdbImage(currentSrc);
          if (localDataUrl) {
            setOverrideSrc(localDataUrl);
            return;
          }
        } catch {}
      }
      if (currentSrc.startsWith('/wp-content/')) {
        setOverrideSrc(`https://aitoolhindi.online${currentSrc}`);
        return;
      }
      if (currentSrc.includes('aitoolhindi.online/wp-content/')) {
        const local = currentSrc.replace(/^https?:\/\/[^/]+(\/wp-content\/.+)$/, '$1');
        if (local !== currentSrc) {
          setOverrideSrc(local);
          return;
        }
      }
    }

    if (currentSrc !== fallbackSrc) {
      setOverrideSrc(fallbackSrc);
    } else {
      setIsLoaded(true);
    }
  }, [currentSrc, fallbackSrc, retryCount]);

  useEffect(() => {
    const el = imgRef.current;
    if (!el) return;
    let rafId: number | null = null;
    if (el.complete) {
      if (el.naturalWidth > 0) {
        rafId = requestAnimationFrame(() => setIsLoaded(true));
      } else {
        rafId = requestAnimationFrame(() => {
          void handleError();
        });
      }
    }
    const safetyTimer = setTimeout(() => {
      if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
        setIsLoaded(true);
      }
    }, 1200);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      clearTimeout(safetyTimer);
    };
  }, [currentSrc, handleError]);

  const imageElement = (
    <Image
      ref={imgRef}
      src={currentSrc}
      alt={alt || 'AI tutorial thumbnail'}
      fill={fill}
      width={!fill ? width : undefined}
      height={!fill ? height : undefined}
      className={`${className} transition-opacity duration-200 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
      sizes={sizes}
      priority={priority}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'low'}
      decoding="async"
      unoptimized={isDataUrl || currentSrc.startsWith('/wp-content/')}
      referrerPolicy="no-referrer"
      onLoad={() => setIsLoaded(true)}
      onError={handleError}
    />
  );

  if (fill) {
    return (
      <>
        {!isLoaded && (
          <span
            aria-hidden="true"
            className="absolute inset-0 img-skeleton-loading pointer-events-none"
          />
        )}
        {imageElement}
      </>
    );
  }

  return (
    <span className="relative block w-full overflow-hidden rounded-xl">
      {!isLoaded && (
        <span
          aria-hidden="true"
          className="absolute inset-0 img-skeleton-loading pointer-events-none"
        />
      )}
      {imageElement}
    </span>
  );
}

export default function BlogImage(props: BlogImageProps) {
  const resolved = resolveDisplayImageUrl(props.src);
  return <BlogImageInner key={resolved} {...props} resolved={resolved} />;
}
